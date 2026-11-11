import type { Form } from '#lib/model.ts';
import type { ActionElementDraft, ModalElementDraft } from './element-drafts';
import { messageForm, modalForm } from './mockup';

type MessageButtonDraft = {
	text: string;
	action: 'No action' | 'Back' | 'Open page';
	targetPage: string;
	notes: string;
};

export type PageDraft = {
	type: Form['type'];
	title: string;
	body: string;
	button1: MessageButtonDraft;
	button2: MessageButtonDraft;
	actionElements: ActionElementDraft[];
	modalElements: ModalElementDraft[];
	submitLabel: string;
	submit: MessageButtonDraft;
	selectedIndex: number;
	nextElementId: number;
};

export function createPageDraft(type: Form['type']): PageDraft {
	let nextElementId = 0;
	const modalElements: ModalElementDraft[] =
		type === 'modal'
			? modalForm.elements.map((element) => {
					const draft = {
						...structuredClone(element),
						id: nextElementId++,
						name: element.label
					};
					if (draft.type !== 'slider') return draft;
					return {
						...draft,
						minimumValue: String(draft.minimumValue),
						maximumValue: String(draft.maximumValue),
						options: {
							defaultValue: String(draft.options?.defaultValue ?? draft.minimumValue),
							valueStep: String(draft.options?.valueStep ?? 1),
							tooltip: draft.options?.tooltip ?? ''
						}
					};
				})
			: [];
	const actionElements: ActionElementDraft[] =
		type === 'action'
			? [
					{ id: nextElementId++, name: 'Destinations', type: 'header', label: 'Destinations' },
					{
						id: nextElementId++,
						name: 'Crystal shop',
						type: 'button',
						label: 'Crystal shop',
						icon: 'textures/items/amethyst_shard.png',
						action: 'Back',
						targetPage: '',
						notes: ''
					},
					{
						id: nextElementId++,
						name: 'Back to spawn',
						type: 'button',
						label: 'Back to spawn',
						action: 'Back',
						targetPage: '',
						notes: ''
					}
				]
			: [];

	return {
		type,
		title:
			type === 'action' ? 'Server menu' : type === 'modal' ? modalForm.title : messageForm.title,
		body: type === 'action' ? 'Choose a destination.' : type === 'message' ? messageForm.body : '',
		button1: { text: messageForm.btn1, action: 'Back', targetPage: '', notes: '' },
		button2: { text: messageForm.btn2, action: 'Back', targetPage: '', notes: '' },
		actionElements,
		modalElements,
		submitLabel: 'Submit',
		submit: { text: 'Submit', action: 'No action', targetPage: '', notes: '' },
		selectedIndex: type === 'action' ? 1 : 0,
		nextElementId
	};
}
