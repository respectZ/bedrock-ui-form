<script module lang="ts">
	export type TextureRename = { name: string; path: string };
</script>

<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import { PenLine } from '@lucide/svelte';
	import { isSafeTexturePath } from '#lib/texture-path.ts';

	type Props = {
		name: string;
		path: string;
		textures: readonly { path: string }[];
		onrename: (value: TextureRename) => void;
	};

	let { name, path, textures, onrename }: Props = $props();
	let open = $state(false);
	let textureName = $state('');
	let texturePath = $state('');
	let nameInput: HTMLInputElement;
	const id = $props.id();
	let pathError = $derived(
		texturePath.trim() && !isSafeTexturePath(texturePath.trim())
			? 'Use a safe relative PNG path without traversal or backslashes.'
			: textures.some(
						(texture) =>
							texture.path !== path &&
							texture.path.toLowerCase() === texturePath.trim().toLowerCase()
				  )
				? 'A texture already uses this path.'
				: ''
	);
	let canRename = $derived(textureName.trim() && texturePath.trim() && !pathError);

	function handleOpenChange(details: { open: boolean }) {
		open = details.open;
		if (open) {
			textureName = name;
			texturePath = path;
		}
	}

	function renameTexture(event: SubmitEvent) {
		event.preventDefault();
		if (!open || !canRename) return;
		open = false;
		onrename({ name: textureName.trim(), path: texturePath.trim() });
	}
</script>

<div class="rename-texture-control">
	<Popover
		{open}
		onOpenChange={handleOpenChange}
		initialFocusEl={() => nameInput}
		positioning={{ placement: 'bottom-end', gutter: 10, strategy: 'fixed' }}
	>
		<Popover.Trigger
			class="rename-texture-trigger hover:preset-tonal"
			aria-label={`Edit ${name}`}
			title={`Edit ${name}`}
		>
			<PenLine size={14} />
		</Popover.Trigger>
		<Portal>
			<Popover.Positioner class="z-50">
				<Popover.Content>
					<form class="rename-texture-panel" onsubmit={renameTexture}>
						<Popover.Title class="text-[13px] font-semibold">Rename texture</Popover.Title>
						<label class="field">
							<span>Name</span>
							<input
								class="input"
								bind:this={nameInput}
								bind:value={textureName}
								autocomplete="off"
								required
							/>
						</label>
						<div class="field">
							<label for={`${id}-path`}>Texture path</label>
							<input
								id={`${id}-path`}
								class="input"
								bind:value={texturePath}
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
						<div class="actions">
							<Popover.CloseTrigger type="button" class="btn hover:preset-tonal" aria-label="Cancel"
								>Cancel</Popover.CloseTrigger
							>
							<button type="submit" class="btn preset-filled-brand" disabled={!canRename}
								>Rename</button
							>
						</div>
					</form>
				</Popover.Content>
			</Popover.Positioner>
		</Portal>
	</Popover>
</div>

<style>
	.rename-texture-control {
		flex-shrink: 0;
	}
	.rename-texture-control :global(.rename-texture-trigger) {
		display: grid;
		width: 25px;
		height: 30px;
		place-items: center;
		border-radius: 4px;
		padding: 0;
		color: var(--color-surface-400);
	}
	.rename-texture-panel {
		width: 304px;
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 16px);
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		padding: 16px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 8px 24px #0005;
		font-family: system-ui, sans-serif;
		font-size: 12px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 7px;
		margin-block: 16px;
	}
	.field > span,
	.field > label {
		color: var(--color-surface-300);
	}
	input {
		width: 100%;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
	}
	input[aria-invalid='true'] {
		border-color: var(--color-error-400);
	}
	.field-error {
		color: var(--color-error-400);
		font-size: 11px;
		line-height: 1.5;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		border-top: 1px solid var(--color-surface-700);
		padding-top: 14px;
	}
	.actions :global(button) {
		min-height: 32px;
		border-radius: 5px;
		padding: 6px 12px;
		font-size: 12px;
	}
	.rename-texture-control :global(button),
	.actions :global(button) {
		cursor: pointer;
	}
	.rename-texture-control :global(button:focus-visible),
	.actions :global(button:focus-visible),
	input:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
