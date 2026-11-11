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
		onchange?: (value: boolean) => void;
	};
	let { label, options, value, onchange }: Props = $props();
	let local = $state<{ initial: boolean; value: boolean }>();
	const initial = $derived(options?.defaultValue ?? false);
	const current = $derived(value ?? (local?.initial === initial ? local.value : initial));
	let hovered = $state(false);
	const srcImg = $derived(
		current ? (hovered ? IMAGES.ON_HOVER : IMAGES.ON) : hovered ? IMAGES.OFF_HOVER : IMAGES.OFF
	);
</script>

<div class="flex">
	<button
		type="button"
		class="flex flex-1 gap-x-2 hover:cursor-pointer"
		role="switch"
		aria-label={label || 'Toggle'}
		aria-checked={current}
		onclick={() => {
			const next = !current;
			local = { initial, value: next };
			onchange?.(next);
		}}
		onmouseenter={() => (hovered = true)}
		onmouseleave={() => (hovered = false)}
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
