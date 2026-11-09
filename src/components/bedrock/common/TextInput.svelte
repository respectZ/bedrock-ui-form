<script lang="ts">
	import type { InputElement } from '#lib/model.ts';
	import NineSlice from './NineSlice.svelte';
	import Text from './Text.svelte';
	import Tooltip from './Tooltip.svelte';

	const IMAGES = {
		OFF: 'textures/ui/edit_box_indent.png',
		HOVER: 'textures/ui/edit_box_indent.png'
	};

	type Props = Omit<InputElement, 'type'>;
	let { label, options }: Props = $props();
	let imgSrc = $derived(IMAGES.OFF);
</script>

<div class="flex">
	<Text text={label} class="mb-1 flex-1 truncate text-left"></Text>
	{#if options?.tooltip}
		<Tooltip label={options.tooltip} />
	{/if}
</div>
<NineSlice src={imgSrc} slice={2} height="64px" class="flex items-center px-1">
	<input type="text" placeholder="mystery" class="bedrock-input w-full" />
</NineSlice>

<style>
	.bedrock-input {
		background: transparent;
		border: none;
		outline: none;
	}
</style>
