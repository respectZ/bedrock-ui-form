import type { ProjectDocument, ProjectPage, ProjectTexture } from './project';
import type { PageDraft } from '../components/editor/page-drafts';
import type { ActionElementDraft, ModalElementDraft } from '../components/editor/element-drafts';

type RecordValue = Record<string, unknown>;
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function fail(field: string): never {
	throw new Error(`Invalid project field: ${field}`);
}
function object(value: unknown, field: string): RecordValue {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(field);
	const prototype = Object.getPrototypeOf(value);
	if (prototype !== Object.prototype && prototype !== null) return fail(field);
	return value as RecordValue;
}
function string(value: unknown, field: string): string {
	return typeof value === 'string' ? value : fail(field);
}
function id(value: unknown, field: string): string {
	const result = string(value, field);
	return idPattern.test(result) ? result : fail(field);
}
function uuid(value: unknown, field: string): string {
	const result = string(value, field);
	return uuidPattern.test(result) ? result : fail(field);
}
function integer(value: unknown, field: string): number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
		? value
		: fail(field);
}
function array(value: unknown, field: string): unknown[] {
	return Array.isArray(value) ? value : fail(field);
}
function unique(values: (string | number)[], field: string) {
	if (new Set(values).size !== values.length) fail(field);
}
function action(value: unknown): PageDraft['submit'] {
	const data = object(value, 'action');
	const kind = data.action;
	if (kind !== 'No action' && kind !== 'Back' && kind !== 'Open page') fail('action');
	return {
		text: string(data.text, 'text'),
		action: kind,
		targetPage: string(data.targetPage, 'targetPage'),
		notes: string(data.notes, 'notes')
	};
}
function element(value: unknown, modal: false): ActionElementDraft;
function element(value: unknown, modal: true): ModalElementDraft;
function element(value: unknown, modal: boolean): ActionElementDraft | ModalElementDraft {
	const data = object(value, 'element');
	const identity = { id: integer(data.id, 'element.id'), name: string(data.name, 'element.name') };
	if (data.type === 'divider') return { ...identity, type: 'divider' };
	const label = string(data.label, 'label');
	if (data.type === 'header' || data.type === 'label')
		return { ...identity, type: data.type, label };
	if (!modal && data.type === 'button') {
		const behavior = action({
			text: label,
			action: data.action,
			targetPage: data.targetPage,
			notes: data.notes
		});
		return {
			...identity,
			type: 'button',
			label,
			action: behavior.action,
			targetPage: behavior.targetPage,
			notes: behavior.notes,
			...(data.icon === undefined ? {} : { icon: string(data.icon, 'icon') })
		};
	}
	if (!modal) return fail('action element type');
	if (data.type === 'slider') {
		const options = object(data.options, 'slider.options');
		return {
			...identity,
			type: 'slider',
			label,
			minimumValue: string(data.minimumValue, 'minimumValue'),
			maximumValue: string(data.maximumValue, 'maximumValue'),
			options: {
				defaultValue: string(options.defaultValue, 'defaultValue'),
				valueStep: string(options.valueStep, 'valueStep'),
				tooltip: string(options.tooltip, 'tooltip')
			}
		};
	}
	const options = data.options === undefined ? undefined : object(data.options, 'options');
	const tooltip =
		options?.tooltip === undefined ? {} : { tooltip: string(options.tooltip, 'tooltip') };
	if (data.type === 'input')
		return {
			...identity,
			type: 'input',
			label,
			placeholderText: string(data.placeholderText, 'placeholderText'),
			...(options === undefined
				? {}
				: {
						options: {
							...tooltip,
							...(options.defaultValue === undefined
								? {}
								: { defaultValue: string(options.defaultValue, 'defaultValue') })
						}
					})
		};
	if (data.type === 'dropdown')
		return {
			...identity,
			type: 'dropdown',
			label,
			items: array(data.items, 'items').map((item) => string(item, 'item')),
			...(options === undefined
				? {}
				: {
						options: {
							...tooltip,
							...(options.defaultValueIndex === undefined
								? {}
								: { defaultValueIndex: integer(options.defaultValueIndex, 'defaultValueIndex') })
						}
					})
		};
	if (data.type === 'toggle') {
		if (options?.defaultValue !== undefined && typeof options.defaultValue !== 'boolean')
			fail('defaultValue');
		return {
			...identity,
			type: 'toggle',
			label,
			...(options === undefined
				? {}
				: {
						options: {
							...tooltip,
							...(options.defaultValue === undefined
								? {}
								: { defaultValue: options.defaultValue as boolean })
						}
					})
		};
	}
	return fail('modal element type');
}
function page(value: unknown): ProjectPage {
	const data = object(value, 'page');
	const type = data.type;
	if (type !== 'action' && type !== 'message' && type !== 'modal') return fail('page.type');
	const draft = object(data.draft, 'draft');
	if (draft.type !== type) fail('draft.type');
	const actionElements = array(draft.actionElements, 'actionElements').map((value) =>
		element(value, false)
	);
	const modalElements = array(draft.modalElements, 'modalElements').map((value) =>
		element(value, true)
	);
	const ids = [...actionElements, ...modalElements].map((item) => item.id);
	unique(ids, 'element IDs');
	const nextElementId = integer(draft.nextElementId, 'nextElementId');
	if (ids.some((id) => id >= nextElementId)) fail('nextElementId');
	return {
		id: id(data.id, 'page.id'),
		name: string(data.name, 'page.name'),
		type,
		draft: {
			type,
			title: string(draft.title, 'title'),
			body: string(draft.body, 'body'),
			button1: action(draft.button1),
			button2: action(draft.button2),
			actionElements,
			modalElements,
			submitLabel: string(draft.submitLabel, 'submitLabel'),
			submit: action(draft.submit),
			nextElementId
		}
	};
}

