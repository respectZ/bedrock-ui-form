<script lang="ts">
	import type { Snippet } from 'svelte';
	import NineSlice from '../common/NineSlice.svelte';
	import LightButton from '../common/LightButton.svelte';
	import Text from '../common/Text.svelte';

	type Props = {
		title?: string;
		body?: string;
		children?: Snippet;
		button1?: string;
		button2?: string;
		onbutton1?: () => void;
		onbutton2?: () => void;
	};
	let {
		title = '',
		body = '',
		children,
		button1 = 'Yes',
		button2 = 'No',
		onbutton1,
		onbutton2
	}: Props = $props();
</script>

<div class="relative w-137.5">
	<div class="form-title top-6 left-5 w-120 truncate">
		<span>{title}</span>
	</div>
	<div class="form-buttons truncat bottom-4 flex w-full flex-col gap-y-2">
		<LightButton height="88px" border onclick={onbutton1}>
			<div class="flex h-full items-center justify-center text-center">
				<Text text={button1} class="line-clamp-2" />
			</div>
		</LightButton>
		<LightButton height="88px" border onclick={onbutton2}>
			<div class="flex h-full items-center justify-center text-center">
				<Text text={button2} class="line-clamp-2" />
			</div>
		</LightButton>
	</div>
	<NineSlice
		src="/textures/ui/dialog_background_hollow_1.png"
		slice={{ top: 23, right: 8, bottom: 76, left: 8 }}
		scale={3}
		width="550px"
	>
		<div class="form-body h-48 overflow-y-auto">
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
	.form-buttons {
		position: absolute;
		font-family: 'Mojangles', sans-serif;
		font-size: 24px;
		color: rgb(76, 76, 76);
		padding: 0 20px;
	}
	.form-body {
		font-family: 'Noto Sans', sans-serif;
		font-size: 24px;
		padding: 10px 14px 10px 10px;
		line-height: 1.2;
		overflow-wrap: break-word;
	}
</style>
