<script lang="ts">
	import PropertyField from './PropertyField.svelte';
	import type { SliderElementDraft } from './element-drafts';

	type SliderField = 'minimumValue' | 'maximumValue' | 'defaultValue' | 'valueStep' | 'tooltip';

	let {
		element,
		onvaluechange
	}: {
		element: SliderElementDraft;
		onvaluechange: (field: SliderField, value: string) => void;
	} = $props();

	const decimalNumber = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

	function parseNumber(value: string) {
		const text = value.trim();
		if (!decimalNumber.test(text)) return undefined;
		const number = Number(text);
		return Number.isFinite(number) ? number : undefined;
	}

	let errors = $derived.by(() => {
		const minimum = parseNumber(element.minimumValue);
		const maximum = parseNumber(element.maximumValue);
		const defaultValue = parseNumber(element.options.defaultValue);
		const step = parseNumber(element.options.valueStep);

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
				step === undefined
					? 'Enter a finite number.'
					: step <= 0
						? 'Must be greater than zero.'
						: ''
		};
	});
</script>

<div class="slider-properties">
	<div class="property-pair">
		<PropertyField
			label="Minimum"
			value={element.minimumValue}
			readonly={false}
			inputmode="decimal"
			error={errors.minimumValue}
			onvaluechange={(value) => onvaluechange('minimumValue', value)}
		/>
		<PropertyField
			label="Maximum"
			value={element.maximumValue}
			readonly={false}
			inputmode="decimal"
			error={errors.maximumValue}
			onvaluechange={(value) => onvaluechange('maximumValue', value)}
		/>
	</div>
	<div class="property-pair">
		<PropertyField
			label="Default value"
			value={element.options.defaultValue}
			readonly={false}
			inputmode="decimal"
			error={errors.defaultValue}
			onvaluechange={(value) => onvaluechange('defaultValue', value)}
		/>
		<PropertyField
			label="Step"
			value={element.options.valueStep}
			readonly={false}
			inputmode="decimal"
			error={errors.valueStep}
			onvaluechange={(value) => onvaluechange('valueStep', value)}
		/>
	</div>
	<PropertyField
		label="Tooltip"
		value={element.options.tooltip}
		readonly={false}
		multiline
		onvaluechange={(value) => onvaluechange('tooltip', value)}
	/>
</div>

<style>
	.slider-properties {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 14px;
	}
	.property-pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 12px;
	}
</style>
