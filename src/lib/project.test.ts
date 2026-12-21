import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProjectDocument } from './project';
import { createProjectMetadata } from './project-metadata';
import { ProjectAssets } from './project-assets';

test('project metadata edits and independent projects do not change or share pack identities', () => {
	const metadata = createProjectMetadata('Crystal menus', 'crystal_ui');
	const first = createProjectDocument(metadata);
	const second = createProjectDocument(metadata);
	const identities = { ...first.packs };
	first.metadata.name = 'Renamed';
	first.metadata.namespace = 'renamed_ui';
	assert.deepEqual(first.packs, identities);
	assert.equal(second.metadata.name, 'Crystal menus');
	assert.equal(metadata.name, 'Crystal menus');
	assert.equal(
		new Set([first.id, second.id, ...Object.values(first.packs), ...Object.values(second.packs)])
			.size,
		12
	);
});

test('asset retention keeps shared image bytes usable and releases only unreferenced owned URLs', async () => {
	const assets = new ProjectAssets();
	const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
	const retained = assets.add(new Blob([bytes], { type: 'image/png' }));
	const removed = assets.add(new Blob([bytes], { type: 'image/png' }));
	const retainedUrl = assets.url(retained);
	const removedUrl = assets.url(removed);
	try {
		assets.retain([retained, retained]);
		assert.deepEqual(new Uint8Array(await (await fetch(retainedUrl)).arrayBuffer()), bytes);
		assert.equal(assets.url(removed), '');
		await assert.rejects(fetch(removedUrl));
	} finally {
		assets.dispose();
	}
	await assert.rejects(fetch(retainedUrl));
});
