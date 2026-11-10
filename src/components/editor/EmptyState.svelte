<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		icon?: Snippet;
	};

	let { title, icon }: Props = $props();
</script>

<div class="empty-state">
	{#if icon}
		<div class="empty-icon">{@render icon()}</div>
	{/if}
	<p>{title}</p>
</div>

<style>
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 24px 12px;
		color: var(--color-surface-300);
		font-size: 13px;
		text-align: center;
	}
	.empty-icon {
		color: var(--color-surface-500);
	}
	p {
		margin: 0;
	}
</style>
