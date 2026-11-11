import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExampleProject } from './project-fixtures';
import { ProjectAssets } from './project-assets';
import { encodeProjectFile, decodeProjectFile } from './project-file';

const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
	'base64'
);

test('portable project files retain active and cached navigation across every form type', async () => {
	const project = createExampleProject(null);
	const action = project.pages[0].draft.actionElements[1];
	if (action.type !== 'button') throw new Error('Expected sample button');
	action.action = 'Open page';
	action.targetPage = 'modal';
	action.notes = 'Permission check\nthen navigate';
	project.pages[1].draft.submit.action = 'Back';
	project.pages[1].draft.submit.targetPage = 'message';
	project.pages[2].draft.button1.action = 'Open page';
	project.pages[2].draft.button1.targetPage = 'action';
	project.pages[2].draft.button2.action = 'No action';
	project.pages[2].draft.button2.targetPage = 'modal';
	const assets = new ProjectAssets();
	assets.add(new Blob([PNG], { type: 'image/png' }), 'sample-amethyst');
	const packed = await encodeProjectFile(project, assets);
	const reopened = await decodeProjectFile(packed);
	try {
		assert.deepEqual(reopened.project.pages[0].draft.actionElements[1], action);
		assert.deepEqual(reopened.project.pages[1].draft.submit, project.pages[1].draft.submit);
		assert.deepEqual(reopened.project.pages[2].draft.button1, project.pages[2].draft.button1);
		assert.deepEqual(reopened.project.pages[2].draft.button2, project.pages[2].draft.button2);
		assert.deepEqual(reopened.project.packs, project.packs);
	} finally {
		reopened.assets.dispose();
		assets.dispose();
	}
});
