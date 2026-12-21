import type { ProjectDocument, ProjectPage } from '#lib/project.ts';
import { dropdownChoices } from '#lib/form-options.ts';
import { parseSliderNumber, validateSlider } from '#lib/slider-validation.ts';
import type { ActionElementDraft, ModalElementDraft } from '../../components/editor/element-drafts';
import type { BedrockProjectFile } from './project';
import type { BedrockActionPage, BedrockModalPage, BedrockPage } from './template/types';
import typesContent from './template/types.ts?raw';
import showContent from './template/show.ts?raw';

type BedrockActionElement = BedrockActionPage['actionElements'][number];
type BedrockModalElement = BedrockModalPage['modalElements'][number];

function exportActionElement(element: ActionElementDraft): BedrockActionElement {
	switch (element.type) {
		case 'divider':
			return { type: 'divider' };
		case 'header':
			return { type: 'header', label: element.label };
		case 'label':
			return { type: 'label', label: element.label };
		case 'button':
			return {
				type: 'button',
				label: element.label,
				action: element.action,
				targetPage: element.targetPage,
				notes: element.notes,
				icon: element.icon?.replace(/\.[^/.]+$/, '')
			};
	}
}

// Drafts keep slider numbers as editable text; the script needs real numbers. Blank dropdown
// options are omitted, so each dropdown keeps the original index of every visible option.
function exportModalElement(element: ModalElementDraft, pageId: string): BedrockModalElement {
	switch (element.type) {
		case 'divider':
			return { type: 'divider' };
		case 'header':
			return { type: 'header', label: element.label };
		case 'label':
			return { type: 'label', label: element.label };
		case 'input':
			return {
				id: element.id,
				type: 'input',
				label: element.label,
				placeholderText: element.placeholderText,
				options: element.options
			};
		case 'toggle':
			return { id: element.id, type: 'toggle', label: element.label, options: element.options };
		case 'dropdown': {
			const choices = dropdownChoices(element.items);
			const defaultValueIndex = choices.findIndex(
				(choice) => choice.index === element.options?.defaultValueIndex
			);
			if (defaultValueIndex < 0) {
				throw new Error(
					`Invalid dropdown options/default on page "${pageId}", element ${element.id}.`
				);
			}
			return {
				id: element.id,
				type: 'dropdown',
				label: element.label,
				items: choices.map((choice) => choice.label),
				optionIndexes: choices.map((choice) => choice.index),
				options: { defaultValueIndex, tooltip: element.options?.tooltip }
			};
		}
		case 'slider':
			if (Object.values(validateSlider(element)).some(Boolean)) {
				throw new Error(`Invalid slider numbers on page "${pageId}", element ${element.id}.`);
			}
			return {
				id: element.id,
				type: 'slider',
				label: element.label,
				minimumValue: parseSliderNumber(element.minimumValue)!,
				maximumValue: parseSliderNumber(element.maximumValue)!,
				options: {
					defaultValue: parseSliderNumber(element.options.defaultValue)!,
					valueStep: parseSliderNumber(element.options.valueStep)!,
					tooltip: element.options.tooltip
				}
			};
	}
}

function exportPage(page: ProjectPage): BedrockPage {
	const draft = page.draft;
	switch (draft.type) {
		case 'action':
			return {
				type: 'action',
				title: draft.title,
				body: draft.body,
				actionElements: draft.actionElements.map(exportActionElement)
			};
		case 'modal':
			return {
				type: 'modal',
				title: draft.title,
				modalElements: draft.modalElements.map((element) => exportModalElement(element, page.id)),
				submit: { ...draft.submit, text: draft.submitLabel }
			};
		case 'message':
			return {
				type: 'message',
				title: draft.title,
				body: draft.body,
				button1: draft.button1,
				button2: draft.button2,
				submit: { ...draft.submit, text: draft.button1.text }
			};
	}
}

function createPages(project: ProjectDocument) {
	const content: string[] = [
		'import type { BedrockPage } from "./types";',
		'',
		'export const pages: Record<string, BedrockPage> = {'
	];
	for (const page of project.pages) {
		const draft = exportPage(page);
		content.push(`  "${page.id}": ${JSON.stringify(draft, null, 2).replace(/\n/g, '\n  ')},`);
	}
	content.push('};');
	return content.join('\n');
}

export function createUITypescript(project: ProjectDocument): BedrockProjectFile<string>[] {
	const pages = createPages(project);
	const encoder = new TextEncoder();
	return [
		{
			kind: 'scripts',
			filepath: 'pages.ts',
			content: pages,
			toBuffer(content) {
				return encoder.encode(content);
			}
		},

		{
			kind: 'scripts',
			filepath: 'types.ts',
			content: typesContent,
			toBuffer(content) {
				return encoder.encode(content);
			}
		},
		{
			kind: 'scripts',
			filepath: 'show.ts',
			content: showContent,
			toBuffer(content) {
				return encoder.encode(content);
			}
		}
	];
}
