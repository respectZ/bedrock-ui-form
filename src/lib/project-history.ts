import type { ProjectDocument } from './project';

type Snapshot = { serialized: string; assetIds: string[] };

const MAX_UNDO_STEPS = 100;
const GROUP_WINDOW_MS = 1000;

export class ProjectHistory {
	private snapshots: Snapshot[] = [];
	private index = 0;
	private group: string | null = null;
	private timestamp = 0;

	constructor(document: ProjectDocument) {
		this.reset(document);
	}

	reset(document: ProjectDocument) {
		this.snapshots = [
			{
				serialized: JSON.stringify(document),
				assetIds: document.textures.map((texture) => texture.assetId)
			}
		];
		this.index = 0;
		this.group = null;
		this.timestamp = 0;
	}

	capture(
		document: ProjectDocument,
		serialized: string,
		group: string | null = null,
		timestamp: number = Date.now()
	) {
		if (serialized === this.snapshots[this.index].serialized) {
			if (group === null || group !== this.group) this.group = null;
			return;
		}

		const replace =
			group !== null &&
			group === this.group &&
			timestamp >= this.timestamp &&
			timestamp - this.timestamp <= GROUP_WINDOW_MS;
		this.snapshots.length = this.index + 1;
		if (replace && this.index > 0 && serialized === this.snapshots[this.index - 1].serialized) {
			this.snapshots.pop();
			this.index--;
			this.group = null;
			this.timestamp = timestamp;
			return;
		}
		const snapshot: Snapshot = {
			serialized,
			assetIds: document.textures.map((texture) => texture.assetId)
		};
		if (replace) {
			this.snapshots[this.index] = snapshot;
		} else {
			this.snapshots.push(snapshot);
			this.index++;
			if (this.snapshots.length > MAX_UNDO_STEPS + 1) {
				this.snapshots.shift();
				this.index--;
			}
		}
		this.group = group;
		this.timestamp = timestamp;
	}

	undo(): ProjectDocument | null {
		this.group = null;
		if (!this.canUndo) return null;
		return JSON.parse(this.snapshots[--this.index].serialized) as ProjectDocument;
	}

	redo(): ProjectDocument | null {
		this.group = null;
		if (!this.canRedo) return null;
		return JSON.parse(this.snapshots[++this.index].serialized) as ProjectDocument;
	}

	get canUndo(): boolean {
		return this.index > 0;
	}

	get canRedo(): boolean {
		return this.index < this.snapshots.length - 1;
	}

	retainedAssetIds(): Set<string> {
		const ids = new Set<string>();
		for (const snapshot of this.snapshots) {
			for (const id of snapshot.assetIds) ids.add(id);
		}
		return ids;
	}
}
