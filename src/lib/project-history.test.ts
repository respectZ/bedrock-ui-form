import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ProjectDocument } from './project';
import { ProjectHistory } from './project-history';

function createDocument(): ProjectDocument {
	const draft: ProjectDocument['pages'][number]['draft'] = {
		type: 'action',
		title: 'Destinations',
		body: 'Choose a destination.',
		button1: {
			text: 'Continue',
			action: 'Open page',
			targetPage: 'destination',
			notes: 'First button'
		},
		button2: { text: 'Back', action: 'Back', targetPage: '', notes: 'Second button' },
		actionElements: [
			{
				id: 7,
				name: 'Travel',
				type: 'button',
				label: 'Travel',
				icon: 'textures/ui/travel.png',
				action: 'Open page',
				targetPage: 'destination',
				notes: 'Teleport after selection'
			}
		],
		modalElements: [],
		submitLabel: 'Travel',
		submit: {
			text: 'Travel',
			action: 'Open page',
			targetPage: 'destination',
			notes: 'Submit notes'
		},
		nextElementId: 8
	};
	const document: ProjectDocument = {
		schemaVersion: 1,
		id: 'project',
		metadata: {
			name: 'Travel UI',
			namespace: 'travel_ui',
			description: 'A travel project',
			version: '1.2.3',
			entryPageId: 'destination',
			targetVersion: '1.21.100',
			hashSeed: 0
		},
		packs: {
			behavior: 'behavior',
			behaviorModule: 'behavior-module',
			script: 'script',
			resources: 'resources',
			resourcesModule: 'module'
		},
		pages: [
			{ id: 'menu', name: 'Menu', type: 'action', draft },
			{
				id: 'destination',
				name: 'Destination',
				type: 'message',
				draft: { ...structuredClone(draft), type: 'message', actionElements: [] }
			},
			{
				id: 'settings',
				name: 'Settings',
				type: 'modal',
				draft: { ...structuredClone(draft), type: 'modal', actionElements: [] }
			}
		],
		textures: [
			{
				id: 'travel',
				name: 'Travel icon',
				path: 'textures/ui/travel.png',
				assetId: 'asset-original'
			}
		],
		nextPageId: 4
	};
	return document;
}

test('undo and redo restore deleted pages, incoming links, entry page and identifiers together', () => {
	const document = createDocument();
	const original = structuredClone(document);
	const history = new ProjectHistory(document);
	assert.equal(history.canUndo, false);
	assert.equal(history.canRedo, false);
	assert.equal(history.undo(), null);
	assert.equal(history.redo(), null);

	document.pages.splice(1, 1);
	document.metadata.entryPageId = 'menu';
	document.nextPageId = 5;
	for (const page of document.pages) {
		for (const button of [page.draft.button1, page.draft.button2, page.draft.submit]) {
			if (button.targetPage === 'destination') {
				button.action = 'No action';
				button.targetPage = '';
			}
		}
		for (const element of page.draft.actionElements) {
			if (element.type === 'button' && element.targetPage === 'destination') {
				element.action = 'No action';
				element.targetPage = '';
			}
		}
	}
	const deleted = structuredClone(document);
	history.capture(document, JSON.stringify(document));

	assert.equal(history.canUndo, true);
	assert.deepEqual(history.undo(), original);
	assert.equal(history.canUndo, false);
	assert.equal(history.canRedo, true);
	assert.deepEqual(history.redo(), deleted);
	assert.equal(history.canRedo, false);
});

