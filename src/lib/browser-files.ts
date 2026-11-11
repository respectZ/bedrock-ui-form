export type ProjectFileHandle = {
	name: string;
	createWritable: () => Promise<FileSystemWritableFileStream>;
};

type SavePickerWindow = Window & {
	showSaveFilePicker?: (options: {
		suggestedName: string;
		types: { description: string; accept: Record<string, string[]> }[];
	}) => Promise<ProjectFileHandle>;
};

export function fileSaveSupported() {
	return (
		typeof window !== 'undefined' &&
		typeof (window as SavePickerWindow).showSaveFilePicker === 'function'
	);
}

export function safeFileStem(name: string) {
	const stem = name
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9_-]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 96);
	return stem && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem) ? stem : 'bedrock-project';
}

export async function writeProjectFile(
	blob: Blob,
	filename: string,
	existing?: ProjectFileHandle
): Promise<ProjectFileHandle> {
	const picker = (window as SavePickerWindow).showSaveFilePicker;
	if (!existing && !picker)
		throw new Error('This browser cannot write directly to a file. Use Download copy.');
	const handle =
		existing ??
		(await picker!.call(window, {
			suggestedName: filename,
			types: [
				{ description: 'Bedrock UI project', accept: { 'application/zip': ['.bui-project'] } }
			]
		}));
	const writable = await handle.createWritable();
	try {
		await writable.write(blob);
		await writable.close();
	} catch (error) {
		await writable.abort().catch(() => undefined);
		throw error;
	}
	return handle;
}

export function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = filename;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
