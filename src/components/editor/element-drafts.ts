import type { ActionFormData, ButtonElement, FormElement, SliderElement } from '#lib/model.ts';

type ElementIdentity = { id: number; name: string };
type DecorativeElement = Exclude<ActionFormData['elements'][number], ButtonElement>;
type ButtonDraft = ButtonElement & {
	action: 'No action' | 'Back' | 'Open page';
	targetPage: string;
	notes: string;
};

export type SliderElementDraft = Omit<
	SliderElement,
	'minimumValue' | 'maximumValue' | 'options'
> & {
	minimumValue: string;
	maximumValue: string;
	options: {
		defaultValue: string;
		valueStep: string;
		tooltip: string;
	};
};

export type ActionElementDraft = ElementIdentity & (DecorativeElement | ButtonDraft);
export type ModalElementDraft = ElementIdentity &
	(Exclude<FormElement, ButtonElement | SliderElement> | SliderElementDraft);
export type ElementType = FormElement['type'];

export const elementLabels = {
	button: 'Button',
	input: 'Text Input',
	dropdown: 'Dropdown',
	toggle: 'Toggle',
	slider: 'Slider',
	label: 'Label',
	header: 'Header',
	divider: 'Divider'
} as const satisfies Record<ElementType, string>;

export function createActionElement(
	type: ActionElementDraft['type'],
	id: number,
	name: string
): ActionElementDraft {
	if (type === 'button') {
		return { id, name, type, label: name, action: 'No action', targetPage: '', notes: '' };
	}
	if (type === 'divider') return { id, name, type };
	return { id, name, type, label: name };
}

export function createModalElement(
	type: ModalElementDraft['type'],
	id: number,
	name: string
): ModalElementDraft {
	switch (type) {
		case 'input':
			return {
				id,
				name,
				type,
				label: name,
				placeholderText: '',
				options: { defaultValue: '', tooltip: '' }
			};
		case 'dropdown':
			return {
				id,
				name,
				type,
				label: name,
				items: ['Option 1', 'Option 2'],
				options: { defaultValueIndex: 0, tooltip: '' }
			};
		case 'toggle':
			return { id, name, type, label: name, options: { defaultValue: false, tooltip: '' } };
		case 'slider':
			return {
				id,
				name,
				type,
				label: name,
				minimumValue: '0',
				maximumValue: '100',
				options: { defaultValue: '0', valueStep: '1', tooltip: '' }
			};
		case 'divider':
			return { id, name, type };
		default:
			return { id, name, type, label: name };
	}
}
