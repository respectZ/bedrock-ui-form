<script lang="ts">
	import { AppBar, Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import FormPreview from '../components/editor/FormPreview.svelte';
	import FormInspector from '../components/editor/FormInspector.svelte';
	import type { Form as FormData } from '#lib/model.ts';
	import {
		Layers,
		Images,
		Plus,
		Form,
		Settings2,
		Info,
		X,
		PenLine,
		ChevronDown
	} from '@lucide/svelte';

	let activeForm = $state<FormData['type']>('message');
</script>

<svelte:head>
	<title>bedrock-ui-form</title>
	<meta name="description" content="Minecraft Bedrock form editor mockup." />
</svelte:head>

<div class="editor flex h-dvh w-full flex-col overflow-hidden">
	<AppBar class="editor-appbar">
		<AppBar.Toolbar class="editor-toolbar flex items-center justify-start gap-2">
			<AppBar.Headline class="mr-5 text-xl font-bold">bedrock-ui-form</AppBar.Headline>
			<Menu>
				<Menu.Trigger class="btn w-fit">File <ChevronDown size={14} /></Menu.Trigger>
				<Portal>
					<Menu.Positioner>
						<Menu.Content>
							<Menu.Item value="new">New</Menu.Item>
							<Menu.Item value="open">Open</Menu.Item>
							<Menu.Separator />
							<Menu.Item value="export">Export as .mcaddon</Menu.Item>
						</Menu.Content>
					</Menu.Positioner>
				</Portal>
			</Menu>
			<button type="button" class="btn">Project</button>
		</AppBar.Toolbar>
	</AppBar>

	<main class="workspace flex min-h-0 flex-1 gap-4 overflow-x-auto p-4" aria-label="Form editor">
		<aside class="library flex min-h-0 flex-none flex-col gap-4" aria-label="Project resources">
			<section
				class="resource-panel card preset-filled-surface-100-900"
				aria-labelledby="pages-heading"
			>
				<div class="panel-heading">
					<Layers size={19} />
					<h2 id="pages-heading">Pages</h2>
					<span class="count">3</span>
					<button
						type="button"
						class="icon-button btn preset-filled-brand"
						aria-label="Add page"
						title="Add page"
					>
						<Plus size={17} />
					</button>
				</div>
				<div class="resource-list">
					<button
						type="button"
						class={activeForm === 'action'
							? 'page-row preset-filled-brand'
							: 'page-row hover:preset-tonal'}
						aria-current={activeForm === 'action' ? 'page' : undefined}
						onclick={() => (activeForm = 'action')}
					>
						<Form size={19} />
						<span>ActionForm 1</span>
					</button>
					<button
						type="button"
						class={activeForm === 'modal'
							? 'page-row preset-filled-brand'
							: 'page-row hover:preset-tonal'}
						aria-current={activeForm === 'modal' ? 'page' : undefined}
						onclick={() => (activeForm = 'modal')}
					>
						<Settings2 size={19} />
						<span>ModalForm 2</span>
					</button>
					<button
						type="button"
						class={activeForm === 'message'
							? 'page-row preset-filled-brand'
							: 'page-row hover:preset-tonal'}
						aria-current={activeForm === 'message' ? 'page' : undefined}
						onclick={() => (activeForm = 'message')}
					>
						<Info size={19} />
						<span>MessageForm 3</span>
					</button>
				</div>
			</section>

			<section
				class="resource-panel card preset-filled-surface-100-900"
				aria-labelledby="textures-heading"
			>
				<div class="panel-heading">
					<Images size={19} />
					<h2 id="textures-heading">Textures</h2>
					<span class="count">2</span>
					<button
						type="button"
						class="icon-button btn preset-filled-brand"
						aria-label="Add texture"
						title="Add texture"
					>
						<Plus size={17} />
					</button>
				</div>
				<div class="resource-list">
					{#each [{ name: 'Amethyst Shard', path: 'textures/items/amethyst_shard.png' }, { name: 'Custom Shard', path: 'textures/custom/amethyst_shard.png' }] as texture, i (i)}
						<div class="texture-row">
							<div class="texture-thumbnail">
								<img src="/textures/amethyst_shard.png" alt="" width="28" height="28" />
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate">{texture.name}</div>
								<div class="texture-path truncate" title={texture.path}>{texture.path}</div>
							</div>
							<div class="flex shrink-0">
								<button
									type="button"
									class="small-icon hover:preset-tonal"
									aria-label={`Edit ${texture.name}`}
									title={`Edit ${texture.name}`}><PenLine size={14} /></button
								>
								<button
									type="button"
									class="small-icon hover:preset-tonal"
									aria-label={`Remove ${texture.name}`}
									title={`Remove ${texture.name}`}><X size={14} /></button
								>
							</div>
						</div>
					{/each}
				</div>
			</section>
		</aside>

		<FormPreview formType={activeForm} />
		<FormInspector formType={activeForm} />
	</main>
</div>

<style>
	.editor {
		font-size: 14px;
	}
	.editor :global(.editor-appbar) {
		flex-shrink: 0;
		padding: 8px 20px;
	}
	.editor :global(.editor-toolbar) {
		min-height: 44px;
		padding: 0;
	}
	.library {
		width: 320px;
	}
	.resource-panel {
		display: flex;
		min-height: 0;
		flex: 1;
		flex-direction: column;
		overflow: hidden;
	}
	.panel-heading {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.panel-heading {
		min-height: 61px;
		margin-inline: 16px;
		border-bottom: 1px solid var(--color-surface-700);
	}
	h2 {
		font-size: 13px;
		font-weight: 600;
	}
	.count {
		min-width: 19px;
		padding: 1px 5px;
		border-radius: 4px;
		background: var(--color-surface-800);
		color: var(--color-surface-300);
		text-align: center;
		font-size: 11px;
		font-variant-numeric: tabular-nums;
	}
	.icon-button {
		width: 30px;
		height: 30px;
		margin-left: auto;
		padding: 0;
		border-radius: 5px;
	}
	.resource-list {
		display: flex;
		min-height: 0;
		flex-direction: column;
		gap: 6px;
		overflow-y: auto;
		padding: 12px;
	}
	.page-row {
		display: flex;
		min-height: 40px;
		align-items: center;
		gap: 10px;
		border-radius: 5px;
		padding: 9px 10px;
		text-align: left;
	}
	.page-row span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.texture-row {
		display: flex;
		align-items: center;
		gap: 9px;
		padding: 8px 0;
		font-size: 12px;
	}
	.texture-thumbnail {
		display: grid;
		width: 38px;
		height: 38px;
		flex-shrink: 0;
		place-items: center;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		background: var(--color-surface-950);
	}
	.texture-row img {
		image-rendering: pixelated;
	}
	.texture-path {
		color: var(--color-surface-400);
		font-size: 10px;
		line-height: 1.6;
	}
	.small-icon {
		display: grid;
		width: 25px;
		height: 30px;
		place-items: center;
		border-radius: 4px;
		color: var(--color-surface-400);
	}
	.editor button {
		cursor: pointer;
	}
	.editor button:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	@media (max-width: 1399px) {
		.library {
			width: 272px;
		}
	}
</style>