/** Parse editable data, not export readiness; return only fresh, known data fields. */
export function parseProjectDocument(value: unknown): ProjectDocument {
	const data = object(value, 'project');
	if (data.schemaVersion !== 1) fail('schemaVersion');
	const metadata = object(data.metadata, 'metadata');
	const packs = object(data.packs, 'packs');
	const packIdentities = {
		behavior: uuid(packs.behavior, 'packs.behavior'),
		behaviorModule: uuid(packs.behaviorModule, 'packs.behaviorModule'),
		script: uuid(packs.script, 'packs.script'),
		resources: uuid(packs.resources, 'packs.resources'),
		resourcesModule: uuid(packs.resourcesModule, 'packs.resourcesModule')
	};
	unique(
		Object.values(packIdentities).map((value) => value.toLowerCase()),
		'pack and module UUIDs'
	);
	const pages = array(data.pages, 'pages').map(page);
	const textures: ProjectTexture[] = array(data.textures, 'textures').map((value) => {
		const texture = object(value, 'texture');
		return {
			id: id(texture.id, 'texture.id'),
			name: string(texture.name, 'texture.name'),
			path: string(texture.path, 'texture.path'),
			assetId: id(texture.assetId, 'assetId')
		};
	});
	unique(
		pages.map((page) => page.id),
		'page IDs'
	);
	unique(
		textures.map((texture) => texture.id),
		'texture IDs'
	);
	const nextPageId = integer(data.nextPageId, 'nextPageId');
	if (
		nextPageId < 1 ||
		pages.some((page) => /^page-\d+$/.test(page.id) && Number(page.id.slice(5)) >= nextPageId)
	)
		fail('nextPageId');
	return {
		schemaVersion: 1,
		id: uuid(data.id, 'project.id'),
		metadata: {
			name: string(metadata.name, 'metadata.name'),
			namespace: string(metadata.namespace, 'namespace'),
			description: string(metadata.description, 'description'),
			version: string(metadata.version, 'version'),
			entryPageId: string(metadata.entryPageId, 'entryPageId'),
			targetVersion: string(metadata.targetVersion, 'targetVersion'),
			hashSeed: integer(metadata.hashSeed, 'hashSeed')
		},
		packs: packIdentities,
		pages,
		textures,
		nextPageId
	};
}
