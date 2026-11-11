<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	let {
		title,
		message,
		confirmLabel,
		returnFocusTo,
		onclose,
		onconfirm
	}: {
		title: string;
		message: string;
		confirmLabel?: string;
		returnFocusTo: HTMLElement | null;
		onclose: () => void;
		onconfirm?: () => void;
	} = $props();
	let cancel = $state<HTMLButtonElement>()!;
</script>

<Dialog
	open
	onOpenChange={(details) => {
		if (!details.open) onclose();
	}}
	initialFocusEl={() => cancel}
	finalFocusEl={() => returnFocusTo}
>
	<Portal
		><Dialog.Backdrop class="confirm-project-backdrop" /><Dialog.Positioner
			class="confirm-project-positioner"
			><Dialog.Content class="confirm-project-dialog">
				<Dialog.Title class="confirm-project-heading">{title}</Dialog.Title>
				<Dialog.Description class="confirm-project-body">{message}</Dialog.Description>
				<div class="confirm-project-actions">
					<button type="button" class="btn hover:preset-tonal" bind:this={cancel} onclick={onclose}
						>{onconfirm ? 'Cancel' : 'Close'}</button
					>{#if onconfirm}<button
							type="button"
							class="btn bg-error-900 text-error-contrast-900"
							onclick={onconfirm}>{confirmLabel}</button
						>{/if}
				</div>
			</Dialog.Content></Dialog.Positioner
		></Portal
	>
</Dialog>

<style>
	:global(.confirm-project-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.confirm-project-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.confirm-project-dialog) {
		width: 360px;
		max-width: 100%;
		max-height: calc(100dvh - 32px);
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 12px 36px #0006;
		font:
			12px system-ui,
			sans-serif;
	}
	:global(.confirm-project-heading) {
		padding: 18px 20px;
		border-bottom: 1px solid var(--color-surface-700);
		font-size: 14px;
		font-weight: 600;
	}
	:global(.confirm-project-body) {
		padding: 20px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.confirm-project-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		padding: 14px 20px;
		border-top: 1px solid var(--color-surface-700);
	}
	.btn {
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
