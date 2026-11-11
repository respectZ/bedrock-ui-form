<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';

	let {
		open = $bindable(),
		textureName,
		assignmentCount,
		returnFocusTo,
		onconfirm
	}: {
		open: boolean;
		textureName: string;
		assignmentCount: number;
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
		<Dialog.Backdrop class="texture-remove-backdrop" />
		<Dialog.Positioner class="texture-remove-positioner">
			<Dialog.Content class="texture-remove-dialog">
				<Dialog.Title class="remove-heading">Remove texture</Dialog.Title>
				<Dialog.Description class="remove-description">
					<span>Remove <strong>{textureName}</strong>?</span>
					<span class="assignment-impact">
						{#if assignmentCount === 0}
							No buttons use this texture.
						{:else}
							{assignmentCount}
							{assignmentCount === 1 ? 'button uses' : 'buttons use'} this texture.
							{assignmentCount === 1 ? 'Its icon will' : 'Their icons will'} become No icon.
						{/if}
					</span>
				</Dialog.Description>
				<div class="remove-actions">
					<button
						type="button"
						class="btn hover:preset-tonal"
						bind:this={cancelButton}
						onclick={() => (open = false)}>Cancel</button
					>
					<button type="button" class="btn bg-error-900 text-error-contrast-900" onclick={onconfirm}
						>Remove texture</button
					>
				</div>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>

<style>
	:global(.texture-remove-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.texture-remove-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.texture-remove-dialog) {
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
	:global(.remove-heading) {
		border-bottom: 1px solid var(--color-surface-700);
		padding: 18px 20px;
		font-size: 14px;
		font-weight: 600;
	}
	:global(.remove-description) {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.assignment-impact {
		color: var(--color-surface-300);
	}
	.remove-actions {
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
