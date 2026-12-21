import type { Form } from './model';
import { createProjectMetadata, type ProjectMetadata } from './project-metadata';
import type { PageDraft } from '../components/editor/page-drafts';

export type ProjectPage = {
	id: string;
	name: string;
	type: Form['type'];
	draft: PageDraft;
};
export type ProjectTexture = {
	id: string;
	name: string;
	path: string;
	assetId: string;
};
export type ProjectDocument = {
	schemaVersion: 1;
	id: string;
	metadata: ProjectMetadata;
	packs: {
		behavior: string;
		behaviorModule: string;
		script: string;
		resources: string;
		resourcesModule: string;
	};
	pages: ProjectPage[];
	textures: ProjectTexture[];
	nextPageId: number;
};

export function createProjectDocument(metadata = createProjectMetadata()): ProjectDocument {
	return {
		schemaVersion: 1,
		id: crypto.randomUUID(),
		metadata: { ...metadata },
		packs: {
			behavior: crypto.randomUUID(),
			behaviorModule: crypto.randomUUID(),
			script: crypto.randomUUID(),
			resources: crypto.randomUUID(),
			resourcesModule: crypto.randomUUID()
		},
		pages: [],
		textures: [],
		nextPageId: 1
	};
}
