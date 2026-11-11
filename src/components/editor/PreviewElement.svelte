<script lang="ts">
	import type { Snippet } from 'svelte';
	let {
		mode,
		id,
		name,
		onselect,
		children
	}: {
		mode: 'edit' | 'preview';
		id: number;
		name: string;
		onselect: (id: number) => void;
		children: Snippet;
	} = $props();
</script>

{#if mode === 'edit'}
	<div
		role="button"
		tabindex="0"
		aria-label={`Select ${name}`}
		onclick={() => onselect(id)}
		onkeydown={(event) => {
			if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
				event.preventDefault();
				onselect(id);
			}
		}}
	>
		{@render children()}
	</div>
{:else}
	<div>{@render children()}</div>
{/if}

<style>
	div[role='button']:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
