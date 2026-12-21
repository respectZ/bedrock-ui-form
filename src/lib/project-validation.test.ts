import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ProjectDocument, ProjectPage } from './project';
import type { ModalElementDraft, SliderElementDraft } from '../components/editor/element-drafts';
import { validateProject } from './project-validation';
import { validateSlider } from './slider-validation';

const assets = { url: (id: string) => (id === 'image' ? 'blob:test-image' : '') };
const noAction = () => ({ text: '', action: 'No action' as const, targetPage: '', notes: '' });
function page(id: string, type: ProjectPage['type'] = 'action'): ProjectPage {
	return {
		id,
		name: id,
		type,
		draft: {
			type,
			title: '',
			body: '',
			button1: noAction(),
			button2: noAction(),
			actionElements: [],
			modalElements: [],
			submitLabel: '',
			submit: noAction(),
			nextElementId: 1
		}
	};
}
function project(pages = [page('entry')]): ProjectDocument {
	return {
		schemaVersion: 1,
		id: 'project',
		packs: {
			behavior: 'b',
			behaviorModule: 'bm',
			script: 's',
			resources: 'r',
			resourcesModule: 'm'
		},
		metadata: {
			name: 'Project',
			namespace: 'project',
			description: '',
			version: '1.0.0',
			entryPageId: 'entry',
			targetVersion: '1.26.60',
			hashSeed: 0
		},
		pages,
		textures: [],
		nextPageId: 2
	};
}
function slider(): SliderElementDraft & { id: number; name: string } {
	return {
		id: 1,
		name: '',
		type: 'slider',
		label: '',
		minimumValue: '0',
		maximumValue: '10',
		options: { defaultValue: '0', valueStep: '1', tooltip: '' }
	};
}
function modalProject(element: ModalElementDraft) {
	const value = project([page('entry', 'modal')]);
	value.pages[0].draft.modalElements = [element];
	return value;
}
const errors = (value: ProjectDocument) =>
	validateProject(value, assets).filter((issue) => issue.severity === 'error');

test('blank titles and labels and decorative elements are supported', () => {
	const value = project();
	value.pages[0].draft.actionElements.push(
		{ id: 1, name: '', type: 'header', label: '' },
		{ id: 2, name: '', type: 'divider' }
	);
	assert.deepEqual(validateProject(value, assets), []);
	const modal = modalProject({ id: 1, name: '', type: 'label', label: '' });
	assert.deepEqual(validateProject(modal, assets), []);
});

test('metadata, empty pages and missing entry block export with inspector labels', () => {
	const value = project([]);
	Object.assign(value.metadata, {
		name: '',
		namespace: 'minecraft',
		version: 'x',
		targetVersion: '1.21.100'
	});
	const fields = errors(value).map((issue) => issue.field);
	for (const field of [
		'Project name',
		'Namespace',
		'Version',
		'Entry page',
		'Pages',
		'Target version'
	])
		assert.ok(fields.includes(field));
});

test('active cross-page targets include action, message and modal submit', () => {
	const action = page('entry');
	const message = page('message', 'message');
	const modal = page('modal', 'modal');
	action.draft.actionElements = [
		{
			id: 1,
			name: '',
			type: 'button',
			label: '',
			action: 'Open page',
			targetPage: 'message',
			notes: ''
		}
	];
	message.draft.button1 = { ...noAction(), action: 'Open page', targetPage: 'modal' };
	modal.draft.submit = { ...noAction(), action: 'Open page', targetPage: 'entry' };
	const value = project([action, message, modal]);
	assert.deepEqual(validateProject(value, assets), []);
	modal.draft.submit.targetPage = 'missing';
	assert.ok(
		errors(value).some(
			(issue) =>
				issue.pageId === 'modal' && issue.button === 'submit' && issue.field === 'Target page'
		)
	);
	message.draft.button1.targetPage = 'missing';
	message.draft.button2 = { ...noAction(), action: 'Open page', targetPage: 'missing' };
	const button = action.draft.actionElements[0];
	if (button.type === 'button') button.targetPage = 'missing';
	const targetIssues = errors(value).filter((issue) => issue.field === 'Target page');
	assert.deepEqual(
		targetIssues.map((issue) => [issue.pageId, issue.elementId ?? null, issue.button ?? null]),
		[
			['entry', 1, null],
			['message', null, 'button1'],
			['message', null, 'button2'],
			['modal', null, 'submit']
		]
	);
	assert.ok(targetIssues.every((issue) => !issue.blocksPreview));
});

test('stale inactive targets are ignored and unreachable pages warn', () => {
	const entry = page('entry', 'message');
	entry.draft.button1.targetPage = 'missing';
	const value = project([entry, page('other')]);
	assert.deepEqual(errors(value), []);
	assert.ok(
		validateProject(value, assets).some(
			(issue) => issue.severity === 'warning' && issue.pageId === 'other'
		)
	);
});

test('slider range endpoints are allowed; inverted range, zero step and out-of-range defaults block', () => {
	const element = slider();
	assert.deepEqual(Object.values(validateSlider(element)), ['', '', '', '']);
	element.options.defaultValue = '10';
	assert.equal(validateSlider(element).defaultValue, '');
	for (const value of ['-0.1', '10.1']) {
		element.options.defaultValue = value;
		assert.ok(
			errors(modalProject(element)).some(
				(issue) => issue.field === 'Default value' && issue.blocksPreview
			)
		);
	}
	element.maximumValue = '0';
	element.options.valueStep = '0';
	assert.ok(errors(modalProject(element)).some((issue) => issue.field === 'Step'));
	assert.ok(
		errors(modalProject(element)).some(
			(issue) => issue.field === 'Maximum' && issue.elementId === 1
		)
	);
});

