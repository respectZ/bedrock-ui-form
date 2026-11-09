<script lang="ts">
	import type { Snippet } from 'svelte';
	import NineSlice from '../common/NineSlice.svelte';

	type Props = {
		title?: string;
		body?: string;
		children?: Snippet;
	};
	let { title = '', body = '', children }: Props = $props();
</script>

<div class="relative w-137.5">
	<div class="form-title top-6 left-1/2 w-120 -translate-x-1/2 truncate">
		<span>{title}</span>
	</div>
	<NineSlice
		src="/textures/ui/dialog_background_hollow_3.png"
		slice={{ top: 23, right: 8, bottom: 8, left: 8 }}
		scale={3}
		width="550px"
	>
		<div class="form-body">
			{#if body}<span>{body}</span>{/if}
			<div class="flex flex-col gap-y-2 p-2">
				{@render children?.()}
			</div>
		</div>
	</NineSlice>
</div>

<style>
	.form-title {
		position: absolute;
		font-family: 'Mojangles', sans-serif;
		font-size: 24px;
		color: rgb(76, 76, 76);
	}
	.form-body {
		font-family: 'Mojangles', sans-serif;
		font-size: 24px;
		padding: 10px 14px 10px 10px;
		line-height: 1.2;
		overflow-wrap: break-word;
	}
</style>
