<script lang="ts">
	import type { DropdownElement } from '#lib/model.ts';
	import LightButton from './LightButton.svelte';
	import Text from './Text.svelte';
	import Tooltip from './Tooltip.svelte';

	const IMAGES = {
		OFF: 'textures/ui/dropdown_chevron.png',
		HOVER: 'textures/ui/chevron_white_down.png'
	};

	type Props = Omit<DropdownElement, 'type'>;
	let { label, items, options }: Props = $props();
	let chevronImg = $derived(IMAGES.OFF);
</script>

<div class="flex">
	<Text text={label} class="mb-1 flex-1 truncate text-left"></Text>
	{#if options?.tooltip}
		<Tooltip label={options.tooltip} />
	{/if}
</div>
<LightButton
	onmouseenter={() => (chevronImg = IMAGES.HOVER)}
	onmouseleave={() => (chevronImg = IMAGES.OFF)}
>
	<div class="mx-5 flex h-full items-center truncate">
		<Text text={items[0]} class="flex-1 text-left"></Text>
		<div
			style:background-image={`url("${chevronImg}")`}
			class="h-4 w-4 bg-contain bg-center bg-no-repeat"
		></div>
	</div>
</LightButton>
