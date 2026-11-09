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

	type Props = Omit<SliderElement, 'type'>;
	let { label, options }: Props = $props();
	let srcImg = $derived(IMAGES.OFF);
	let bgImg = $derived(BG_IMAGES.OFF);
	let value = $derived(options?.defaultValue ?? 0);
</script>

<div class="flex">
	<Text text={`${label}: ${value}`} class="mb-1 flex-1 truncate text-left"></Text>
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
	<button
		type="button"
		onmouseenter={() => (srcImg = IMAGES.HOVER)}
		onmouseleave={() => (srcImg = IMAGES.OFF)}
	>
		<NineSlice src={srcImg} slice={2} scale={3} height="40px" width="25px" />
	</button>
</div>
