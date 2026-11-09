<script lang="ts">
	import type { ToggleElement } from '#lib/model.ts';
	import Text from './Text.svelte';
	import Tooltip from './Tooltip.svelte';

	const IMAGES = {
		OFF: 'textures/ui/toggle_off.png',
		OFF_HOVER: 'textures/ui/toggle_off_hover.png',
		ON: 'textures/ui/toggle_on.png',
		ON_HOVER: 'textures/ui/toggle_on_hover.png'
	};

	type Props = Omit<ToggleElement, 'type'> & {
		value?: boolean;
	};
	let { label, options, value }: Props = $props();
	let srcImg = $derived(IMAGES.OFF);
</script>

<div class="flex">
	<button
		type="button"
		class="flex flex-1 gap-x-2 hover:cursor-pointer"
		onmouseenter={() => (srcImg = value ? IMAGES.ON_HOVER : IMAGES.OFF_HOVER)}
		onmouseleave={() => (srcImg = value ? IMAGES.ON : IMAGES.OFF)}
	>
		<div
			style:background-image={`url("${srcImg}")`}
			class="flex h-16 w-16 items-center justify-center truncate bg-contain bg-center bg-no-repeat"
		></div>
		<Text text={label} class="flex flex-1 items-center justify-start" />
	</button>
	{#if options?.tooltip}
		<Tooltip label={options.tooltip} />
	{/if}
</div>
