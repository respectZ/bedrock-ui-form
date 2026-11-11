import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { buildMcaddon } from './mcaddon';
import { createProjectDocument, type ProjectDocument } from './project';
import { ProjectAssets } from './project-assets';
import { createPageDraft } from '../components/editor/page-drafts';

const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
	'base64'
);

function fixture() {
	const project = createProjectDocument();
	project.metadata.name = 'Crystal menu';
	project.metadata.description = 'A world menu with custom artwork.';
	project.metadata.version = '2.4.6';
	project.metadata.entryPageId = 'home';
	const draft = createPageDraft('action');
	draft.actionElements = [
		{
			id: 0,
			name: 'Home',
			type: 'button',
			label: 'Home',
			action: 'No action',
			targetPage: '',
			notes: 'Editor-only notes'
		}
	];
	draft.nextElementId = 1;
	project.pages = [{ id: 'home', name: 'Home', type: 'action', draft }];
	project.nextPageId = 2;
	return project;
}

function texturedFixture() {
	const project = fixture();
	project.textures = [
		{ id: 'last', name: 'Last', path: 'textures/z.png', assetId: 'shared' },
		{ id: 'first', name: 'First', path: 'textures/a.png', assetId: 'shared' },
		{ id: 'unused', name: 'Unused', path: 'textures/unused.png', assetId: 'unused' }
	];
	project.pages[0].draft.actionElements = project.textures.slice(0, 2).map((texture, id) => ({
		id,
		name: texture.name,
		type: 'button',
		label: texture.name,
		icon: texture.path,
		action: 'No action',
		targetPage: '',
		notes: 'Editor-only notes'
	}));
	project.pages[0].draft.nextElementId = 2;
	const assets = new ProjectAssets();
	assets.add(new Blob([PNG], { type: 'image/png' }), 'shared');
	// Invalid but unreferenced source bytes must never enter the runtime pack.
	assets.add(new Blob(['not an image']), 'unused');
	assets.add(new Blob([PNG], { type: 'image/png' }), 'unregistered');
	return { project, assets };
}

async function extract(blob: Blob) {
	return unzipSync(new Uint8Array(await blob.arrayBuffer()));
}

function manifest(files: Record<string, Uint8Array>) {
	return JSON.parse(new TextDecoder().decode(files['manifest.json']));
}

const nativeDependencies = [
	{ module_name: '@minecraft/server', version: '2.10.0' },
	{ module_name: '@minecraft/server-ui', version: '2.3.0' }
];

test('real nested packs agree on metadata, stable identities, modules and dependencies', async () => {
	const { project, assets } = texturedFixture();
	try {
		const outer = await extract(await buildMcaddon(project, assets));
		assert.deepEqual(Object.keys(outer), ['behavior.mcpack', 'resources.mcpack']);
		const behaviorFiles = unzipSync(outer['behavior.mcpack']);
		const resourcesFiles = unzipSync(outer['resources.mcpack']);
		assert.deepEqual(Object.keys(behaviorFiles), ['manifest.json', 'scripts/main.js']);
		const behavior = manifest(behaviorFiles);
		const resources = manifest(resourcesFiles);
		const common = {
			name: project.metadata.name,
			description: project.metadata.description,
			version: [2, 4, 6],
			min_engine_version: [1, 26, 60]
		};
		assert.equal(behavior.format_version, 2);
		assert.equal(resources.format_version, 2);
		assert.deepEqual(behavior.header, { ...common, uuid: project.packs.behavior });
		assert.deepEqual(resources.header, {
			...common,
			uuid: project.packs.resources,
			pack_scope: 'world'
		});
		assert.deepEqual(behavior.modules, [
			{
				type: 'script',
				language: 'javascript',
				uuid: project.packs.script,
				version: [2, 4, 6],
				entry: 'scripts/main.js'
			}
		]);
		assert.ok(Object.hasOwn(behaviorFiles, behavior.modules[0].entry));
		assert.deepEqual(resources.modules, [
			{ type: 'resources', uuid: project.packs.resourcesModule, version: [2, 4, 6] }
		]);
		assert.deepEqual(behavior.dependencies, [
			...nativeDependencies,
			{ uuid: resources.header.uuid, version: resources.header.version }
		]);
		const originalPacks = { ...project.packs };
		project.metadata.name = 'Renamed menu';
		project.metadata.version = '3.0.1';
		const renamed = await extract(await buildMcaddon(project, assets));
		for (const name of ['behavior.mcpack', 'resources.mcpack']) {
			const before = manifest(unzipSync(outer[name]));
			const after = manifest(unzipSync(renamed[name]));
			assert.equal(after.header.uuid, before.header.uuid);
			assert.equal(after.modules[0].uuid, before.modules[0].uuid);
			assert.equal(after.header.name, 'Renamed menu');
			assert.deepEqual(after.header.version, [3, 0, 1]);
			assert.deepEqual(after.modules[0].version, [3, 0, 1]);
		}
		const renamedBehavior = manifest(unzipSync(renamed['behavior.mcpack']));
		const renamedResources = manifest(unzipSync(renamed['resources.mcpack']));
		assert.deepEqual(renamedBehavior.dependencies[2], {
			uuid: renamedResources.header.uuid,
			version: renamedResources.header.version
		});
		assert.deepEqual(project.packs, originalPacks);
	} finally {
		assets.dispose();
	}
});

