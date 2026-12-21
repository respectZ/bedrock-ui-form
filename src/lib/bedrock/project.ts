import { hashString } from '#lib/hash.ts';
import type { ProjectAssets } from '#lib/project-assets.ts';
import { validateProjectPng } from '#lib/project-file.ts';
import type { ProjectDocument } from '#lib/project.ts';
import { zipSync } from 'fflate';
import { createUITypescript } from './scripting';
import indexContent from './template/index.ts?raw';
import { bundleScripts } from './script-bundler';

type Manifest = {
	format_version: 3;
	header: {
		name: string;
		description: string;
		uuid: string;
		version: string;
		pack_scope: 'world';
		min_engine_version: string;
	};
	modules: Array<{
		type: 'data' | 'script' | 'resources';
		uuid: string;
		version: string;
		language?: 'javascript';
		entry?: string;
	}>;
	dependencies: Array<{
		version: string;
		module_name?: '@minecraft/server' | '@minecraft/server-ui';
		uuid?: string;
	}>;
	capabilities?: Array<'pbr'>;
};

export type BedrockProjectFile<T = unknown> = {
	kind: 'BP' | 'RP' | 'scripts';
	filepath: string;
	content: T;
	toBuffer(content: T): Uint8Array<ArrayBuffer>;
};

const ZIP_DATE = new Date(1980, 0, 1);
const SHARED_ENCODER = new TextEncoder();

/** `.lang` values are single-line and `%`-formatted: encode line breaks and literal percents. */
function langValue(text: string): string {
	return text.replace(/%/g, '%%').replace(/\r\n|\r|\n/g, '~LINEBREAK~');
}

/**
 * `mcaddon`: importable packs with the bundled `BP/scripts/main.js`.
 * `source`: packs plus unbundled TypeScript in the `rgl init` layout.
 */
export type BedrockExportFormat = 'mcaddon' | 'source';

const ZIP_ROOTS: Record<BedrockExportFormat, Record<BedrockProjectFile['kind'], string>> = {
	mcaddon: { BP: 'BP', RP: 'RP', scripts: 'scripts' },
	source: { BP: 'packs/BP', RP: 'packs/RP', scripts: 'data/scripts' }
};

function textFile(
	kind: BedrockProjectFile['kind'],
	filepath: string,
	content: string
): BedrockProjectFile<string> {
	return { kind, filepath, content, toBuffer: (text) => SHARED_ENCODER.encode(text) };
}

export class BedrockProject {
	private static readonly MIN_ENGINE_VERSION = '1.26.60';
	private static readonly SERVER_MODULE_NAME = '@minecraft/server';
	private static readonly SERVER_UI_MODULE_NAME = '@minecraft/server-ui';
	private static readonly SERVER_MODULE_VERSION = '2.10.0';
	private static readonly SERVER_UI_MODULE_VERSION = '2.3.0';

