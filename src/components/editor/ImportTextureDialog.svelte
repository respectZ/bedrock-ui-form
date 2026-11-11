<script module lang="ts">
	export type TextureImport = { file: File; name: string; path: string };
</script>

<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	import { ImageOff, X } from '@lucide/svelte';
	import { isSafeTexturePath } from '#lib/texture-path.ts';

	type Props = {
		open: boolean;
		returnFocusTo: HTMLElement | null;
		textures: readonly { path: string }[];
		onimport: (texture: TextureImport) => void;
	};

	let { open = $bindable(), returnFocusTo, textures, onimport }: Props = $props();
	let selectedFile = $state<File>();
	let previewUrl = $state<string>();
	let textureName = $state('');
	let texturePath = $state('');
	let previewLoaded = $state(false);
	let previewFailed = $state(false);
	const id = $props.id();
	let fileError = $derived(
		selectedFile &&
			(selectedFile.type ? selectedFile.type !== 'image/png' : !/\.png$/i.test(selectedFile.name))
			? 'Choose a PNG image.'
			: previewFailed
				? 'This PNG could not be previewed. Choose another file.'
				: ''
	);
	let pathError = $derived(
		texturePath.trim() && !isSafeTexturePath(texturePath.trim())
			? 'Use a safe relative PNG path without traversal or backslashes.'
			: textures.some((texture) => texture.path.toLowerCase() === texturePath.trim().toLowerCase())
				? 'A texture already uses this path.'
				: ''
	);
	let canImport = $derived(
		selectedFile &&
			previewLoaded &&
			!fileError &&
			textureName.trim() &&
			texturePath.trim() &&
			!pathError
	);
	let fileInput: HTMLInputElement;
	let chooseButton: HTMLButtonElement;

	$effect(() => {
		previewLoaded = false;
		previewFailed = false;
		if (!selectedFile) {
			previewUrl = undefined;
			return;
		}

		const url = URL.createObjectURL(selectedFile);
		previewUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	function chooseFile(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		if (!file) return;

		selectedFile = file;
		textureName = file.name.replace(/\.png$/i, '');
		texturePath = `textures/items/${file.name}`;
	}

	function handleOpenChange(details: { open: boolean }) {
		open = details.open;
		if (!open) {
			selectedFile = undefined;
			textureName = '';
			texturePath = '';
			if (fileInput) fileInput.value = '';
		}
	}

	function confirmImport(event: SubmitEvent) {
		event.preventDefault();
		if (!selectedFile || !canImport) return;
		onimport({ file: selectedFile, name: textureName.trim(), path: texturePath.trim() });
		handleOpenChange({ open: false });
	}
</script>

<Dialog
	{open}
	onOpenChange={handleOpenChange}
	initialFocusEl={() => chooseButton}
	finalFocusEl={() => returnFocusTo}
>
	<Portal>
		<Dialog.Backdrop class="texture-import-backdrop" />
		<Dialog.Positioner class="texture-import-positioner">
			<Dialog.Content class="texture-import-dialog">
				<form onsubmit={confirmImport}>
					<div class="dialog-heading">
						<Dialog.Title class="text-sm font-semibold">Import texture</Dialog.Title>
						<Dialog.CloseTrigger
							type="button"
							class="dialog-close"
							aria-label="Close import texture dialog"
						>
							<X size={17} />
						</Dialog.CloseTrigger>
					</div>
					<Dialog.Description class="sr-only">
						Choose a PNG and edit its name and Minecraft texture path.
					</Dialog.Description>

					<div class="dialog-body">
						<div class="file-field">
							<span class="field-label">PNG file</span>
							<div class="file-row">
								<div class="thumbnail">
									{#if previewUrl && !fileError}
										{#key previewUrl}
											<img
												src={previewUrl}
												alt="Texture preview"
												width="64"
												height="64"
												onload={() => (previewLoaded = true)}
												onerror={() => (previewFailed = true)}
											/>
										{/key}
									{:else}
										<ImageOff size={26} />
									{/if}
								</div>
								<div class="file-details">
									<span class="file-name" title={selectedFile?.name}>
										{selectedFile?.name ?? 'No file selected'}
									</span>
									<button
										type="button"
										class="choose-button hover:preset-tonal"
										bind:this={chooseButton}
										aria-describedby={fileError ? `${id}-file-error` : undefined}
										onclick={() => fileInput.click()}>Choose PNG</button
									>
									<input
										type="file"
										accept="image/png,.png"
										aria-label="PNG file"
										bind:this={fileInput}
										aria-invalid={fileError ? true : undefined}
										aria-describedby={fileError ? `${id}-file-error` : undefined}
										onchange={chooseFile}
										hidden
									/>
								</div>
							</div>
							{#if fileError}
								<p id={`${id}-file-error`} class="field-error">{fileError}</p>
							{/if}
						</div>

						<label class="property-field">
							<span class="field-label">Name</span>
							<input
								class="input"
								bind:value={textureName}
								placeholder="Amethyst Shard"
								autocomplete="off"
								required
							/>
						</label>
						<div class="property-field">
							<label for={`${id}-path`} class="field-label">Texture path</label>
							<input
								class="input"
								id={`${id}-path`}
								bind:value={texturePath}
								placeholder="textures/items/amethyst_shard.png"
								autocomplete="off"
								spellcheck="false"
								required
								aria-invalid={pathError ? true : undefined}
								aria-describedby={pathError ? `${id}-path-error` : undefined}
							/>
							{#if pathError}
								<p id={`${id}-path-error`} class="field-error">{pathError}</p>
							{/if}
						</div>
					</div>

					<div class="dialog-actions">
						<Dialog.CloseTrigger type="button" class="btn hover:preset-tonal" aria-label="Cancel"
							>Cancel</Dialog.CloseTrigger
						>
						<button type="submit" class="btn preset-filled-brand" disabled={!canImport}
							>Import</button
						>
					</div>
				</form>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>

<style>
	:global(.texture-import-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.texture-import-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.texture-import-dialog) {
		width: 420px;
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
	.dialog-heading {
		display: flex;
		min-height: 58px;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		border-bottom: 1px solid var(--color-surface-700);
		padding: 12px 20px;
	}
	.dialog-heading :global(.dialog-close) {
		display: grid;
		width: 28px;
		height: 28px;
		place-items: center;
		border-radius: 4px;
		color: var(--color-surface-400);
		cursor: pointer;
	}
	.dialog-heading :global(.dialog-close:hover) {
		background: var(--color-surface-800);
		color: var(--color-surface-50);
	}
	.dialog-body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 20px;
	}
	.file-field,
	.property-field {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
	}
	.field-label {
		color: var(--color-surface-300);
	}
	.field-error {
		color: var(--color-error-400);
		font-size: 11px;
		line-height: 1.5;
	}
	.file-row {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.thumbnail {
		display: grid;
		width: 76px;
		height: 76px;
		flex-shrink: 0;
		place-items: center;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		background: var(--color-surface-950);
		color: var(--color-surface-500);
	}
	.thumbnail img {
		object-fit: contain;
		image-rendering: pixelated;
	}
	.file-details {
		display: flex;
		min-width: 0;
		flex: 1;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
	}
	.file-name {
		max-width: 100%;
		overflow: hidden;
		color: var(--color-surface-300);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.choose-button {
		min-height: 32px;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 6px 10px;
		cursor: pointer;
	}
	.property-field input {
		width: 100%;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
	}
	.property-field input[aria-invalid='true'] {
		border-color: var(--color-error-400);
	}
	.dialog-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		border-top: 1px solid var(--color-surface-700);
		padding: 14px 20px;
	}
	.dialog-actions :global(button) {
		min-height: 32px;
		border-radius: 5px;
		padding: 6px 12px;
		font-size: 12px;
		cursor: pointer;
	}
	.dialog-actions button:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.dialog-heading :global(button:focus-visible),
	.dialog-actions :global(button:focus-visible),
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
