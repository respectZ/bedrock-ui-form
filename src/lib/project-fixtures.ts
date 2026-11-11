import { createProjectDocument } from './project';
import { createProjectMetadata } from './project-metadata';
import { createPageDraft } from '../components/editor/page-drafts';
import { textures } from '../components/editor/mockup';

export function createExampleProject(scene: string | null) {
	const project = createProjectDocument(createProjectMetadata('Sample project', 'sample_ui'));
	if (scene === 'empty') return project;
	project.pages = [
		{ id: 'action', name: 'ActionForm 1', type: 'action', draft: createPageDraft('action') },
		{ id: 'modal', name: 'ModalForm 2', type: 'modal', draft: createPageDraft('modal') },
		{ id: 'message', name: 'MessageForm 3', type: 'message', draft: createPageDraft('message') }
	];
	project.metadata.entryPageId = 'action';
	project.nextPageId = 4;
	if (scene !== 'empty-textures') {
		project.textures = textures.map((texture, index) => ({
			id: `texture-${index}`,
			name: texture.name,
			path: texture.path,
			assetId: 'sample-amethyst'
		}));
	} else {
		for (const page of project.pages) {
			for (const element of page.draft.actionElements) {
				if (element.type === 'button') element.icon = undefined;
			}
		}
	}
	return project;
}
