<script lang="ts">
	import { AppBar, Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import FormPreview from '../components/editor/FormPreview.svelte';
	import FormInspector from '../components/editor/FormInspector.svelte';
	import AddPagePopover from '../components/editor/AddPagePopover.svelte';
	import RenamePagePopover from '../components/editor/RenamePagePopover.svelte';
	import EmptyState from '../components/editor/EmptyState.svelte';
	import ImportTextureDialog from '../components/editor/ImportTextureDialog.svelte';
	import DeletePageDialog from '../components/editor/DeletePageDialog.svelte';
	import type { Form as FormData } from '#lib/model.ts';
	import { createPageDraft, type PageDraft } from '../components/editor/page-drafts';
	import { textures } from '../components/editor/mockup';
	import {
		Layers,
		Images,
		Plus,
		Form,
		Settings2,
		Info,
		X,
		PenLine,
		Copy,
		Trash2,
		ChevronDown
	} from '@lucide/svelte';

	type EditorPage = { id: string; name: string; type: FormData['type']; draft: PageDraft };
	type ButtonTarget = Pick<PageDraft['button1'], 'action' | 'targetPage'>;

	const samplePages = $state<EditorPage[]>([
		{ id: 'action', name: 'ActionForm 1', type: 'action', draft: createPageDraft('action') },
		{ id: 'modal', name: 'ModalForm 2', type: 'modal', draft: createPageDraft('modal') },
		{ id: 'message', name: 'MessageForm 3', type: 'message', draft: createPageDraft('message') }
	]);
	const emptyPages: EditorPage[] = [];
	const pageIcons = { action: Form, modal: Settings2, message: Info };
	const emptyTextures: typeof textures = [];
	let scene = $derived(page.url.searchParams.get('mockup'));
	let localPages = $state<EditorPage[]>([]);
	let localPagesScene = $state<string | null>();
	let nextPageId = 1;
	let pageList: HTMLDivElement;
	let pages = $derived(
		localPagesScene === scene ? localPages : scene === 'empty' ? emptyPages : samplePages
	);
	let hasPages = $derived(pages.length > 0);
	let pageOptions = $derived(pages.map(({ id, name }) => ({ value: id, label: name })));
	let availableTextures = $derived(
		scene === 'empty' || scene === 'empty-textures' ? emptyTextures : textures
	);
	let selectedPageId = $state<string>();
	let selectedScene = $state<string | null>();
	let importDialogOpen = $state(false);
	let importReturnFocus = $state<HTMLElement | null>(null);
	let deleteDialogOpen = $state(false);
	let pageToDelete = $state<EditorPage | null>(null);
	let deleteReturnFocus = $state<HTMLElement | null>(null);
	let deleteLinkCount = $derived(
		deleteDialogOpen && pageToDelete ? countPageLinks(pageToDelete.id) : 0
	);
	let activePage = $derived.by(() => {
		const id =
			selectedScene === scene
				? selectedPageId
				: scene === 'empty' || scene === 'no-selection'
					? undefined
					: 'message';
		return pages.find((entry) => entry.id === id) ?? null;
	});
	let activeForm = $derived(activePage?.type ?? null);

	function selectPage(id: string | undefined) {
		selectedPageId = id;
		selectedScene = scene;
	}

	function prepareLocalPages() {
		if (localPagesScene !== scene) {
			localPages = [...pages];
			nextPageId = localPages.length + 1;
			localPagesScene = scene;
		}
	}

	async function insertPage(entry: Omit<EditorPage, 'id'>, index = pages.length) {
		prepareLocalPages();
		const createdPage = { ...entry, id: `page-${nextPageId++}` };
		localPages.splice(index, 0, createdPage);
		selectPage(createdPage.id);
		await tick();
		const selectedRow = pageList.querySelector<HTMLButtonElement>('[aria-current="page"]');
		selectedRow?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		return selectedRow;
	}

	function createPage(page: Pick<EditorPage, 'name' | 'type'>) {
		return insertPage({
			...page,
			draft: createPageDraft(page.type)
		});
	}

	async function duplicatePage(source: EditorPage) {
		const copy = $state.snapshot(source);
		const baseName = `${source.name} copy`;
		copy.name = baseName;
		let suffix = 2;
		while (pages.some((entry) => entry.name === copy.name)) {
			copy.name = `${baseName} ${suffix++}`;
		}
		const sourceIndex = pages.findIndex((entry) => entry.id === source.id);
		const selectedRow = await insertPage(copy, sourceIndex + 1);
		selectedRow?.focus({ preventScroll: true });
	}

	function linksToPage(button: ButtonTarget, id: string) {
		return button.action === 'Open page' && button.targetPage === id;
	}

	function countPageLinks(id: string) {
		let count = 0;
		for (const entry of pages) {
			if (entry.id === id) continue;
			if (entry.type === 'message') {
				if (linksToPage(entry.draft.button1, id)) count += 1;
				if (linksToPage(entry.draft.button2, id)) count += 1;
			} else if (entry.type === 'action') {
				for (const element of entry.draft.actionElements) {
					if (element.type === 'button' && linksToPage(element, id)) count += 1;
				}
			}
		}
		return count;
	}

	function clearPageTarget(button: ButtonTarget, id: string) {
		if (button.targetPage !== id) return;
		button.targetPage = '';
		if (button.action === 'Open page') button.action = 'No action';
	}

	function openPageDeletion(entry: EditorPage, trigger: HTMLElement) {
		pageToDelete = entry;
		deleteReturnFocus = trigger;
		deleteDialogOpen = true;
	}

	async function confirmPageDeletion() {
		if (!pageToDelete) return;
		const id = pageToDelete.id;
		const index = pages.findIndex((entry) => entry.id === id);
		if (index < 0) return;
		const wasSelected = activePage?.id === id;

		prepareLocalPages();
		localPages.splice(index, 1);
		for (const entry of localPages) {
			if (entry.type === 'message') {
				clearPageTarget(entry.draft.button1, id);
				clearPageTarget(entry.draft.button2, id);
			} else if (entry.type === 'action') {
				for (const element of entry.draft.actionElements) {
					if (element.type === 'button') clearPageTarget(element, id);
				}
			}
		}
		if (wasSelected) {
			selectPage(localPages[Math.min(index, localPages.length - 1)]?.id);
		}

		await tick();
		const rows = pageList.querySelectorAll<HTMLButtonElement>('.page-row');
		deleteReturnFocus =
			pageList.querySelector<HTMLButtonElement>('[aria-current="page"]') ??
			rows[Math.min(index, rows.length - 1)] ??
			pageList.parentElement?.querySelector<HTMLButtonElement>('.add-page-control button') ??
			null;
		deleteReturnFocus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		deleteDialogOpen = false;
	}

	async function openTextureImport(trigger: HTMLElement) {
		importReturnFocus = trigger;
		await tick();
		importDialogOpen = true;
	}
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
					<span class="count">{pages.length}</span>
					<AddPagePopover pageNumber={pages.length + 1} onadd={createPage} />
				</div>
				<div class="resource-list" class:empty-resource={!hasPages} bind:this={pageList}>
					{#each pages as editorPage (editorPage.id)}
						{@const PageIcon = pageIcons[editorPage.type]}
						<div
							class={activePage?.id === editorPage.id
								? 'page-row-shell preset-filled-brand'
								: 'page-row-shell hover:preset-tonal'}
						>
							<button
								type="button"
								class="page-row"
								aria-current={activePage?.id === editorPage.id ? 'page' : undefined}
								onclick={() => selectPage(editorPage.id)}
							>
								<PageIcon size={19} class="shrink-0" />
								<span title={editorPage.name}>{editorPage.name}</span>
							</button>
							<button
								type="button"
								class="page-action hover:preset-tonal"
								aria-label={`Duplicate ${editorPage.name}`}
								title={`Duplicate ${editorPage.name}`}
								onclick={() => duplicatePage(editorPage)}
							>
								<Copy size={14} />
							</button>
							<RenamePagePopover
								name={editorPage.name}
								onrename={(name) => (editorPage.name = name)}
							/>
							<button
								type="button"
								class="page-action delete-page hover:preset-tonal"
								aria-label={`Delete ${editorPage.name}`}
								title={`Delete ${editorPage.name}`}
								onclick={(event) => openPageDeletion(editorPage, event.currentTarget)}
							>
								<Trash2 size={14} />
							</button>
						</div>
					{:else}
						<EmptyState title="No pages yet">
							{#snippet icon()}<Layers size={24} />{/snippet}
						</EmptyState>
					{/each}
				</div>
			</section>

			<section
				class="resource-panel card preset-filled-surface-100-900"
				aria-labelledby="textures-heading"
			>
				<div class="panel-heading">
					<Images size={19} />
					<h2 id="textures-heading">Textures</h2>
					<span class="count">{availableTextures.length}</span>
					<button
						type="button"
						class="icon-button btn preset-filled-brand"
						aria-label="Add texture"
						title="Add texture"
						onclick={(event) => openTextureImport(event.currentTarget)}
					>
						<Plus size={17} />
					</button>
				</div>
				<div class="resource-list" class:empty-resource={availableTextures.length === 0}>
					{#each availableTextures as texture (texture.path)}
						<div class="texture-row">
							<div class="texture-thumbnail">
								<img src={texture.src} alt="" width="28" height="28" />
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
					{:else}
						<EmptyState title="No textures yet">
							{#snippet icon()}<Images size={24} />{/snippet}
						</EmptyState>
					{/each}
				</div>
			</section>
		</aside>

		{#key activePage?.id}
			<FormPreview
				formType={activeForm}
				pageName={activePage?.name ?? ''}
				hasTextures={availableTextures.length > 0}
			/>
			<FormInspector
				bind:draft={
					() => activePage?.draft ?? null,
					(value) => {
						if (activePage && value) activePage.draft = value;
					}
				}
				pages={pageOptions}
				textures={availableTextures}
				onImportTexture={openTextureImport}
			/>
		{/key}
	</main>
	<ImportTextureDialog bind:open={importDialogOpen} returnFocusTo={importReturnFocus} />
	<DeletePageDialog
		bind:open={deleteDialogOpen}
		pageName={pageToDelete?.name ?? ''}
		linkCount={deleteLinkCount}
		returnFocusTo={deleteReturnFocus}
		onconfirm={confirmPageDeletion}
	/>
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
	.empty-resource {
		flex: 1;
		justify-content: center;
		padding: 0;
	}
	.page-row-shell {
		display: flex;
		align-items: center;
		border-radius: 5px;
		padding-right: 4px;
	}
	.page-row {
		display: flex;
		min-width: 0;
		min-height: 40px;
		align-items: center;
		flex: 1;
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
	.page-action {
		display: grid;
		width: 30px;
		height: 30px;
		flex-shrink: 0;
		place-items: center;
		border-radius: 4px;
		padding: 0;
	}
	.delete-page:hover,
	.delete-page:focus-visible {
		background: var(--color-surface-950);
		color: var(--color-error-400);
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
