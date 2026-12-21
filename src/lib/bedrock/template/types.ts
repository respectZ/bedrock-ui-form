// TODO: Merge this with pagedraft.

export type BedrockActionPage = {
	type: 'action';
	title: string;
	body: string;
	actionElements: Array<
		BedrockElementHeader | BedrockElementLabel | BedrockElementDivider | BedrockElementButton
	>;
};
export type BedrockModalPage = {
	type: 'modal';
	title: string;
	modalElements: Array<
		| BedrockElementHeader
		| BedrockElementLabel
		| BedrockElementDivider
		| BedrockElementInput
		| BedrockElementDropdown
		| BedrockElementToggle
		| BedrockElementSlider
	>;
	submit: BedrockSubmit;
};
export type BedrockMessagePage = {
	type: 'message';
	title: string;
	body: string;
	button1: {
		text: string;
		action: BedrockAction;
		targetPage: string;
		notes: string;
	};
	button2: {
		text: string;
		action: BedrockAction;
		targetPage: string;
		notes: string;
	};
	submit: BedrockSubmit;
};
export type BedrockPage = BedrockActionPage | BedrockModalPage | BedrockMessagePage;
export type BedrockAction = 'Back' | 'No action' | 'Open page';

/** Stable editor element ID; keys the stored submission values. */
type BedrockElementId = { id: number };

export type BedrockElementInput = BedrockElementId & {
	type: 'input';
	label: string;
	placeholderText: string;
	options?: {
		defaultValue?: string;
		tooltip?: string;
	};
};
export type BedrockElementButton = {
	type: 'button';
	label: string;
	action: BedrockAction;
	targetPage: string;
	notes: string;
	icon?: string;
};
export type BedrockElementDropdown = BedrockElementId & {
	type: 'dropdown';
	label: string;
	/** Nonblank editor options only; `defaultValueIndex` and responses index into this list. */
	items: string[];
	/** Original editor index of each entry in `items`, reported in submissions. */
	optionIndexes: number[];
	options?: {
		defaultValueIndex?: number;
		tooltip?: string;
	};
};
export type BedrockElementToggle = BedrockElementId & {
	type: 'toggle';
	label: string;
	options?: {
		defaultValue?: boolean;
		tooltip?: string;
	};
};
export type BedrockElementSlider = BedrockElementId & {
	type: 'slider';
	label: string;
	minimumValue: number;
	maximumValue: number;
	options?: {
		defaultValue?: number;
		valueStep?: number;
		tooltip?: string;
	};
};
export type BedrockElementHeader = {
	type: 'header';
	label: string;
};
export type BedrockElementLabel = {
	type: 'label';
	label: string;
};
export type BedrockElementDivider = {
	type: 'divider';
};
export type BedrockSubmit = {
	text: string;
	action: BedrockAction;
	targetPage: string;
	notes: string;
};
