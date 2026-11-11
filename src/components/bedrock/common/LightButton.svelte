<script lang="ts">
	import NineSlice from './NineSlice.svelte';
	import type { Snippet } from 'svelte';

	type Props = {
		class?: string;
		icon?: string;
		children?: Snippet;
		border?: boolean;
		height?: string;
		onclick?: () => void;
		onkeydown?: (event: KeyboardEvent) => void;
		ariaLabel?: string;
		ariaExpanded?: boolean;
		ariaControls?: string;
		ariaHaspopup?: 'listbox';
		onmouseenter?: () => void;
		onmouseleave?: () => void;
	};
	let {
		class: className = '',
		icon,
		children,
		border,
		height = '64px',
		onmouseenter,
		onmouseleave,
		onclick,
		onkeydown,
		ariaLabel,
		ariaExpanded,
		ariaControls,
		ariaHaspopup
	}: Props = $props();
	const defaultImg = 'textures/ui/button_borderless_light.png';
	const hoverImg = 'textures/ui/button_borderless_lighthover.png';
	const pressedImg = 'textures/ui/button_borderless_lightpressed.png';
	let srcImg = $state(defaultImg);
</script>

<div class="flex">
	{#if icon}
		<div
			style:background-image={`url("${icon}")`}
			class="mr-1 h-16 w-16 items-center justify-center bg-contain bg-center bg-no-repeat"
		></div>
	{/if}
	<button
		type="button"
		{onclick}
		{onkeydown}
		aria-label={ariaLabel}
		aria-expanded={ariaExpanded}
		aria-controls={ariaControls}
		aria-haspopup={ariaHaspopup}
		class="flex-1 hover:cursor-pointer {className}"
		onmouseenter={() => (srcImg = hoverImg) && onmouseenter?.()}
		onmouseleave={() => (srcImg = defaultImg) && onmouseleave?.()}
		onmousedown={() => (srcImg = pressedImg)}
		onmouseup={() => (srcImg = hoverImg)}
	>
		<div
			class="flex-1 border-2 {border
				? 'border-black'
				: 'border-transparent'} light-button-content text-black hover:border-white"
		>
			<NineSlice src={srcImg} slice={1} scale={3} {height}>
				<div class="h-full hover:text-white">
					{@render children?.()}
				</div>
			</NineSlice>
		</div>
	</button>
</div>

<style>
	.light-button-content {
		color: rgb(76, 76, 76);
	}
</style>
