import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ProjectDocument, ProjectPage } from './project';
import {
	buildMinecraftRuntime,
	compileMinecraftPage,
	mapMinecraftModalValues,
	minecraftOpenCommand
} from './minecraft-runtime';
import { transitionMinecraftNavigation } from './minecraft-navigation';

function page(id: string, type: ProjectPage['type']): ProjectPage {
	return {
		id,
		name: id,
		type,
		draft: {
			type,
			title: id,
			body: '',
			button1: { text: 'Continue', action: 'Open page', targetPage: 'settings', notes: '' },
			button2: { text: 'Close', action: 'No action', targetPage: '', notes: '' },
			actionElements: [],
			modalElements: [],
			submitLabel: 'Apply changes',
			submit: { text: 'Unused submit text', action: 'Back', targetPage: '', notes: '' },
			nextElementId: 100
		}
	};
}

function project(): ProjectDocument {
	return {
		schemaVersion: 1,
		id: 'project',
		nextPageId: 4,
		metadata: {
			name: 'Test project',
			namespace: 'test_ui',
			description: '',
			version: '1.0.0',
			entryPageId: 'root',
			targetVersion: '1.26.60'
		},
		packs: {
			behavior: 'behavior',
			script: 'script',
			resources: 'resources',
			resourcesModule: 'resourcesModule'
		},
		pages: [page('root', 'action'), page('settings', 'modal'), page('confirmation', 'message')],
		textures: []
	};
}

function modalPage(): ProjectPage {
	const modal = page('settings', 'modal');
	modal.draft.modalElements = [
		{
			id: 44,
			name: 'Name',
			type: 'input',
			label: 'Name',
			placeholderText: 'Enter name',
			options: { defaultValue: 'Guest', tooltip: 'Your displayed name' }
		},
		{
			id: 20,
			name: 'Choices',
			type: 'dropdown',
			label: 'Choices',
			items: ['', 'same', ' \t ', 'same', 'last', ''],
			options: { defaultValueIndex: 3, tooltip: 'Choose a slot' }
		},
		{
			id: 51,
			name: 'Enabled',
			type: 'toggle',
			label: 'Enabled',
			options: { defaultValue: true, tooltip: 'Enable it' }
		},
		{
			id: 12,
			name: 'Distance',
			type: 'slider',
			label: 'Distance',
			minimumValue: '-1.25',
			maximumValue: '2e1',
			options: { defaultValue: '0.50', valueStep: '2.5e-1', tooltip: 'Distance in blocks' }
		}
	];
	return modal;
}

test('modal answers map to stable element IDs and original visible dropdown indexes', () => {
	const compiled = compileMinecraftPage(modalPage());
	assert.deepEqual(mapMinecraftModalValues(compiled.modalSlots, ['Alex', 1, false, -0.25]), {
		'44': 'Alex',
		'20': 3,
		'51': false,
		'12': -0.25
	});
});

test('SDK undefined entries for noninteractive content do not shift control identities', () => {
	const slots = compileMinecraftPage(modalPage()).modalSlots;
	assert.deepEqual(
		mapMinecraftModalValues(slots, [
			undefined,
			undefined,
			'Alex',
			undefined,
			1,
			undefined,
			false,
			-0.25,
			undefined
		]),
		{ '44': 'Alex', '20': 3, '51': false, '12': -0.25 }
	);
	assert.deepEqual(mapMinecraftModalValues([], [undefined, undefined]), {});
});

test('duplicate dropdown labels retain distinct original indexes while blank options are omitted', () => {
	const slots = compileMinecraftPage(modalPage()).modalSlots;
	for (const [nativeIndex, originalIndex] of [1, 3, 4].entries()) {
		assert.equal(mapMinecraftModalValues(slots, ['', nativeIndex, true, 0])['20'], originalIndex);
	}
});

test('missing, excess and malformed modal values are rejected instead of silently remapped', () => {
	const slots = compileMinecraftPage(modalPage()).modalSlots;
	for (const values of [undefined, [], ['Alex', 0, true], ['Alex', 0, true, 1, 'extra']]) {
		assert.throws(() => mapMinecraftModalValues(slots, values), Error);
	}
	for (const values of [
		[undefined, 0, true, 0],
		[12, 0, true, 0],
		['', undefined, true, 0],
		['', -1, true, 0],
		['', 3, true, 0],
		['', 0.5, true, 0],
		['', Number.NaN, true, 0],
		['', 'same', true, 0],
		['', 0, undefined, 0],
		['', 0, 'true', 0],
		['', 0, true, undefined],
		['', 0, true, Number.NaN],
		['', 0, true, Number.POSITIVE_INFINITY]
	]) {
		assert.throws(() => mapMinecraftModalValues(slots, values), Error);
	}
	assert.deepEqual(mapMinecraftModalValues([], []), {});
});

test('input strings remain data without normalization or interpretation', () => {
	const text = '"; globalThis.attack = true; //\n` ${danger} \\ \u2028 </script>';
	assert.deepEqual(mapMinecraftModalValues([{ elementId: 0, type: 'input' }], [text]), {
		'0': text
	});
});

