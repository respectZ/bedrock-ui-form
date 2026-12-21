import type { BedrockProjectFile } from './project';
import esbuild from 'esbuild-wasm';

declare global {
	var __ESBUILD_INIT__: boolean;
}

function createPlugin(files: BedrockProjectFile<string>[]): esbuild.Plugin {
	return {
		name: 'bedrock-project-files',
		setup(build) {
			build.onResolve({ filter: /.*/ }, (args) => {
				const base = args.importer ? `file:///${args.importer}` : 'file:///';
				const resolved = new URL(args.path, base).pathname.slice(1);
				const file = files.find((f) =>
					[resolved, `${resolved}.ts`, `${resolved}.js`].includes(f.filepath)
				);
				if (file) {
					return { path: file.filepath, namespace: 'bedrock-project-files' };
				}
				if (!args.path.startsWith('.')) {
					return { path: args.path, external: true };
				}
			});
			build.onLoad({ filter: /.*/, namespace: 'bedrock-project-files' }, (args) => {
				const file = files.find((f) => f.filepath === args.path);
				if (file) {
					return {
						contents: file.content,
						loader: 'ts'
					};
				}
			});
		}
	};
}

export async function bundleScripts(files: BedrockProjectFile<string>[]): Promise<string> {
	if (!globalThis.__ESBUILD_INIT__) {
		globalThis.__ESBUILD_INIT__ = true;
		await esbuild.initialize({
			wasmURL: 'https://unpkg.com/esbuild-wasm@0.28.2/esbuild.wasm'
		});
	}
	const result = await esbuild.build({
		entryPoints: ['index.ts'],
		bundle: true,
		format: 'esm',
		write: false,
		minify: true,
		external: ['@minecraft/server', '@minecraft/server-ui'],
		plugins: [createPlugin(files)]
	});
	return result.outputFiles[0].text;
}
