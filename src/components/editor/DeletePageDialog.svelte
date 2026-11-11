<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';

	let {
		open = $bindable(),
		pageName,
		linkCount,
		returnFocusTo,
		onconfirm
	}: {
		open: boolean;
		pageName: string;
		linkCount: number;
		returnFocusTo: HTMLElement | null;
		onconfirm: () => void;
	} = $props();
	let cancelButton: HTMLButtonElement;
</script>

<Dialog
	{open}
	onOpenChange={(details) => (open = details.open)}
	initialFocusEl={() => cancelButton}
	finalFocusEl={() => returnFocusTo}
>
	<Portal>
		<Dialog.Backdrop class="page-delete-backdrop" />
		<Dialog.Positioner class="page-delete-positioner">
			<Dialog.Content class="page-delete-dialog">
				<Dialog.Title class="delete-heading">Delete page</Dialog.Title>
				<Dialog.Description class="delete-description">
					<span>Delete <strong>{pageName}</strong>?</span>
					<span class="link-impact">
						{#if linkCount === 0}
							No buttons on other pages link here.
						{:else}
							{linkCount}
							{linkCount === 1 ? 'button on another page links' : 'buttons on other pages link'}
							here. {linkCount === 1 ? 'Its' : 'Their'} Open page
							{linkCount === 1 ? 'action will' : 'actions will'} become No action.
						{/if}
					</span>
				</Dialog.Description>
				<div class="delete-actions">
					<button
						type="button"
						class="btn hover:preset-tonal"
						bind:this={cancelButton}
						onclick={() => (open = false)}>Cancel</button
					>
					<button type="button" class="btn bg-error-900 text-error-contrast-900" onclick={onconfirm}
						>Delete page</button
					>
				</div>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>

<style>
	:global(.page-delete-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.page-delete-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.page-delete-dialog) {
		width: 360px;
		max-width: 100%;
		max-height: calc(100dvh - 32px);
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 12px 36px #0006;
		font-family: system-ui, sans-serif;
		font-size: 12px;
	}
	:global(.delete-heading) {
		border-bottom: 1px solid var(--color-surface-700);
		padding: 18px 20px;
		font-size: 14px;
		font-weight: 600;
	}
	:global(.delete-description) {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.link-impact {
		color: var(--color-surface-300);
	}
	.delete-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		border-top: 1px solid var(--color-surface-700);
		padding: 14px 20px;
	}
	button {
		min-height: 32px;
		border-radius: 5px;
		padding: 6px 12px;
		font-size: 12px;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
