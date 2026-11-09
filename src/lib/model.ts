export type LabelElement = {
	type: 'label';
	label: string;
};
export type HeaderElement = {
	type: 'header';
	label: string;
};
export type ButtonElement = {
	type: 'button';
	label: string;
	icon?: string;
};
export type DividerElement = {
	type: 'divider';
};
export type ToggleElement = {
	type: 'toggle';
	label: string;
	options?: {
		defaultValue?: boolean;
		tooltip?: string;
	};
};
export type SliderElement = {
	type: 'slider';
	label: string;
	minimumValue: number;
	maximumValue: number;
	options?: {
		defaultValue?: number;
		tooltip?: string;
		valueStep?: number;
	};
};
export type DropdownElement = {
	type: 'dropdown';
	label: string;
	items: string[];
	options?: {
		defaultValueIndex?: number;
		tooltip?: string;
	};
};
export type InputElement = {
	type: 'input';
	label: string;
	placeholderText: string;
	options?: {
		defaultValue?: string;
		tooltip?: string;
	};
};
export type FormElement =
	| LabelElement
	| HeaderElement
	| ButtonElement
	| DividerElement
	| ToggleElement
	| SliderElement
	| DropdownElement
	| InputElement;

export type ActionFormData = {
	type: 'action';
	title?: string;
	body?: string;
	elements: Array<LabelElement | HeaderElement | ButtonElement | DividerElement>;
};

export type ModalFormData = {
	type: 'modal';
	title?: string;
	body?: string;
	elements: FormElement[];
};

export type MessageFormData = {
	type: 'message';
	title?: string;
	body?: string;
	btn1: string;
	btn2: string;
};

export type Form = ActionFormData | ModalFormData | MessageFormData;

export type TextureData = {
	name: string;
	data: string;
};
