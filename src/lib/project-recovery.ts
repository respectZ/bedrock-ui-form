import type { ProjectDocument } from './project';
import { ProjectAssets } from './project-assets';
import { validateProjectPng } from './project-file';
import { parseProjectDocument } from './project-schema';

export type RecoverySnapshot = {
	project: ProjectDocument;
	assets: ProjectAssets;
	savedContent: string | null;
	filename: string;
};

type StoredAsset = { id: string; blob: Blob };
type WorkspaceRecord = {
	schemaVersion: 1;
	project: ProjectDocument;
	assets: StoredAsset[];
	savedContent: string | null;
	filename: string;
};

const DATABASE_NAME = 'bedrock-ui-form-recovery';
const DATABASE_VERSION = 1;
const WORKSPACE_STORE = 'workspaces';
const ACTIVE_WORKSPACE = 'active';

export class ProjectRecovery {
	private database: IDBDatabase | null = null;
	private opening: Promise<IDBDatabase> | null = null;
	private operations: Promise<void> = Promise.resolve();
	private closed = false;

	load(): Promise<RecoverySnapshot | null> {
		return this.enqueue(async () => {
			const database = await this.open();
			const value = await this.transact<unknown>(database, 'readonly', (store) =>
				store.get(ACTIVE_WORKSPACE)
			);
			if (value === undefined) return null;
			if (typeof value !== 'object' || value === null || Array.isArray(value)) {
				throw new Error('The recovery workspace has an invalid or unsupported format.');
			}

			const record = value as Partial<WorkspaceRecord>;
			if (
				record.schemaVersion !== 1 ||
				!Array.isArray(record.assets) ||
				(record.savedContent !== null && typeof record.savedContent !== 'string') ||
				typeof record.filename !== 'string'
			) {
				throw new Error('The recovery workspace has an invalid or unsupported format.');
			}
			const project = parseProjectDocument(record.project);
			const expected = new Set(project.textures.map((texture) => texture.assetId));
			const storedAssets: StoredAsset[] = [];
			for (const asset of record.assets) {
				if (
					typeof asset !== 'object' ||
					asset === null ||
					typeof asset.id !== 'string' ||
					!expected.delete(asset.id) ||
					!(asset.blob instanceof Blob)
				) {
					throw new Error('The recovery workspace contains invalid image assets.');
				}
				storedAssets.push({ id: asset.id, blob: asset.blob });
			}
			if (expected.size !== 0) {
				throw new Error('The recovery workspace is missing image assets.');
			}
			await Promise.all(storedAssets.map((asset) => validateProjectPng(asset.blob)));
			if (this.closed) throw new Error('Project recovery has been closed.');

			const assets = new ProjectAssets();
			try {
				for (const asset of storedAssets) assets.add(asset.blob, asset.id);
				return {
					project,
					assets,
					savedContent:
						record.savedContent === null
							? null
							: JSON.stringify(parseProjectDocument(JSON.parse(record.savedContent))),
					filename: record.filename
				};
			} catch (error) {
				assets.dispose();
				throw error;
			}
		});
	}

	save(
		serialized: string,
		assets: ProjectAssets,
		info: { savedContent: string | null; filename: string }
	): Promise<void> {
		if (this.closed) return Promise.reject(new Error('Project recovery has been closed.'));

		let project: ProjectDocument;
		try {
			project = parseProjectDocument(JSON.parse(serialized));
		} catch (error) {
			return Promise.reject(error);
		}
		const savedContent = info.savedContent;
		const filename = info.filename;
		const ids = new Set(project.textures.map((texture) => texture.assetId));
		// Capture every Blob now, before the caller can replace or release its asset registry.
		const captured = Promise.all(
			Array.from(ids, async (id): Promise<StoredAsset> => {
				const blob = await assets.blob(id);
				if (!(blob instanceof Blob)) throw new Error(`Missing image asset: ${id}`);
				return { id, blob };
			})
		).then(
			(blobs) => ({ ok: true as const, blobs }),
			(error: unknown) => ({ ok: false as const, error })
		);

		return this.enqueue(async () => {
			const result = await captured;
			if (!result.ok) throw result.error;
			const record: WorkspaceRecord = {
				schemaVersion: 1,
				project,
				assets: result.blobs,
				savedContent,
				filename
			};
			const database = await this.open();
			await this.transact(database, 'readwrite', (store) => store.put(record, ACTIVE_WORKSPACE));
		});
	}

