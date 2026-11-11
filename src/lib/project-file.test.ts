import assert from 'node:assert/strict';
import { test } from 'node:test';
import { zipSync, unzipSync, type Zippable } from 'fflate';
import { createProjectDocument, type ProjectDocument } from './project';
import { ProjectAssets } from './project-assets';
import { parseProjectDocument } from './project-schema';
import { encodeProjectFile, decodeProjectFile, validateProjectPng } from './project-file';
import { createPageDraft } from '../components/editor/page-drafts';

// Actual 1x1 grayscale+alpha PNG, including compressed pixels and chunk checksums.
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
	'base64'
);
function fixture() {
	const project = createProjectDocument();
	project.pages = [{ id: 'page-4', name: '', type: 'modal', draft: createPageDraft('modal') }];
	project.nextPageId = 5;
	const draft = project.pages[0].draft;
	draft.modalElements = [
		{
			id: 7,
			name: '',
			type: 'slider',
			label: '',
			minimumValue: '-',
			maximumValue: '1e',
			options: { defaultValue: '', valueStep: 'not a number', tooltip: '\n\n' }
		},
		{
			id: 8,
			name: 'choices',
			type: 'dropdown',
			label: '',
			items: ['same', '', 'same', ''],
			options: { tooltip: '' }
		}
	];
	draft.nextElementId = 9;
	draft.submit = { text: '', action: 'Open page', targetPage: '', notes: 'first\n\nlast\n' };
	project.metadata.version = 'unfinished';
	project.metadata.targetVersion = '';
	project.textures = [
		{ id: 'sample-amethyst', name: 'first', path: 'textures/first', assetId: 'image-1' },
		{ id: 'second', name: 'second', path: 'textures/second', assetId: 'image-1' }
	];
	return project;
}
function archive(project: unknown, entries: Zippable = {}) {
	return new Blob([
		zipSync({ 'project.json': new TextEncoder().encode(JSON.stringify(project)), ...entries })
	]);
}

test('portable projects preserve editable drafts and independent identities, deduplicating active assets', async () => {
	const project = fixture();
	const assets = new ProjectAssets();
	assets.add(new Blob([PNG], { type: 'image/png' }), 'image-1');
	assets.add(new Blob([PNG], { type: 'image/png' }), 'unused');
	const packed = await encodeProjectFile(project, assets);
	const files = unzipSync(new Uint8Array(await packed.arrayBuffer()));
	assert.deepEqual(Object.keys(files).sort(), ['assets/image-1.png', 'project.json']);
	const result = await decodeProjectFile(packed);
	try {
		assert.deepEqual(result.project, project);
		assert.deepEqual(
			new Uint8Array(await (await result.assets.blob('image-1')).arrayBuffer()),
			new Uint8Array(PNG)
		);
		assert.notEqual(result.project, project);
		assert.notEqual(result.project.pages[0].draft, project.pages[0].draft);
		result.project.pages[0].draft.submit.notes = 'changed';
		assert.equal(project.pages[0].draft.submit.notes, 'first\n\nlast\n');
		assert.equal(result.assets.url('unused'), '');
	} finally {
		result.assets.dispose();
		assets.dispose();
	}
	const other = createProjectDocument();
	assert.notEqual(project.id, other.id);
	assert.notEqual(project.packs.behavior, other.packs.behavior);
});

test('schema reconstructs only declared fields without aliases or prototype pollution', () => {
	const source = fixture();
	const input = JSON.parse(
		JSON.stringify(source).replace(
			'"schemaVersion":1',
			'"schemaVersion":1,"__proto__":{"polluted":true},"execute":"evil"'
		)
	);
	input.pages[0].draft.modalElements[1].options.constructor = 'evil';
	const parsed = parseProjectDocument(input);
	assert.deepEqual(parsed, source);
	assert.equal(Object.hasOwn(parsed, '__proto__'), false);
	assert.equal(Object.hasOwn(parsed, 'execute'), false);
	input.pages[0].draft.modalElements[1].items[0] = 'mutated';
	const dropdown = parsed.pages[0].draft.modalElements[1];
	assert.equal(dropdown.type, 'dropdown');
	if (dropdown.type === 'dropdown') assert.equal(dropdown.items[0], 'same');
});