test('message button branches and modal submit navigation stay independent', () => {
	const message = page('confirmation', 'message');
	message.draft.button1.action = 'Back';
	message.draft.button1.targetPage = '';
	message.draft.button2.action = 'Open page';
	message.draft.button2.targetPage = 'settings';
	const compiled = compileMinecraftPage(message);
	const state = { pageId: 'confirmation', history: ['root'] };
	assert.deepEqual(transitionMinecraftNavigation(state, compiled.actions[0]), {
		pageId: 'root',
		history: []
	});
	assert.deepEqual(transitionMinecraftNavigation(state, compiled.actions[1]), {
		pageId: 'settings',
		history: ['root', 'confirmation']
	});
	const modal = modalPage();
	modal.draft.submit = { text: 'Submit', action: 'Open page', targetPage: 'root', notes: '' };
	assert.deepEqual(compileMinecraftPage(modal).submitAction, {
		action: 'Open page',
		targetPage: 'root'
	});
});

test('compiler rejects invalid slider numbers and ambiguous element IDs', () => {
	for (const field of ['minimumValue', 'maximumValue'] as const) {
		const modal = modalPage();
		const slider = modal.draft.modalElements.find((element) => element.type === 'slider');
		assert.ok(slider?.type === 'slider');
		slider[field] = '';
		assert.throws(() => compileMinecraftPage(modal), /Invalid slider numbers/);
	}
	for (const value of ['', 'NaN', 'Infinity', '1garbage', '0x10', '21']) {
		const modal = modalPage();
		const slider = modal.draft.modalElements.find((element) => element.type === 'slider');
		assert.ok(slider?.type === 'slider');
		slider.options.defaultValue = value;
		assert.throws(() => compileMinecraftPage(modal), /Invalid slider numbers/);
	}
	for (const id of [-1, 0.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1, 44]) {
		const modal = modalPage();
		modal.draft.modalElements[1].id = id;
		assert.throws(() => compileMinecraftPage(modal), /Invalid or duplicate element ID/);
	}
});

test('dropdown defaults must explicitly refer to a visible original option', () => {
	for (const defaultValueIndex of [undefined, -1, 0, 2, 5, 6, 1.5, Number.NaN, Infinity]) {
		const modal = modalPage();
		const dropdown = modal.draft.modalElements.find((element) => element.type === 'dropdown');
		assert.ok(dropdown?.type === 'dropdown');
		dropdown.options = defaultValueIndex === undefined ? undefined : { defaultValueIndex };
		assert.throws(() => compileMinecraftPage(modal), /Invalid dropdown/);
		if (defaultValueIndex === undefined) {
			dropdown.options = {};
			assert.throws(() => compileMinecraftPage(modal), /Invalid dropdown/);
		}
	}
	for (const items of [[], ['', ' ', '\t']]) {
		const modal = modalPage();
		const dropdown = modal.draft.modalElements.find((element) => element.type === 'dropdown');
		assert.ok(dropdown?.type === 'dropdown');
		dropdown.items = items;
		dropdown.options = { defaultValueIndex: 0 };
		assert.throws(() => compileMinecraftPage(modal), /Invalid dropdown/);
	}
});

test('compiler rejects mismatched form types', () => {
	const modal = modalPage();
	modal.draft.type = 'action';
	assert.throws(() => compileMinecraftPage(modal), /Form type mismatch/);
});

test('runtime rejects broken entry/link IDs and duplicate pages before generating a pack', () => {
	const document = project();
	document.metadata.entryPageId = 'missing';
	assert.throws(() => buildMinecraftRuntime(document), /entry page does not exist/);
	document.metadata.entryPageId = 'root';
	document.pages[2].draft.button1.targetPage = 'missing';
	assert.throws(() => buildMinecraftRuntime(document), /links to missing page/);
	document.pages[2].draft.button1.targetPage = 'settings';
	document.pages.push(structuredClone(document.pages[0]));
	assert.throws(() => buildMinecraftRuntime(document), /Page IDs must be unique/);
});

test('runtime validates modal submit links independently from message links', () => {
	const document = project();
	document.pages[1].draft.submit = {
		text: 'Submit',
		action: 'Open page',
		targetPage: 'missing',
		notes: ''
	};
	assert.throws(() => buildMinecraftRuntime(document), /links to missing page/);
});

test('public launch commands preserve the default entry and explicit existing page', () => {
	const document = project();
	assert.equal(minecraftOpenCommand(document), '/scriptevent test_ui:open');
	assert.equal(minecraftOpenCommand(document, 'settings'), '/scriptevent test_ui:open settings');
});

test('public launch commands reject unknown explicitly requested pages including empty IDs', () => {
	for (const pageId of ['', 'missing', ' settings', 'settings\nother']) {
		assert.throws(() => minecraftOpenCommand(project(), pageId), /Unknown form page/);
	}
});

test('runtime and launch commands reject reserved or unsafe namespaces', () => {
	for (const namespace of [
		'',
		'minecraft',
		'Uppercase',
		'1namespace',
		'two words',
		'test:open',
		'test\n',
		'test\r'
	]) {
		const document = project();
		document.metadata.namespace = namespace;
		assert.throws(() => minecraftOpenCommand(document), /Invalid Minecraft namespace/);
		assert.throws(() => buildMinecraftRuntime(document), /Invalid Minecraft namespace/);
	}
});

test('empty input, false toggle and zero slider responses are intentional values', () => {
	assert.deepEqual(
		mapMinecraftModalValues(
			[
				{ elementId: 0, type: 'input' },
				{ elementId: 1, type: 'toggle' },
				{ elementId: 2, type: 'dropdown', optionIndexes: [0] },
				{ elementId: 3, type: 'slider' }
			],
			['', false, 0, 0]
		),
		{
			'0': '',
			'1': false,
			'2': 0,
			'3': 0
		}
	);
});
