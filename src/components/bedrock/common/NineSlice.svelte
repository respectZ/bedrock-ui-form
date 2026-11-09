<script lang="ts">
	import type { Snippet } from 'svelte';

	type Insets = {
		top: number;
		right: number;
		bottom: number;
		left: number;
	};

	type Props = {
		src: string;
		slice: number | Insets;
		border?: number | Insets;
		width?: string;
		height?: string;
		scale?: number;
		repeat?: 'stretch' | 'repeat' | 'round';
		pixelated?: boolean;
		class?: string;
		children?: Snippet;
	};

	let {
		src,
		slice,
		border,
		width = '100%',
		height = 'auto',
		scale = 1,
		repeat = 'stretch',
		pixelated = true,
		class: className = '',
		children
	}: Props = $props();

	function normalize(value: number | Insets): Insets {
		return typeof value === 'number'
			? { top: value, right: value, bottom: value, left: value }
			: value;
	}

	let slices = $derived(normalize(slice));
	let borders = $derived(normalize(border ?? slice));

	let sliceValue = $derived(`${slices.top} ${slices.right} ${slices.bottom} ${slices.left} fill`);

	let borderValue = $derived(
		`${borders.top * scale}px ${borders.right * scale}px ${borders.bottom * scale}px ${borders.left * scale}px`
	);
</script>

<div
	class="nine-slice {className}"
	class:pixelated
	style:width
	style:height
	style:border-width={borderValue}
	style:border-image-source={`url("${src}")`}
	style:border-image-slice={sliceValue}
	style:border-image-repeat={repeat}
>
	{@render children?.()}
</div>

<style>
	.nine-slice {
		box-sizing: border-box;
		border-style: solid;
		border-color: transparent;
		min-width: 0;
		min-height: 0;
	}

	.pixelated {
		image-rendering: pixelated;
	}
</style>
