<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import { Check, ChevronDown, ImageOff, Upload, X } from '@lucide/svelte';
	import EmptyState from './EmptyState.svelte';

	type TextureOption = {
		name: string;
		path: string;
		src: string;
	};
	type Props = {
		textures: readonly TextureOption[];
		selectedPath?: string;
		onselect: (path: string | undefined) => void;
		onImportTexture: (trigger: HTMLElement) => void;
	};

	let { textures, selectedPath, onselect, onImportTexture }: Props = $props();
	const id = $props.id();
	let choicesElement: HTMLDivElement;
	let selectedTexture = $derived(textures.find((texture) => texture.path === selectedPath));
	let open = $state(false);
	let fieldElement: HTMLDivElement;

	function openImportDialog() {
		const trigger = fieldElement.querySelector<HTMLButtonElement>('.icon-picker-trigger')!;
		open = false;
		onImportTexture(trigger);
	}
</script>

<div class="texture-field" bind:this={fieldElement}>
	<span id={`${id}-label`} class="field-label">Icon</span>
	<Popover
		{open}
		onOpenChange={(details) => {
			open = details.open;
		}}
		initialFocusEl={() =>
			choicesElement?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? null}
		positioning={{ placement: 'top-end', gutter: 10, strategy: 'fixed' }}
	>
		<Popover.Trigger class="icon-picker-trigger" aria-labelledby={`${id}-label ${id}-selection`}>
			{#if selectedTexture}
				<img src={selectedTexture.src} alt="" width="24" height="24" />
			{:else}
				<ImageOff size={20} />
			{/if}
			<span id={`${id}-selection`} class="trigger-name">{selectedTexture?.name ?? 'No icon'}</span>
			<ChevronDown size={15} class="opacity-60" />
		</Popover.Trigger>
		<Portal>
			<Popover.Positioner class="z-50">
				<Popover.Content>
					<div class="icon-picker-panel">
						<div class="picker-heading">
							<Popover.Title class="text-[13px] font-semibold">Choose icon</Popover.Title>
							<Popover.CloseTrigger class="close-button" aria-label="Close icon picker">
								<X size={16} />
							</Popover.CloseTrigger>
						</div>
						<div class="choices" role="group" aria-label="Icon choices" bind:this={choicesElement}>
							<button
								type="button"
								class="no-icon choice"
								class:selected={!selectedTexture}
								aria-pressed={!selectedTexture}
								onclick={() => onselect(undefined)}
							>
								<ImageOff size={17} />
								<span>No icon</span>
								{#if !selectedTexture}<Check size={15} />{/if}
							</button>
							{#if textures.length > 0}
								<div class="texture-grid">
									{#each textures as texture (texture.path)}
										<button
											type="button"
											class="texture-tile choice"
											class:selected={selectedPath === texture.path}
											aria-pressed={selectedPath === texture.path}
											title={texture.path}
											onclick={() => onselect(texture.path)}
										>
											<div class="tile-preview">
												<img src={texture.src} alt="" width="40" height="40" />
												{#if selectedPath === texture.path}
													<span class="selection-check"><Check size={14} /></span>
												{/if}
											</div>
											<span class="tile-name">{texture.name}</span>
										</button>
									{/each}
								</div>
							{:else}
								<EmptyState title="No textures yet" />
							{/if}
						</div>
						<div class="picker-footer">
							<button
								type="button"
								class="import-button hover:preset-tonal"
								onclick={openImportDialog}
							>
								<Upload size={16} />
								Import texture
							</button>
						</div>
					</div>
				</Popover.Content>
			</Popover.Positioner>
		</Portal>
	</Popover>
	{#if selectedTexture}
		<span class="texture-path" title={selectedTexture.path}>{selectedTexture.path}</span>
	{/if}
</div>

<style>
	.texture-field {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
	}
	.field-label {
		color: var(--color-surface-300);
	}
	.texture-field :global(.icon-picker-trigger) {
		display: flex;
		align-items: center;
		gap: 9px;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 9px 10px;
		background: var(--color-surface-950);
		text-align: left;
		font: inherit;
		cursor: pointer;
	}
	.trigger-name {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	img {
		flex-shrink: 0;
		image-rendering: pixelated;
		object-fit: contain;
	}
	.texture-path {
		overflow: hidden;
		color: var(--color-surface-400);
		font-size: 10px;
		line-height: 1.6;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.icon-picker-panel {
		width: 304px;
		max-width: calc(100vw - 32px);
		max-height: min(440px, var(--available-height, calc(100dvh - 16px)));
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
	.picker-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 14px;
	}
	.picker-heading :global(.close-button) {
		display: grid;
		width: 26px;
		height: 26px;
		place-items: center;
		border-radius: 4px;
		color: var(--color-surface-400);
		cursor: pointer;
	}
	.picker-heading :global(.close-button:hover) {
		background: var(--color-surface-800);
		color: var(--color-surface-50);
	}
	.choice {
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		background: var(--color-surface-950);
		cursor: pointer;
	}
	.choice:hover {
		border-color: var(--color-surface-500);
	}
	.choice.selected {
		border-color: var(--color-primary-400);
		background: var(--color-primary-950);
	}
	.no-icon {
		display: flex;
		width: 100%;
		min-height: 36px;
		align-items: center;
		gap: 9px;
		padding: 8px 10px;
		text-align: left;
	}
	.no-icon span {
		flex: 1;
	}
	.texture-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-top: 10px;
	}
	.texture-tile {
		min-width: 0;
		padding: 10px 6px;
	}
	.tile-preview {
		position: relative;
		display: grid;
		height: 54px;
		place-items: center;
	}
	.selection-check {
		position: absolute;
		top: 0;
		right: 0;
		color: var(--color-primary-400);
	}
	.tile-name {
		display: block;
		overflow: hidden;
		margin-top: 6px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.picker-footer {
		margin-top: 16px;
		border-top: 1px solid var(--color-surface-700);
		padding-top: 14px;
	}
	.import-button {
		display: flex;
		width: 100%;
		min-height: 34px;
		align-items: center;
		justify-content: center;
		gap: 8px;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 7px 10px;
		cursor: pointer;
	}
	.texture-field :global(.icon-picker-trigger:focus-visible),
	.picker-heading :global(.close-button:focus-visible),
	button:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
