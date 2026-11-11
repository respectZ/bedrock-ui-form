<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	import { untrack } from 'svelte';
	let {
		suggestedName,
		canWriteFile,
		busy,
		error,
		returnFocusTo,
		onclose,
		onsave
	}: {
		suggestedName: string;
		canWriteFile: boolean;
		busy: boolean;
		error: string;
		returnFocusTo: HTMLElement | null;
		onclose: () => void;
		onsave: (method: 'file' | 'download', filename: string) => void;
	} = $props();
	let filename = $state(untrack(() => suggestedName));
	let nameInput = $state<HTMLInputElement>()!;
	let invalid = $derived(
		!filename.trim() ||
			/[\\/:*?"<>|]/.test(filename) ||
			filename.length > 160 ||
			filename === '.' ||
			filename === '..'
	);
	function save(method: 'file' | 'download') {
		if (invalid || busy) return;
		const name = filename.trim();
		onsave(method, /\.bui-project$/i.test(name) ? name : `${name}.bui-project`);
	}
</script>

<Dialog
	open
	onOpenChange={(details) => {
		if (!details.open && !busy) onclose();
	}}
	initialFocusEl={() => nameInput}
	finalFocusEl={() => returnFocusTo}
>
	<Portal
		><Dialog.Backdrop class="save-project-backdrop" /><Dialog.Positioner
			class="save-project-positioner"
			><Dialog.Content class="save-project-dialog">
				<Dialog.Title class="save-project-heading">Save project</Dialog.Title>
				<Dialog.Description class="sr-only"
					>Save an editable project including Notes and image assets. Use Export for the Minecraft
					add-on.</Dialog.Description
				>
				<form
					onsubmit={(event) => {
						event.preventDefault();
						save(canWriteFile ? 'file' : 'download');
					}}
				>
					<div class="save-project-body">
						<label
							>File name<input
								class="input"
								aria-label="Project file name"
								bind:this={nameInput}
								bind:value={filename}
								disabled={busy}
								aria-invalid={invalid}
								autocomplete="off"
							/></label
						>
						<p>
							The .bui-project file keeps editable forms, Notes and PNGs. It is separate from
							.mcaddon export.
						</p>
						{#if invalid}<p role="alert" class="failure">
								Enter a file name without folder paths or reserved punctuation.
							</p>{/if}
						{#if busy}<p role="status">Preparing project file…</p>{/if}
						{#if error}<p role="alert" class="failure">{error}</p>{/if}
					</div>
					<div class="save-project-actions">
						<button type="button" class="btn hover:preset-tonal" disabled={busy} onclick={onclose}
							>Cancel</button
						><button
							type="button"
							class="btn hover:preset-tonal"
							disabled={busy || invalid}
							onclick={() => save('download')}>Download copy</button
						>{#if canWriteFile}<button
								type="submit"
								class="btn preset-filled-brand"
								disabled={busy || invalid}>Save to file</button
							>{/if}
					</div>
				</form>
			</Dialog.Content></Dialog.Positioner
		></Portal
	>
</Dialog>

<style>
	:global(.save-project-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.save-project-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.save-project-dialog) {
		width: 420px;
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
	:global(.save-project-heading) {
		padding: 18px 20px;
		border-bottom: 1px solid var(--color-surface-700);
		font-size: 14px;
		font-weight: 600;
	}
	.save-project-body {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px;
		line-height: 1.6;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.input {
		width: 100%;
		border: 1px solid var(--color-surface-600);
		border-radius: 4px;
		padding: 7px 9px;
		background: var(--color-surface-950);
		font: inherit;
	}
	p {
		color: var(--color-surface-300);
	}
	.failure {
		color: var(--color-error-300);
	}
	.save-project-actions {
		display: flex;
		flex-wrap: wrap;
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
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
