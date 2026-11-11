<script lang="ts">
	import type { SliderElement } from '#lib/model.ts';
	import NineSlice from './NineSlice.svelte';
	import Text from './Text.svelte';
	import Tooltip from './Tooltip.svelte';

	const IMAGES = {
		OFF: 'textures/ui/slider_button_default.png',
		HOVER: 'textures/ui/slider_button_hover.png'
	};
	const BG_IMAGES = {
		OFF: 'textures/ui/slider_background.png',
		HOVER: 'textures/ui/slider_background_hover.png'
	};

	type Props = Omit<SliderElement, 'type'> & {
		value?: number;
		onchange?: (value: number) => void;
	};
	let { label, minimumValue, maximumValue, options, value, onchange }: Props = $props();
	let local = $state<{ initial: number; value: number }>();
	const initial = $derived(options?.defaultValue ?? minimumValue);
	const current = $derived(value ?? (local?.initial === initial ? local.value : initial));
	let hovered = $state(false);
	const srcImg = $derived(hovered ? IMAGES.HOVER : IMAGES.OFF);
	const bgImg = $derived(hovered ? BG_IMAGES.HOVER : BG_IMAGES.OFF);
	const position = $derived(
		maximumValue > minimumValue
			? Math.max(0, Math.min(1, (current - minimumValue) / (maximumValue - minimumValue)))
			: 0
	);
</script>

<div class="flex">
	<Text text={`${label}: ${current}`} class="mb-1 flex-1 truncate text-left"></Text>
	{#if options?.tooltip}
		<Tooltip label={options.tooltip} />
	{/if}
</div>
<div class="relative -mt-2 flex">
	<NineSlice
		src={bgImg}
		slice={1}
		scale={3}
		height="16px"
		class="absolute top-1/2 -z-10 -translate-y-1/2"
	/>
	<div aria-hidden="true" class="relative" style:left={`calc((100% - 25px) * ${position})`}>
		<NineSlice src={srcImg} slice={2} scale={3} height="40px" width="25px" />
	</div>
	<input
		type="range"
		aria-label={label || 'Slider'}
		min={minimumValue}
		max={maximumValue}
		step={options?.valueStep ?? 1}
		value={current}
		class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
		onmouseenter={() => (hovered = true)}
		onmouseleave={() => (hovered = false)}
		onfocus={() => (hovered = true)}
		onblur={() => (hovered = false)}
		oninput={(event) => {
			const next = event.currentTarget.valueAsNumber;
			local = { initial, value: next };
			onchange?.(next);
		}}
	/>
</div>
