import type { SliderElementDraft } from '../components/editor/element-drafts';

export type SliderValidationField = 'minimumValue' | 'maximumValue' | 'defaultValue' | 'valueStep';
export type SliderFieldErrors = Record<SliderValidationField, string>;

const decimalNumber = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

export function parseSliderNumber(value: string): number | undefined {
	const text = value.trim();
	if (!decimalNumber.test(text)) return undefined;
	const number = Number(text);
	return Number.isFinite(number) ? number : undefined;
}

export function validateSlider(element: SliderElementDraft): SliderFieldErrors {
	const minimum = parseSliderNumber(element.minimumValue);
	const maximum = parseSliderNumber(element.maximumValue);
	const defaultValue = parseSliderNumber(element.options.defaultValue);
	const step = parseSliderNumber(element.options.valueStep);

	return {
		minimumValue: minimum === undefined ? 'Enter a finite number.' : '',
		maximumValue:
			maximum === undefined
				? 'Enter a finite number.'
				: minimum !== undefined && maximum <= minimum
					? 'Must be greater than minimum.'
					: '',
		defaultValue:
			defaultValue === undefined
				? 'Enter a finite number.'
				: minimum !== undefined &&
					  maximum !== undefined &&
					  minimum < maximum &&
					  (defaultValue < minimum || defaultValue > maximum)
					? 'Must be within the range.'
					: '',
		valueStep:
			step === undefined ? 'Enter a finite number.' : step <= 0 ? 'Must be greater than zero.' : ''
	};
}