test('snapshots restore textures, assignments, notes and all page draft state without mutable references', () => {
	const document = createDocument();
	const original = structuredClone(document);
	const history = new ProjectHistory(document);
	document.textures = [
		{ id: 'replacement', name: 'New icon', path: 'textures/ui/new.png', assetId: 'asset-new' }
	];
	const button = document.pages[0].draft.actionElements[0];
	assert.equal(button.type, 'button');
	if (button.type !== 'button') throw new Error('Expected button fixture');
	button.icon = 'textures/ui/new.png';
	button.notes = 'Run the replacement command';
	button.targetPage = 'settings';
	document.pages[1].draft.button1.notes = 'New first-button notes';
	document.pages[1].draft.button2.notes = 'New second-button notes';
	document.pages[2].draft.submit.notes = 'New submit notes';
	document.pages[2].draft.submit.targetPage = 'menu';
	document.pages[2].draft.submitLabel = 'Apply';
	document.pages[2].draft.modalElements.push({
		id: 8,
		name: 'Distance',
		type: 'slider',
		label: 'Distance',
		minimumValue: '1',
		maximumValue: '100',
		options: { defaultValue: '10', valueStep: '1', tooltip: 'Blocks' }
	});
	document.pages[2].draft.nextElementId = 9;
	const edited = structuredClone(document);
	history.capture(document, JSON.stringify(document));

	// Mutating the captured source or a returned undo document cannot change stored snapshots.
	document.textures[0].assetId = 'not-captured';
	document.pages[0].draft.title = 'Not captured';
	const restored = history.undo();
	assert.deepEqual(restored, original);
	assert.ok(restored);
	restored.pages[0].draft.button1.notes = 'External mutation';
	restored.textures[0].assetId = 'external-asset';
	assert.deepEqual(history.redo(), edited);
	assert.deepEqual(history.undo(), original);
	assert.deepEqual(history.retainedAssetIds(), new Set(['asset-original', 'asset-new']));
});

test('returning a typing group to its starting value leaves no empty undo step', () => {
	const document = createDocument();
	const originalName = document.metadata.name;
	const history = new ProjectHistory(document);
	document.metadata.name = 'Temporary edit';
	history.capture(document, JSON.stringify(document), 'metadata:name', 10);
	document.metadata.name = originalName;
	history.capture(document, JSON.stringify(document), 'metadata:name', 20);
	assert.equal(history.canUndo, false);
	assert.equal(history.canRedo, false);
	assert.equal(history.undo(), null);
});

test('consecutive typing groups preserve the pre-edit state and use the last edit time', () => {
	const document = createDocument();
	const original = structuredClone(document);
	const history = new ProjectHistory(document);
	for (const [name, timestamp] of [
		['T', 100],
		['Tr', 1000],
		['Travel', 1900]
	] as const) {
		document.metadata.name = name;
		history.capture(document, JSON.stringify(document), 'metadata:name', timestamp);
	}
	assert.deepEqual(history.undo(), original);
	assert.equal(history.canUndo, false);
	assert.equal(history.redo()?.metadata.name, 'Travel');
});

test('time and field boundaries create separate typing commands', () => {
	const document = createDocument();
	const history = new ProjectHistory(document);
	document.metadata.name = 'First';
	history.capture(document, JSON.stringify(document), 'metadata:name', 0);
	document.metadata.name = 'At boundary';
	history.capture(document, JSON.stringify(document), 'metadata:name', 1000);
	document.metadata.name = 'After boundary';
	history.capture(document, JSON.stringify(document), 'metadata:name', 2001);
	document.metadata.description = 'Different field';
	history.capture(document, JSON.stringify(document), 'metadata:description', 2002);

	assert.equal(history.undo()?.metadata.description, 'A travel project');
	assert.equal(history.undo()?.metadata.name, 'At boundary');
	assert.equal(history.undo()?.metadata.name, 'Travel UI');
	assert.equal(history.undo(), null);
});

test('identical captures add no command and a null capture closes the typing group', () => {
	const document = createDocument();
	const history = new ProjectHistory(document);
	document.metadata.name = 'First';
	history.capture(document, JSON.stringify(document), 'metadata:name', 10);
	history.capture(document, JSON.stringify(document), null, 11);
	document.metadata.name = 'Second';
	history.capture(document, JSON.stringify(document), 'metadata:name', 12);
	assert.equal(history.undo()?.metadata.name, 'First');
	assert.equal(history.undo()?.metadata.name, 'Travel UI');
	assert.equal(history.undo(), null);
});

test('null groups always make distinct commands, even with adjacent timestamps', () => {
	const document = createDocument();
	const history = new ProjectHistory(document);
	document.metadata.name = 'First';
	history.capture(document, JSON.stringify(document), null, 1);
	document.metadata.name = 'Second';
	history.capture(document, JSON.stringify(document), null, 2);
	assert.equal(history.undo()?.metadata.name, 'First');
	assert.equal(history.undo()?.metadata.name, 'Travel UI');
});

