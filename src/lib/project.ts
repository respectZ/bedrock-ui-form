import type { Form, TextureData } from './model';

export class Project {
	protected static readonly VERSION = 1;

	static async fromBlob(blob: Blob): Promise<Project> {
		const stream = blob.stream();
		const decompressedStream = stream.pipeThrough(new DecompressionStream('gzip'));
		const response = new Response(decompressedStream);
		const text = await response.text();
		return Project.fromJSON(text);
	}
	static fromJSON(json: string): Project {
		const data = JSON.parse(json);
		const project = new Project(data.namespace);
		return project;
	}

	version: number;
	forms: Record<string, Form> = {};
	textures: Record<string, TextureData> = {};

	constructor(public namespace: string) {
		this.version = Project.VERSION;
	}

	async export(): Promise<Blob> {
		const json = JSON.stringify(this, null);
		const stream = new Blob([json], { type: 'application/json' }).stream();
		const compressedStream = stream.pipeThrough(new CompressionStream('gzip'));
		const blob = new Response(compressedStream).blob();
		return blob;
	}
}
