<script lang="ts">
	import { AppBar, Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import Bedrock from '../components/bedrock';
	import {
		Layers,
		Images,
		Plus,
		Form,
		Settings2,
		Info,
		X,
		PenLine,
		ChevronDown,
		GripVertical,
		Heading,
		MousePointer2,
		Eye
	} from '@lucide/svelte';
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
					<button type="button" class="page-row preset-filled-brand" aria-current="page">
						<Form size={19} />
						<span>ActionForm 1</span>
					</button>
					<button type="button" class="page-row hover:preset-tonal">
						<Settings2 size={19} />
						<span>ModalForm 2</span>
					</button>
					<button type="button" class="page-row hover:preset-tonal">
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

		<section
			class="preview flex min-h-0 flex-1 flex-col overflow-hidden rounded-md"
			aria-labelledby="preview-heading"
		>
			<div class="preview-toolbar">
				<Eye size={17} />
				<h2 id="preview-heading">Preview</h2>
				<span class="preview-page">ActionForm 1</span>
				<span class="preview-scale">100%</span>
			</div>
			<div class="preview-canvas grid-bg">
				<div class="preview-form">
					<Bedrock.LongForm title="Server menu" body="Choose a destination.">
						<Bedrock.Header label="Destinations" />
						<Bedrock.LightButton icon="textures/amethyst_shard.png">
							<div class="flex h-full items-center justify-center text-center">
								<Bedrock.Text text="Crystal shop" class="line-clamp-2" />
							</div>
						</Bedrock.LightButton>
						<Bedrock.LightButton>
							<div class="flex h-full items-center justify-center text-center">
								<Bedrock.Text text="Back to spawn" class="line-clamp-2" />
							</div>
						</Bedrock.LightButton>
					</Bedrock.LongForm>
				</div>
			</div>
		</section>

		<aside class="inspector card preset-filled-surface-100-900" aria-label="Form inspector">
			<section class="inspector-section" aria-labelledby="form-heading">
				<div class="section-heading">
					<Settings2 size={18} />
					<h2 id="form-heading">Form Properties</h2>
				</div>
				<div class="form-type"><span>Type</span><code>ActionForm</code></div>
				<label class="property-field">
					<span>Title</span>
					<input class="input" value="Server menu" readonly />
				</label>
				<label class="property-field">
					<span>Body</span>
					<textarea class="textarea" rows="2" readonly>Choose a destination.</textarea>
				</label>
			</section>

			<section class="inspector-section" aria-labelledby="elements-heading">
				<div class="section-heading">
					<Layers size={18} />
					<h2 id="elements-heading">Elements</h2>
					<span class="count">3</span>
					<button
						type="button"
						class="icon-button btn preset-filled-brand"
						aria-label="Add element"
						title="Add element"><Plus size={17} /></button
					>
				</div>
				<div class="element-list">
					<button type="button" class="element-row hover:preset-tonal" aria-pressed="false">
						<GripVertical size={14} class="muted" />
						<Heading size={16} />
						<span class="element-name">Destinations</span>
						<span class="element-type">header</span>
					</button>
					<button type="button" class="element-row preset-filled-brand" aria-pressed="true">
						<GripVertical size={14} class="opacity-60" />
						<MousePointer2 size={16} />
						<span class="element-name">Crystal shop</span>
						<span class="element-type">button</span>
					</button>
					<button type="button" class="element-row hover:preset-tonal" aria-pressed="false">
						<GripVertical size={14} class="muted" />
						<MousePointer2 size={16} />
						<span class="element-name">Back to spawn</span>
						<span class="element-type">button</span>
					</button>
				</div>
			</section>

			<section class="inspector-section" aria-labelledby="element-heading">
				<div class="section-heading">
					<MousePointer2 size={18} />
					<h2 id="element-heading">Button Properties</h2>
				</div>
				<label class="property-field">
					<span>Text</span>
					<input class="input" value="Crystal shop" readonly />
				</label>
				<div class="property-field">
					<span id="icon-label">Icon</span>
					<button
						type="button"
						class="texture-picker"
						aria-labelledby="icon-label selected-texture"
					>
						<img src="/textures/amethyst_shard.png" alt="" width="24" height="24" />
						<span id="selected-texture">Amethyst Shard</span>
						<ChevronDown size={15} class="muted" />
					</button>
					<span class="texture-path truncate" title="textures/items/amethyst_shard.png"
						>textures/items/amethyst_shard.png</span
					>
				</div>
				<div class="property-field">
					<span id="on-click-label">On click</span>
					<button type="button" class="texture-picker" aria-labelledby="on-click-label">
						<span id="selected-on-click">Back</span>
						<ChevronDown size={15} class="muted" />
					</button>
				</div>
			</section>
		</aside>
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
	.library,
	.inspector {
		width: 320px;
	}
	.resource-panel {
		display: flex;
		min-height: 0;
		flex: 1;
		flex-direction: column;
		overflow: hidden;
	}
	.panel-heading,
	.section-heading,
	.preview-toolbar {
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
	.texture-row img,
	.texture-picker img {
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
	.preview {
		min-width: 600px;
		border: 1px solid var(--color-surface-700);
	}
	.preview-toolbar {
		min-height: 45px;
		flex-shrink: 0;
		padding: 0 16px;
		border-bottom: 1px solid var(--color-surface-700);
		background: var(--color-surface-900);
	}
	.preview-page {
		margin-left: 8px;
		border-left: 1px solid var(--color-surface-700);
		padding-left: 16px;
		color: var(--color-surface-400);
		font-size: 12px;
	}
	.preview-scale {
		margin-left: auto;
		color: var(--color-surface-400);
		font-size: 11px;
		font-variant-numeric: tabular-nums;
	}
	.preview-canvas {
		display: flex;
		min-height: 0;
		flex: 1;
		overflow: auto;
		padding: 24px;
	}
	.preview-form {
		flex-shrink: 0;
		margin: auto;
	}
	.grid-bg {
		background-image:
			linear-gradient(to right, #73737320 1px, transparent 1px),
			linear-gradient(to bottom, #73737320 1px, transparent 1px);
		background-size: 20px 20px;
	}
	.inspector {
		min-height: 0;
		flex-shrink: 0;
		overflow-y: auto;
	}
	.inspector-section {
		padding: 16px;
	}
	.inspector-section + .inspector-section {
		border-top: 1px solid var(--color-surface-700);
	}
	.section-heading {
		min-height: 30px;
		margin-bottom: 16px;
	}
	.form-type {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16px;
		font-size: 12px;
	}
	.form-type > span,
	.property-field > span:first-child {
		color: var(--color-surface-300);
	}
	.form-type code {
		border: 1px solid var(--color-surface-700);
		border-radius: 4px;
		padding: 2px 7px;
		font-size: 11px;
	}
	.property-field {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
	}
	.property-field + .property-field {
		margin-top: 14px;
	}
	.property-field input,
	.property-field textarea {
		width: 100%;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
	}
	.property-field textarea {
		resize: none;
	}
	.element-list {
		display: flex;
		flex-direction: column;
		gap: 5px;
	}
	.element-row {
		display: flex;
		min-width: 0;
		min-height: 39px;
		align-items: center;
		gap: 7px;
		border-radius: 5px;
		padding: 8px;
		text-align: left;
	}
	.element-name {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		font-size: 12px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.element-type {
		border: 1px solid currentColor;
		border-radius: 4px;
		padding: 1px 4px;
		font-size: 9px;
		opacity: 0.75;
	}
	.texture-picker {
		display: flex;
		align-items: center;
		gap: 9px;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 9px 10px;
		background: var(--color-surface-950);
		text-align: left;
	}
	.texture-picker span {
		flex: 1;
	}
	.editor :global(.muted) {
		color: var(--color-surface-400);
	}
	.editor button {
		cursor: pointer;
	}
	.editor button:focus-visible,
	.property-field input:focus-visible,
	.property-field textarea:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	@media (max-width: 1399px) {
		.library,
		.inspector {
			width: 272px;
		}
		.inspector-section {
			padding: 14px;
		}
		.element-row {
			gap: 5px;
			padding-inline: 6px;
		}
	}
</style>
