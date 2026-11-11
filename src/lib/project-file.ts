import { unzipSync, zipSync, type Zippable } from 'fflate';
import type { ProjectDocument } from './project';
import { ProjectAssets } from './project-assets';
import { parseProjectDocument } from './project-schema';

const MIB = 1024 * 1024;
const COMPRESSED_LIMIT = 64 * MIB;
const TOTAL_LIMIT = 128 * MIB;
const JSON_LIMIT = 8 * MIB;
const PNG_LIMIT = 32 * MIB;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const PNG_CRC_TABLE = new Uint32Array(256);
for (let value = 0; value < PNG_CRC_TABLE.length; value++) {
	let crc = value;
	for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
	PNG_CRC_TABLE[value] = crc;
}
/** Validate actual source image bytes before allocating any object URL. */
export async function validateProjectPng(blob: Blob): Promise<Uint8Array<ArrayBuffer>> {
	if (blob.size > PNG_LIMIT || blob.size < 45)
		throw new Error('PNG size is invalid (maximum 32 MiB).');
	const bytes = new Uint8Array(await blob.arrayBuffer());
	if (PNG_SIGNATURE.some((byte, index) => bytes[index] !== byte))
		throw new Error('Invalid PNG signature.');
	const view = new DataView(bytes.buffer);
	let position = 8;
	let width = 0;
	let height = 0;
	let imageData = false;
	let ended = false;
	while (position < bytes.length) {
		if (position + 12 > bytes.length) throw new Error('Truncated PNG chunk.');
		const length = view.getUint32(position);
		const end = position + 12 + length;
		if (end > bytes.length) throw new Error('Truncated PNG chunk.');
		const kind = String.fromCharCode(...bytes.subarray(position + 4, position + 8));
		if (!/^[A-Za-z]{4}$/.test(kind)) throw new Error('Invalid PNG chunk.');
		let crc = 0xffffffff;
		for (let index = position + 4; index < end - 4; index++) {
			crc = (crc >>> 8) ^ PNG_CRC_TABLE[(crc ^ bytes[index]) & 255];
		}
		if ((crc ^ 0xffffffff) >>> 0 !== view.getUint32(end - 4))
			throw new Error('Corrupt PNG checksum.');
		if (position === 8) {
			if (kind !== 'IHDR' || length !== 13) throw new Error('Missing PNG IHDR.');
			width = view.getUint32(position + 8);
			height = view.getUint32(position + 12);
			if (!width || !height || width > 16384 || height > 16384 || width * height > 64 * MIB)
				throw new Error('PNG dimensions exceed limits.');
			const depth = bytes[position + 16];
			const color = bytes[position + 17];
			const depths: Record<number, readonly number[]> = {
				0: [1, 2, 4, 8, 16],
				2: [8, 16],
				3: [1, 2, 4, 8],
				4: [8, 16],
				6: [8, 16]
			};
			if (
				!depths[color]?.includes(depth) ||
				bytes[position + 18] !== 0 ||
				bytes[position + 19] !== 0 ||
				bytes[position + 20] > 1
			)
				throw new Error('Invalid PNG IHDR.');
		} else if (kind === 'IHDR') throw new Error('Duplicate PNG IHDR.');
		if (kind === 'IDAT') imageData = true;
		if (kind === 'IEND') {
			if (length !== 0 || !imageData || end !== bytes.length)
				throw new Error('Invalid PNG ending.');
			ended = true;
		}
		position = end;
	}
	if (!ended) throw new Error('Missing PNG ending.');
	if (typeof createImageBitmap === 'function') {
		const bitmap = await createImageBitmap(blob);
		try {
			if (bitmap.width !== width || bitmap.height !== height)
				throw new Error('Invalid decoded PNG dimensions.');
		} finally {
			bitmap.close();
		}
	}
	return bytes;
}

export async function encodeProjectFile(
	project: ProjectDocument,
	assets: ProjectAssets
): Promise<Blob> {
	const document = parseProjectDocument(project);
	const json = new TextEncoder().encode(JSON.stringify(document));
	if (json.length > JSON_LIMIT) throw new Error('Project JSON exceeds 8 MiB.');
	const files: Zippable = { 'project.json': json };
	let total = json.length;
	for (const assetId of new Set(document.textures.map((texture) => texture.assetId))) {
		const blob = await assets.blob(assetId);
		const bytes = await validateProjectPng(blob);
		total += blob.size;
		if (total > TOTAL_LIMIT) throw new Error('Project contents exceed 128 MiB.');
		files[`assets/${assetId}.png`] = [bytes, { level: 0 }];
	}
	const zip = zipSync(files, { level: 6 });
	if (zip.length > COMPRESSED_LIMIT) throw new Error('Project archive exceeds 64 MiB.');
	return new Blob([zip], { type: 'application/zip' });
}

export async function decodeProjectFile(
	blob: Blob
): Promise<{ project: ProjectDocument; assets: ProjectAssets }> {
	if (blob.size > COMPRESSED_LIMIT || blob.size < 22)
		throw new Error('Project archive size is invalid (maximum 64 MiB).');
	const bytes = new Uint8Array(await blob.arrayBuffer());
	const names = new Set<string>();
	let total = 0;
	// First inspect every central-directory entry without decompressing any payload.
	unzipSync(bytes, {
		filter: (entry) => {
			if (names.has(entry.name)) throw new Error(`Duplicate ZIP entry: ${entry.name}`);
			if (
				entry.name !== 'project.json' &&
				!/^assets\/[A-Za-z0-9][A-Za-z0-9_-]{0,127}\.png$/.test(entry.name)
			)
				throw new Error(`Unsafe ZIP entry: ${entry.name}`);
			names.add(entry.name);
			const limit = entry.name === 'project.json' ? JSON_LIMIT : PNG_LIMIT;
			if (
				entry.originalSize > limit ||
				entry.size > COMPRESSED_LIMIT ||
				(entry.compression !== 0 && entry.compression !== 8)
			)
				throw new Error('ZIP entry exceeds resource limits or uses unsupported compression.');
			if (entry.compression === 0 && entry.size !== entry.originalSize)
				throw new Error('Invalid stored ZIP size.');
			total += entry.originalSize;
			if (total > TOTAL_LIMIT) throw new Error('Project contents exceed 128 MiB.');
			return false;
		}
	});
	if (!names.has('project.json')) throw new Error('Missing project.json.');
	const json = unzipSync(bytes, { filter: (entry) => entry.name === 'project.json' })[
		'project.json'
	];
	const project = parseProjectDocument(
		JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(json))
	);
	const expected = new Set(project.textures.map((texture) => `assets/${texture.assetId}.png`));
	for (const name of names)
		if (name !== 'project.json' && !expected.has(name))
			throw new Error(`Undeclared ZIP entry: ${name}`);
	for (const name of expected)
		if (!names.has(name)) throw new Error(`Missing image asset: ${name}`);
	const extracted = unzipSync(bytes, { filter: (entry) => expected.has(entry.name) });
	const assets = new ProjectAssets();
	try {
		for (const name of expected) {
			const image = new Blob([extracted[name] as Uint8Array<ArrayBuffer>], { type: 'image/png' });
			await validateProjectPng(image);
			assets.add(image, name.slice(7, -4));
		}
		return { project, assets };
	} catch (error) {
		assets.dispose();
		throw error;
	}
}