test('editing after undo invalidates redo and starts a fresh group without overwriting its base', () => {
	let document = createDocument();
	const history = new ProjectHistory(document);
	document.metadata.name = 'First';
	history.capture(document, JSON.stringify(document), 'metadata:name', 1);
	document.metadata.name = 'Second';
	history.capture(document, JSON.stringify(document), 'metadata:name', 2000);
	const restored = history.undo();
	assert.ok(restored);
	document = restored;
	assert.equal(history.canRedo, true);
	history.capture(document, JSON.stringify(document), null, 2001);
	assert.equal(history.canRedo, true, 'an identical capture is not a branch edit');
	document.metadata.name = 'Branch';
	history.capture(document, JSON.stringify(document), 'metadata:name', 2002);
	assert.equal(history.canRedo, false);
	assert.equal(history.redo(), null);
	assert.equal(history.undo()?.metadata.name, 'First');
	assert.equal(history.redo()?.metadata.name, 'Branch');
});

test('reset replaces the base snapshot and releases undo, redo and old asset references', () => {
	const document = createDocument();
	const history = new ProjectHistory(document);
	document.metadata.name = 'Edited';
	document.textures[0].assetId = 'asset-edited';
	history.capture(document, JSON.stringify(document), 'metadata:name', 1);
	history.undo();
	const replacement = createDocument();
	replacement.id = 'replacement';
	replacement.textures[0].assetId = 'asset-replacement';
	history.reset(replacement);
	assert.equal(history.canUndo, false);
	assert.equal(history.canRedo, false);
	assert.equal(history.undo(), null);
	assert.equal(history.redo(), null);
	assert.deepEqual(history.retainedAssetIds(), new Set(['asset-replacement']));
	replacement.metadata.name = 'Replacement edit';
	history.capture(replacement, JSON.stringify(replacement), 'metadata:name', 2);
	assert.equal(history.undo()?.metadata.name, 'Travel UI');
});

test('group replacement retains base and final assets but releases intermediate assets', () => {
	const document = createDocument();
	const history = new ProjectHistory(document);
	document.textures[0].assetId = 'asset-intermediate';
	history.capture(document, JSON.stringify(document), 'texture', 1);
	document.textures[0].assetId = 'asset-final';
	history.capture(document, JSON.stringify(document), 'texture', 2);
	assert.deepEqual(history.retainedAssetIds(), new Set(['asset-original', 'asset-final']));
	assert.equal(history.undo()?.textures[0].assetId, 'asset-original');
	assert.deepEqual(history.retainedAssetIds(), new Set(['asset-original', 'asset-final']));
	assert.equal(history.redo()?.textures[0].assetId, 'asset-final');
});

test('history bounds undo to 100 steps and retains only current, undo and redo assets', () => {
	let document = createDocument();
	document.textures[0].assetId = 'asset-0';
	const history = new ProjectHistory(document);
	for (let index = 1; index <= 105; index++) {
		document.textures[0].assetId = `asset-${index}`;
		history.capture(document, JSON.stringify(document), null, index);
	}
	const expected = new Set(Array.from({ length: 101 }, (_, index) => `asset-${index + 5}`));
	assert.deepEqual(history.retainedAssetIds(), expected);
	for (let index = 104; index >= 5; index--) {
		const restored = history.undo();
		assert.ok(restored);
		assert.equal(restored.textures[0].assetId, `asset-${index}`);
		document = restored;
	}
	assert.equal(history.undo(), null);
	assert.deepEqual(history.retainedAssetIds(), expected, 'redo snapshots must keep their assets');
	document.textures[0].assetId = 'asset-branch';
	history.capture(document, JSON.stringify(document));
	assert.deepEqual(history.retainedAssetIds(), new Set(['asset-5', 'asset-branch']));
	assert.equal(history.canRedo, false);
	const retained = history.retainedAssetIds();
	retained.clear();
	assert.deepEqual(history.retainedAssetIds(), new Set(['asset-5', 'asset-branch']));
});
