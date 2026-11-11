import { zipSync, type Zippable } from 'fflate';
import type { ProjectDocument } from './project';
import type { ProjectAssets } from './project-assets';
import { validateProject } from './project-validation';
import { validateProjectPng } from './project-file';
import { buildMinecraftRuntime } from './minecraft-runtime';

// ZIP timestamps cannot predate 1980. Local construction avoids timezone-dependent DOS dates.
const ZIP_DATE = new Date(1980, 0, 1);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function buildMcaddon(project: ProjectDocument, assets: ProjectAssets): Promise<Blob> {
	const errors = validateProject(project, assets).filter((issue) => issue.severity === 'error');
	if (errors.length) throw new Error(errors.map((issue) => issue.message).join('\n'));
	const identities = Object.values(project.packs);
	if (identities.some((id) => !UUID.test(id))) throw new Error('Invalid pack or module UUID.');
	if (new Set(identities.map((id) => id.toLowerCase())).size !== identities.length) {
		throw new Error('Pack and module UUIDs must all be unique.');
	}

	const referencedPaths = new Set<string>();
	for (const page of project.pages) {
		if (page.type !== 'action') continue;
		for (const element of page.draft.actionElements) {
			if (element.type === 'button' && element.icon) referencedPaths.add(element.icon);
		}
	}
	const textures = project.textures
		.filter((texture) => referencedPaths.has(texture.path))
		.sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0));
	const version = project.metadata.version.split('.').map(Number);
	const header = {
		name: project.metadata.name,
		description: project.metadata.description,
		version,
		min_engine_version: [1, 26, 60]
	};
	const dependencies: Array<
		{ module_name: string; version: string } | { uuid: string; version: number[] }
	> = [
		{ module_name: '@minecraft/server', version: '2.10.0' },
		{ module_name: '@minecraft/server-ui', version: '2.3.0' }
	];
	if (textures.length) dependencies.push({ uuid: project.packs.resources, version });
	const behaviorManifest = {
		format_version: 2,
		header: { ...header, uuid: project.packs.behavior },
		modules: [
			{
				type: 'script',
				language: 'javascript',
				uuid: project.packs.script,
				version,
				entry: 'scripts/main.js'
			}
		],
		dependencies
	};
	const encoder = new TextEncoder();
	const behavior = zipSync(
		{
			'manifest.json': encoder.encode(JSON.stringify(behaviorManifest, null, 2)),
			'scripts/main.js': encoder.encode(buildMinecraftRuntime(project))
		},
		{ level: 6, mtime: ZIP_DATE }
	);
	// Inner packs are already compressed; storing them avoids a redundant compression pass.
	const addon: Zippable = { 'behavior.mcpack': [behavior, { level: 0 }] };
	if (textures.length) {
		const resourceManifest = {
			format_version: 2,
			header: { ...header, uuid: project.packs.resources, pack_scope: 'world' },
			modules: [{ type: 'resources', uuid: project.packs.resourcesModule, version }]
		};
		const files: Zippable = {
			'manifest.json': encoder.encode(JSON.stringify(resourceManifest, null, 2))
		};
		const images = new Map<string, Uint8Array<ArrayBuffer>>();
		for (const texture of textures) {
			let bytes = images.get(texture.assetId);
			if (!bytes) {
				bytes = await validateProjectPng(await assets.blob(texture.assetId));
				images.set(texture.assetId, bytes);
			}
			files[texture.path] = [bytes, { level: 0 }];
		}
		addon['resources.mcpack'] = [zipSync(files, { level: 6, mtime: ZIP_DATE }), { level: 0 }];
	}
	return new Blob([zipSync(addon, { mtime: ZIP_DATE })], { type: 'application/zip' });
}