	private static manifestFromProjectDocument(project: ProjectDocument): BedrockProjectFile[] {
		const bp: Manifest = {
			format_version: 3,
			header: {
				name: 'pack.name',
				description: 'pack.description',
				uuid: project.packs.behavior,
				version: project.metadata.version,
				pack_scope: 'world',
				min_engine_version: BedrockProject.MIN_ENGINE_VERSION
			},
			modules: [
				{
					type: 'data',
					uuid: project.packs.behaviorModule,
					version: project.metadata.version
				},
				{
					type: 'script',
					language: 'javascript',
					uuid: project.packs.script,
					version: project.metadata.version,
					entry: 'scripts/main.js'
				}
			],
			dependencies: [
				{
					module_name: BedrockProject.SERVER_MODULE_NAME,
					version: BedrockProject.SERVER_MODULE_VERSION
				},
				{
					module_name: BedrockProject.SERVER_UI_MODULE_NAME,
					version: BedrockProject.SERVER_UI_MODULE_VERSION
				},
				{
					uuid: project.packs.resources,
					version: project.metadata.version
				}
			]
		};

		const rp: Manifest = {
			format_version: 3,
			header: {
				name: 'pack.name',
				description: 'pack.description',
				uuid: project.packs.resources,
				version: project.metadata.version,
				pack_scope: 'world',
				min_engine_version: BedrockProject.MIN_ENGINE_VERSION
			},
			modules: [
				{
					type: 'resources',
					uuid: project.packs.resourcesModule,
					version: project.metadata.version
				}
			],
			dependencies: [
				{
					uuid: project.packs.behavior,
					version: project.metadata.version
				}
			],
			capabilities: ['pbr']
		};

		return [
			{
				kind: 'BP',
				filepath: 'manifest.json',
				content: bp,
				toBuffer(content) {
					return SHARED_ENCODER.encode(JSON.stringify(content, null, 2));
				}
			},
			{
				kind: 'RP',
				filepath: 'manifest.json',
				content: rp,
				toBuffer(content) {
					return SHARED_ENCODER.encode(JSON.stringify(content, null, 2));
				}
			}
		];
	}
	private static langFromProjectDocument(project: ProjectDocument): BedrockProjectFile[] {
		// This also transforms or edits the project,
		// replacing the texts with the hashed keys.
		const rpContent = [
			`pack.name=${langValue(project.metadata.name)} RP`,
			`pack.description=${langValue(project.metadata.description)}`,
			''
		];
		const map = new Map<string, string>();
		const addEntry = (value: string): string => {
			// Empty texts stay empty: the template skips them instead of translating a blank key.
			if (!value) return value;
			const baseKey = `${project.metadata.namespace}.ui.${hashString(value, project.metadata.hashSeed)}`;
			// The 32-bit hash can collide; a different text with the same hash gets a numbered key.
			for (let suffix = 0; ; suffix++) {
				const key = suffix ? `${baseKey}_${suffix}` : baseKey;
				const existing = map.get(key);
				if (existing === value) return key;
				if (existing === undefined) {
					map.set(key, value);
					rpContent.push(`${key}=${langValue(value)}`);
					return key;
				}
			}
		};
		for (const page of project.pages) {
			page.draft.title = addEntry(page.draft.title);
			page.draft.body = addEntry(page.draft.body);
			page.draft.button1.text = addEntry(page.draft.button1.text);
			page.draft.button2.text = addEntry(page.draft.button2.text);
			page.draft.submitLabel = addEntry(page.draft.submitLabel);
			for (const element of page.draft.actionElements) {
				switch (element.type) {
					case 'button':
					case 'header':
					case 'label':
						element.label = addEntry(element.label);
						break;
				}
			}
			for (const element of page.draft.modalElements) {
				switch (element.type) {
					case 'header':
					case 'label':
						element.label = addEntry(element.label);
						break;
					case 'dropdown':
						element.label = addEntry(element.label);
						if (element.options?.tooltip) {
							element.options.tooltip = addEntry(element.options.tooltip);
						}
						// Blank options stay blank so the script export can still omit them.
						element.items = element.items.map((item) => (item.trim() ? addEntry(item) : item));
						break;
					case 'input':
						element.label = addEntry(element.label);
						if (element.options?.tooltip) {
							element.options.tooltip = addEntry(element.options.tooltip);
						}
						element.placeholderText = addEntry(element.placeholderText);
						break;
					case 'slider':
					case 'toggle':
						element.label = addEntry(element.label);
						if (element.options?.tooltip) {
							element.options.tooltip = addEntry(element.options.tooltip);
						}
						break;
				}
			}
		}
		return [
			{
				kind: 'BP',
				filepath: 'texts/en_US.lang',
				content: `pack.name=${langValue(project.metadata.name)} BP\npack.description=${langValue(project.metadata.description)}`,
				toBuffer(content) {
					return SHARED_ENCODER.encode(content);
				}
			} as BedrockProjectFile<string>,
			{
				kind: 'RP',
				filepath: 'texts/en_US.lang',
				content: rpContent.join('\n'),
				toBuffer(content) {
					return SHARED_ENCODER.encode(content);
				}
			} as BedrockProjectFile<string>,
			{
				kind: 'BP',
				filepath: 'texts/languages.json',
				content: ['en_US'],
				toBuffer(content) {
					return SHARED_ENCODER.encode(JSON.stringify(content, null, 2));
				}
			},
			{
				kind: 'RP',
				filepath: 'texts/languages.json',
				content: ['en_US'],
				toBuffer(content) {
					return SHARED_ENCODER.encode(JSON.stringify(content, null, 2));
				}
			}
		];
	}
	private static async assetsFromProjectDocument(
		project: ProjectDocument,
		assets: ProjectAssets
	): Promise<BedrockProjectFile[]> {
		// Only textures used as action button icons are packaged.
		const referencedPaths = new Set<string>();
		for (const page of project.pages) {
			if (page.type !== 'action') continue;
			for (const element of page.draft.actionElements) {
				if (element.type === 'button' && element.icon) referencedPaths.add(element.icon);
			}
		}
		const files: BedrockProjectFile<Uint8Array<ArrayBuffer>>[] = [];
		const images = new Map<string, Uint8Array<ArrayBuffer>>();
		for (const texture of project.textures) {
			if (!referencedPaths.has(texture.path)) continue;
			let bytes = images.get(texture.assetId);
			if (!bytes) {
				bytes = await validateProjectPng(await assets.blob(texture.assetId));
				images.set(texture.assetId, bytes);
			}
			files.push({
				kind: 'RP',
				filepath: texture.path,
				content: bytes,
				toBuffer(content) {
					return content;
				}
			});
		}
		return files;
	}
	static async fromProjectDocument(
		project: ProjectDocument,
		assets: ProjectAssets,
		format: BedrockExportFormat
	): Promise<BedrockProject> {
		const instance = new BedrockProject();
		project = structuredClone(project);
		// Replaces page texts with lang keys, so it must run before the script data is generated.
		const langFiles = BedrockProject.langFromProjectDocument(project);
		const indexTs = indexContent
			.replace(/__NAMESPACE__/g, project.metadata.namespace)
			.replace(/__MAIN__/, project.metadata.entryPageId);
		const scripts = [...createUITypescript(project), textFile('scripts', 'index.ts', indexTs)];
		const packs = [
			...BedrockProject.manifestFromProjectDocument(project),
			...langFiles,
			...(await BedrockProject.assetsFromProjectDocument(project, assets))
		];
		if (format === 'mcaddon') {
			instance.files = [...packs, textFile('BP', 'scripts/main.js', await bundleScripts(scripts))];
		} else {
			// `data/scripts/main.ts` is the default entry of rgl's esbuild filter, which outputs the
			// manifest's `scripts/main.js`. The UI keeps its own folder so it can be copied into
			// another project and imported from that project's entry.
			const folder = project.metadata.namespace;
			instance.files = [
				...packs,
				...scripts.map((file) => ({ ...file, filepath: `${folder}/${file.filepath}` })),
				textFile('scripts', 'main.ts', `import './${folder}/index';\n`)
			];
		}
		instance.roots = ZIP_ROOTS[format];
		return instance;
	}

	files: BedrockProjectFile[] = [];
	project: ProjectDocument | null = null;
	private roots = ZIP_ROOTS.mcaddon;
	export() {
		const zipFiles = this.files.map((file) => [
			`${this.roots[file.kind]}/${file.filepath}`,
			file.toBuffer(file.content)
		]);
		const zip = zipSync(Object.fromEntries(zipFiles), { level: 6, mtime: ZIP_DATE });
		return new Blob([zip], { type: 'application/zip' });
	}
}