test('slider rejects nondecimal and nonfinite numeric drafts without mutating them', () => {
	for (const invalid of ['', 'NaN', 'Infinity', '1e999', '0x10', '1,5', '--1']) {
		const element = slider();
		element.minimumValue = invalid;
		element.maximumValue = invalid;
		element.options.defaultValue = invalid;
		element.options.valueStep = invalid;
		const value = modalProject(element);
		const before = JSON.stringify(value);
		assert.deepEqual(
			errors(value)
				.map((issue) => issue.field)
				.sort(),
			['Default value', 'Maximum', 'Minimum', 'Step']
		);
		assert.equal(JSON.stringify(value), before);
	}
});

test('non-step-aligned slider default warns, floating-point-aligned values do not', () => {
	const element = slider();
	element.options.valueStep = '3';
	element.options.defaultValue = '2';
	assert.ok(
		validateProject(modalProject(element), assets).some(
			(issue) => issue.severity === 'warning' && issue.field === 'Default value'
		)
	);
	element.options.valueStep = '0.1';
	element.options.defaultValue = '0.3';
	assert.deepEqual(validateProject(modalProject(element), assets), []);
});

test('dropdown defaults refer to original array indices, retaining blank draft lines', () => {
	const element: ModalElementDraft = {
		id: 1,
		name: '',
		type: 'dropdown',
		label: '',
		items: ['', 'First', ' ', 'Second'],
		options: { defaultValueIndex: 3 }
	};
	const value = modalProject(element);
	const before = JSON.stringify(value);
	assert.deepEqual(validateProject(value, assets), []);
	assert.equal(JSON.stringify(value), before);
	for (const index of [0, 2, -1, 4, 1.5, NaN, undefined]) {
		element.options!.defaultValueIndex = index;
		assert.ok(errors(value).some((issue) => issue.field === 'Default option'));
	}
	element.items = ['', ' '];
	assert.ok(errors(value).some((issue) => issue.field === 'Options'));
});

test('unsafe texture paths block export', () => {
	for (const path of [
		'/a.png',
		'../a.png',
		'textures/../a.png',
		'textures/./a.png',
		'C:/a.png',
		'textures\\a.png',
		'//host/a.png',
		'a.jpg',
		'textures//a.png',
		'a.png ',
		'https://host/a.png'
	]) {
		const value = project();
		value.textures = [{ id: 'texture', name: '', path, assetId: 'image' }];
		assert.ok(
			errors(value).some((issue) => issue.field === 'Texture path'),
			path
		);
	}
});

test('unique page and texture IDs and case-insensitive PNG paths are required', () => {
	const value = project([page('entry'), page('entry')]);
	value.textures = [
		{ id: 'texture', name: 'First', path: 'textures/Icon.png', assetId: 'image' },
		{ id: 'texture', name: 'Second', path: 'textures/icon.PNG', assetId: 'image' }
	];
	const fields = errors(value).map((issue) => issue.field);
	for (const field of ['Page ID', 'Texture ID', 'Texture path']) assert.ok(fields.includes(field));
	const issues = validateProject(value, assets);
	assert.equal(new Set(issues.map((issue) => issue.id)).size, issues.length);
	assert.deepEqual(validateProject(value, assets), issues);
});

test('missing texture image assets and missing button texture references block', () => {
	const value = project();
	value.textures = [
		{ id: 'texture', name: 'Missing', path: 'textures/missing.png', assetId: 'gone' }
	];
	value.pages[0].draft.actionElements = [
		{
			id: 1,
			name: '',
			type: 'button',
			label: '',
			action: 'No action',
			targetPage: '',
			notes: '',
			icon: 'textures/absent.png'
		}
	];
	assert.ok(
		errors(value).some((issue) => issue.field === 'Texture asset' && issue.textureId === 'texture')
	);
	assert.ok(
		errors(value).some(
			(issue) => issue.field === 'Icon' && issue.elementId === 1 && issue.blocksPreview
		)
	);
});

test('supported modal control tooltips are preserved without compatibility errors', () => {
	const controls: ModalElementDraft[] = [
		{
			id: 1,
			name: '',
			type: 'input',
			label: '',
			placeholderText: '',
			options: { tooltip: 'Help' }
		},
		{ id: 2, name: '', type: 'toggle', label: '', options: { tooltip: 'Help' } },
		{
			id: 3,
			name: '',
			type: 'dropdown',
			label: '',
			items: ['One'],
			options: { defaultValueIndex: 0, tooltip: 'Help' }
		},
		{ ...slider(), id: 4, options: { defaultValue: '0', valueStep: '1', tooltip: 'Help' } }
	];
	const value = project([page('entry', 'modal')]);
	value.pages[0].draft.modalElements = controls;
	const before = JSON.stringify(value);
	assert.deepEqual(validateProject(value, assets), []);
	assert.equal(JSON.stringify(value), before);
});

test('an imported blank page name is actionable without changing native form content', () => {
	const value = project();
	value.pages[0].name = ' ';
	assert.deepEqual(
		errors(value).map((issue) => [issue.pageId, issue.field, !!issue.blocksPreview]),
		[['entry', 'Page name', false]]
	);
});

test('namespace identifiers reject line terminators before export or launch', () => {
	for (const namespace of ['valid\n', 'valid\r\n', 'valid\u2028', 'minecraft', 'Upper', '1bad']) {
		const value = project();
		value.metadata.namespace = namespace;
		assert.ok(
			errors(value).some((issue) => issue.field === 'Namespace'),
			JSON.stringify(namespace)
		);
	}
	for (const namespace of ['a', 'my_ui', 'ui_123']) {
		const value = project();
		value.metadata.namespace = namespace;
		assert.equal(
			errors(value).some((issue) => issue.field === 'Namespace'),
			false
		);
	}
});
