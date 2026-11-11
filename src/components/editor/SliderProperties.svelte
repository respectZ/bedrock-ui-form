<script lang="ts">
	import PropertyField from './PropertyField.svelte';
	import type { SliderElementDraft } from './element-drafts';
	import { validateSlider } from '../../lib/slider-validation';

	type SliderField = 'minimumValue' | 'maximumValue' | 'defaultValue' | 'valueStep' | 'tooltip';

	let {
		element,
		onvaluechange
	}: {
		element: SliderElementDraft;
		onvaluechange: (field: SliderField, value: string) => void;
	} = $props();

	let errors = $derived(validateSlider(element));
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