test('schema rejects wrong types, discriminants, IDs, UUIDs and reused counters', () => {
	const cases: Array<(project: ProjectDocument) => void> = [
		(p) => {
			Reflect.set(p, 'schemaVersion', 2);
		},
		(p) => {
			p.id = 'not-a-uuid';
		},
		(p) => {
			p.packs.resourcesModule = 'wrong';
		},
		(p) => {
			p.packs.script = p.packs.behavior.toUpperCase();
		},
		(p) => {
			p.pages[0].id = '../page';
		},
		(p) => {
			p.textures[0].assetId = 'x/y';
		},
		(p) => {
			p.pages.push(structuredClone(p.pages[0]));
		},
		(p) => {
			p.textures[1].id = p.textures[0].id;
		},
		(p) => {
			p.nextPageId = 4;
		},
		(p) => {
			p.pages[0].draft.nextElementId = 8;
		},
		(p) => {
			p.pages[0].draft.modalElements[1].id = 7;
		},
		(p) => {
			p.pages[0].draft.type = 'action';
		},
		(p) => {
			Reflect.set(p.pages[0].draft, 'title', 12);
		},
		(p) => {
			Reflect.deleteProperty(p.metadata, 'description');
		},
		(p) => {
			Reflect.set(p.pages[0].draft.modalElements[0], 'minimumValue', 2);
		},
		(p) => {
			Reflect.set(p.pages[0].draft.modalElements[0], 'type', 'button');
		}
	];
	for (const change of cases) {
		const project = fixture();
		change(project);
		assert.throws(() => parseProjectDocument(project));
	}
});

test('missing, corrupt, non-PNG and surplus assets fail without changing the current project', async () => {
	const current = fixture();
	const before = structuredClone(current);
	const corrupt = Uint8Array.from(PNG);
	corrupt[45] ^= 1;
	const entries: Zippable[] = [
		{},
		{ 'assets/image-1.png': new Uint8Array([1, 2, 3]) },
		{ 'assets/image-1.png': corrupt },
		{ 'assets/image-1.png': PNG, 'assets/surplus.png': PNG }
	];
	for (const files of entries) {
		await assert.rejects(decodeProjectFile(archive(current, files)));
		assert.deepEqual(current, before);
	}
	await assert.rejects(validateProjectPng(new Blob([PNG.subarray(0, PNG.length - 1)])));
});

test('unsafe ZIP paths, duplicate names, unsupported schemas and oversized entries fail', async () => {
	const project = fixture();
	for (const name of [
		'../project.json',
		'/project.json',
		'assets/../x.png',
		'assets\\x.png',
		'assets/a.png/child',
		'__proto__'
	]) {
		// fflate cannot construct __proto__ entries; patch equal-length ZIP header names.
		const storedName = name === '__proto__' ? 'bad_proto' : name;
		const bytes = new Uint8Array(await archive(project, { [storedName]: PNG }).arrayBuffer());
		if (storedName !== name) {
			const original = new TextEncoder().encode(storedName);
			const replacement = new TextEncoder().encode(name);
			for (let offset = 0; offset <= bytes.length - original.length; offset++) {
				if (original.every((byte, index) => bytes[offset + index] === byte))
					bytes.set(replacement, offset);
			}
		}
		await assert.rejects(decodeProjectFile(new Blob([bytes])));
	}
	const duplicate = zipSync({
		'project.json': new TextEncoder().encode(JSON.stringify(project)),
		'assets/a.png': PNG,
		'assets/b.png': PNG
	});
	const search = new TextEncoder().encode('assets/b.png');
	for (let offset = 0; offset <= duplicate.length - search.length; offset++) {
		if (search.every((byte, index) => duplicate[offset + index] === byte))
			duplicate[offset + 7] = 'a'.charCodeAt(0);
	}
	await assert.rejects(decodeProjectFile(new Blob([duplicate])), /Duplicate ZIP entry/);
	const oversized = zipSync({ 'project.json': new TextEncoder().encode('{}') });
	const view = new DataView(oversized.buffer);
	for (let offset = 0; offset + 46 <= oversized.length; offset++) {
		if (view.getUint32(offset, true) === 0x02014b50)
			view.setUint32(offset + 24, 9 * 1024 * 1024, true);
	}
	await assert.rejects(decodeProjectFile(new Blob([oversized])), /resource limits/);
	await assert.rejects(
		decodeProjectFile(archive({ ...project, schemaVersion: 99 }, { 'assets/image-1.png': PNG }))
	);
	await assert.rejects(decodeProjectFile(new Blob(['not a zip archive at all'])));
});

test('partial decode releases asset URLs when a later PNG fails', async () => {
	const project = fixture();
	project.textures[1].assetId = 'image-2';
	const created: string[] = [];
	const revoked: string[] = [];
	const create = URL.createObjectURL;
	const revoke = URL.revokeObjectURL;
	URL.createObjectURL = () => {
		const url = `blob:test-${created.length}`;
		created.push(url);
		return url;
	};
	URL.revokeObjectURL = (url) => {
		revoked.push(url);
	};
	try {
		await assert.rejects(
			decodeProjectFile(
				archive(project, { 'assets/image-1.png': PNG, 'assets/image-2.png': new Uint8Array([0]) })
			)
		);
		assert.equal(created.length, 1);
		assert.deepEqual(revoked, created);
	} finally {
		URL.createObjectURL = create;
		URL.revokeObjectURL = revoke;
	}
});