	clear(): Promise<void> {
		return this.enqueue(async () => {
			const database = await this.open();
			await this.transact(database, 'readwrite', (store) => store.delete(ACTIVE_WORKSPACE));
		});
	}

	close(): void {
		this.closed = true;
		this.database?.close();
		this.database = null;
	}

	private enqueue<T>(operation: () => Promise<T>): Promise<T> {
		const result = this.operations.then(operation);
		// A failed operation must not prevent a later save or clear from taking effect.
		this.operations = result.then(
			() => undefined,
			() => undefined
		);
		return result;
	}

	private open(): Promise<IDBDatabase> {
		if (this.closed) return Promise.reject(new Error('Project recovery has been closed.'));
		if (this.database) return Promise.resolve(this.database);
		if (this.opening) return this.opening;

		let request: IDBOpenDBRequest;
		try {
			if (typeof indexedDB === 'undefined') {
				throw new Error('IndexedDB is unavailable in this environment.');
			}
			request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
		} catch (error) {
			return Promise.reject(
				new Error('Could not open project recovery storage.', { cause: error })
			);
		}

		this.opening = new Promise<IDBDatabase>((resolve, reject) => {
			let settled = false;
			const fail = (error: Error) => {
				if (settled) return;
				settled = true;
				this.opening = null;
				reject(error);
			};
			request.onblocked = () =>
				fail(new Error('Project recovery storage is blocked by another open application tab.'));
			request.onerror = () =>
				fail(new Error('Could not open project recovery storage.', { cause: request.error }));
			request.onupgradeneeded = () => {
				if (settled || this.closed) {
					request.transaction?.abort();
					fail(new Error('Project recovery has been closed.'));
					return;
				}
				try {
					request.result.createObjectStore(WORKSPACE_STORE);
				} catch (error) {
					request.transaction?.abort();
					fail(new Error('Could not initialize project recovery storage.', { cause: error }));
				}
			};
			request.onsuccess = () => {
				const database = request.result;
				if (settled || this.closed) {
					database.close();
					fail(new Error('Project recovery has been closed.'));
					return;
				}
				settled = true;
				this.opening = null;
				this.database = database;
				database.onversionchange = () => {
					database.close();
					if (this.database === database) this.database = null;
				};
				database.onclose = () => {
					if (this.database === database) this.database = null;
				};
				resolve(database);
			};
		});
		return this.opening;
	}

	private transact<T>(
		database: IDBDatabase,
		mode: IDBTransactionMode,
		operation: (store: IDBObjectStore) => IDBRequest<T>
	): Promise<T> {
		return new Promise<T>((resolve, reject) => {
			let transaction: IDBTransaction;
			try {
				transaction = database.transaction(WORKSPACE_STORE, mode);
			} catch (error) {
				reject(new Error('Could not access project recovery storage.', { cause: error }));
				return;
			}
			let result: T;
			transaction.oncomplete = () => resolve(result);
			transaction.onabort = () =>
				reject(
					new Error('The project recovery transaction was aborted.', { cause: transaction.error })
				);
			transaction.onerror = () =>
				reject(new Error('The project recovery transaction failed.', { cause: transaction.error }));
			try {
				const request = operation(transaction.objectStore(WORKSPACE_STORE));
				request.onsuccess = () => {
					result = request.result;
				};
			} catch (error) {
				transaction.abort();
				reject(new Error('Could not update project recovery storage.', { cause: error }));
			}
		});
	}
}