test('only referenced PNG paths are stored, including shared source assets at distinct paths', async () => {
	const { project, assets } = texturedFixture();
	try {
		const before = structuredClone(project);
		const first = await buildMcaddon(project, assets);
		const outer = await extract(first);
		const compression: Record<string, number> = {};
		const resources = unzipSync(outer['resources.mcpack'], {
			filter: (entry) => {
				compression[entry.name] = entry.compression;
				return true;
			}
		});
		assert.deepEqual(Object.keys(resources), ['manifest.json', 'textures/a.png', 'textures/z.png']);
		for (const path of ['textures/a.png', 'textures/z.png']) {
			assert.deepEqual(resources[path], new Uint8Array(PNG));
			assert.equal(compression[path], 0);
		}
		assert.deepEqual(project, before);
		assert.deepEqual(
			new Uint8Array(await first.arrayBuffer()),
			new Uint8Array(await (await buildMcaddon(project, assets)).arrayBuffer())
		);
	} finally {
		assets.dispose();
	}
});

test('no used action-button textures means no resource pack or resource dependency; warnings allow export', async () => {
	const project = fixture();
	const assets = new ProjectAssets();
	try {
		project.textures = [
			{ id: 'unused', name: 'Unused', path: 'textures/unused.png', assetId: 'unused' }
		];
		assets.add(new Blob(['unreferenced bytes']), 'unused');
		const hiddenDraft = createPageDraft('message');
		hiddenDraft.actionElements = [
			{
				id: 0,
				name: 'Dormant button',
				type: 'button',
				label: 'Dormant button',
				icon: 'textures/unused.png',
				action: 'No action',
				targetPage: '',
				notes: ''
			}
		];
		hiddenDraft.nextElementId = 1;
		project.pages.push({
			id: 'unreachable',
			name: 'Unreachable',
			type: 'message',
			draft: hiddenDraft
		});
		const outer = await extract(await buildMcaddon(project, assets));
		assert.deepEqual(Object.keys(outer), ['behavior.mcpack']);
		const behavior = manifest(unzipSync(outer['behavior.mcpack']));
		assert.deepEqual(behavior.dependencies, nativeDependencies);
	} finally {
		assets.dispose();
	}
});

test('invalid versions, texture paths, absent images and blocking project errors reject export', async () => {
	const mutations: Array<(project: ProjectDocument) => void> = [
		(project) => {
			project.metadata.version = '1.2';
		},
		(project) => {
			project.metadata.version = '-1.2.3';
		},
		(project) => {
			project.metadata.version = '1.2.9007199254740992';
		},
		(project) => {
			project.textures[0].path = '../escape.png';
		},
		(project) => {
			project.textures[0].path = '/absolute.png';
		},
		(project) => {
			project.textures[0].path = 'textures\\escape.png';
		},
		(project) => {
			project.textures[0].path = 'textures/not-png.jpg';
		},
		(project) => {
			project.textures[1].path = 'TEXTURES/Z.PNG';
		},
		(project) => {
			project.textures[0].assetId = 'missing';
		},
		(project) => {
			project.metadata.entryPageId = 'missing';
		},
		(project) => {
			project.metadata.targetVersion = '1.0.0';
		}
	];
	for (const mutate of mutations) {
		const { project, assets } = texturedFixture();
		try {
			mutate(project);
			await assert.rejects(buildMcaddon(project, assets));
		} finally {
			assets.dispose();
		}
	}
});

test('pack and module UUIDs must be valid and pairwise distinct, including case variants', async () => {
	const keys = ['behavior', 'script', 'resources', 'resourcesModule'] as const;
	const assets = new ProjectAssets();
	try {
		for (let left = 0; left < keys.length; left++) {
			for (let right = left + 1; right < keys.length; right++) {
				const project = fixture();
				project.packs[keys[right]] = project.packs[keys[left]].toUpperCase();
				await assert.rejects(buildMcaddon(project, assets), /UUIDs must all be unique/);
			}
		}
		const project = fixture();
		project.packs.script = 'invalid';
		await assert.rejects(buildMcaddon(project, assets), /Invalid pack or module UUID/);
	} finally {
		assets.dispose();
	}
});

test('referenced image data is validated rather than trusting filenames or MIME types', async () => {
	const corrupt = new Uint8Array(PNG);
	corrupt[corrupt.length - 1] ^= 1;
	for (const bytes of [new TextEncoder().encode('not a PNG'), corrupt]) {
		const project = fixture();
		project.textures = [
			{ id: 'image', name: 'Image', path: 'textures/image.png', assetId: 'image' }
		];
		const button = project.pages[0].draft.actionElements[0];
		assert.equal(button.type, 'button');
		if (button.type === 'button') button.icon = 'textures/image.png';
		const assets = new ProjectAssets();
		try {
			assets.add(new Blob([bytes], { type: 'image/png' }), 'image');
			await assert.rejects(buildMcaddon(project, assets), /PNG/);
		} finally {
			assets.dispose();
		}
	}
});
