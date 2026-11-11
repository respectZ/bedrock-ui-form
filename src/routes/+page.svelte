<script lang="ts">
	import { AppBar } from '@skeletonlabs/skeleton-svelte';
	import { page } from '$app/state';
	import { onDestroy, tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import FormPreview from '../components/editor/FormPreview.svelte';
	import FormInspector from '../components/editor/FormInspector.svelte';
	import AddPagePopover from '../components/editor/AddPagePopover.svelte';
	import PageList from '../components/editor/PageList.svelte';
	import EmptyState from '../components/editor/EmptyState.svelte';
	import ImportTextureDialog, {
		type TextureImport
	} from '../components/editor/ImportTextureDialog.svelte';
	import DeletePageDialog from '../components/editor/DeletePageDialog.svelte';
	import RemoveTextureDialog from '../components/editor/RemoveTextureDialog.svelte';
	import ProjectSettingsDialog from '../components/editor/ProjectSettingsDialog.svelte';
	import FileMenu, { type FileAction } from '../components/editor/FileMenu.svelte';
	import ExportDialog from '../components/editor/ExportDialog.svelte';
	import RenameTexturePopover, {
		type TextureRename
	} from '../components/editor/RenameTexturePopover.svelte';
	import type { ProjectIssue } from '#lib/project-issues.ts';
	import type { ProjectMetadata } from '#lib/project-metadata.ts';
	import {
		createProjectDocument,
		type ProjectDocument,
		type ProjectPage,
		type ProjectTexture
	} from '#lib/project.ts';
	import { createExampleProject } from '#lib/project-fixtures.ts';
	import { ProjectAssets } from '#lib/project-assets.ts';
	import { createPageDraft, type PageDraft } from '../components/editor/page-drafts';
	import { Layers, Images, Plus, X } from '@lucide/svelte';

	type EditorTexture = ProjectTexture & { src: string };
	type ButtonTarget = Pick<PageDraft['button1'], 'action' | 'targetPage'>;

	let scene = $derived(page.url.searchParams.get('mockup'));
	const initial = untrack(() => exampleState(scene));
	let loadedScene = untrack(() => scene);
	let project = $state<ProjectDocument>(initial.project);
	let assets = $state.raw(initial.assets);
	onDestroy(() => assets.dispose());
	let pages = $derived(project.pages);
	let projectMetadata = $derived(project.metadata);
	let serializedProject = $derived(JSON.stringify(project));
	let savedContent = $state<string | null>(null);
	let dirty = $derived(savedContent !== serializedProject);
	let pageOptions = $derived(pages.map(({ id, name }) => ({ value: id, label: name })));
	let availableTextures = $derived(
		project.textures.map((texture) => ({ ...texture, src: assets.url(texture.assetId) }))
	);
	let selectedPageId = $state<string | undefined>(
		untrack(() => (scene === 'empty' || scene === 'no-selection' ? undefined : 'message'))
	);
	const selectedElements = new SvelteMap<string, number>([['action', 1]]);
	let pageList = $state<HTMLDivElement>()!;
	let textureList = $state<HTMLDivElement>()!;
	let activePage = $derived(pages.find((entry) => entry.id === selectedPageId) ?? null);
	let activeForm = $derived(activePage?.type ?? null);
	let importDialogOpen = $state(false);
	let importReturnFocus = $state<HTMLElement | null>(null);
	let deleteDialogOpen = $state(false);
	let pageToDelete = $state<ProjectPage | null>(null);
	let deleteReturnFocus = $state<HTMLElement | null>(null);
	let deleteLinkCount = $derived(
		deleteDialogOpen && pageToDelete ? countPageLinks(pageToDelete.id) : 0
	);
	let removeTextureDialogOpen = $state(false);
	let textureToRemove = $state<EditorTexture | null>(null);
	let removeTextureReturnFocus = $state<HTMLElement | null>(null);
	let textureAssignmentCount = $derived(
		removeTextureDialogOpen && textureToRemove ? countTextureAssignments(textureToRemove.path) : 0
	);
	let projectDialog = $state<'create' | 'settings' | null>(null);
	let projectReturnFocus = $state<HTMLElement | null>(null);
	let exportDialogOpen = $state(false);
	let exportReturnFocus = $state<HTMLElement | null>(null);
	let exportIssues = $derived<ProjectIssue[]>(
		projectMetadata.entryPageId
			? []
			: [
					{
						id: 'entry',
						severity: 'error',
						message: 'Choose an entry page in Project settings.',
						field: 'Entry page'
					}
				]
	);

	$effect(() => {
		const nextScene = scene;
		if (nextScene !== untrack(() => loadedScene)) {
			untrack(() => {
				const next = exampleState(nextScene);
				void replaceProject(
					next.project,
					next.assets,
					nextScene === 'empty' || nextScene === 'no-selection' ? undefined : 'message'
				);
				loadedScene = nextScene;
			});
		}
	});

	function exampleState(scene: string | null) {
		const project = createExampleProject(scene);
		const assets = new ProjectAssets();
		if (project.textures.length)
			assets.addSource('sample-amethyst', '/textures/amethyst_shard.png');
		return { project, assets };
	}

	async function replaceProject(
		next: ProjectDocument,
		nextAssets: ProjectAssets,
		selectedId?: string
	) {
		const previousAssets = assets;
		project = next;
		assets = nextAssets;
		selectedPageId = selectedId;
		selectedElements.clear();
		savedContent = null;
		await tick();
		previousAssets.dispose();
	}

	async function handleFileAction(action: FileAction, trigger: HTMLElement) {
		if (action === 'new') return openProjectDialog('create', trigger);
		if (action === 'export') {
			exportReturnFocus = trigger;
			await tick();
			exportDialogOpen = true;
		}
	}

	function showExportIssue() {
		exportDialogOpen = false;
		void openProjectDialog('settings', exportReturnFocus);
	}

	async function openProjectDialog(mode: 'create' | 'settings', trigger: HTMLElement | null) {
		projectReturnFocus = trigger;
		await tick();
		projectDialog = mode;
	}

	async function applyProjectMetadata(metadata: ProjectMetadata) {
		if (projectDialog === 'create') {
			await replaceProject(createProjectDocument(metadata), new ProjectAssets());
			projectReturnFocus =
				pageList.parentElement?.querySelector<HTMLButtonElement>('.add-page-control button') ??
				null;
		} else project.metadata = metadata;
		projectDialog = null;
	}

	function selectPage(id: string | undefined) {
		selectedPageId = id;
	}

	function reorderPages(from: number, to: number) {
		const [moved] = project.pages.splice(from, 1);
		project.pages.splice(to, 0, moved);
	}

	async function insertPage(
		entry: Omit<ProjectPage, 'id'>,
		index = pages.length,
		selection = entry.type === 'action' ? 1 : 0
	) {
		const createdPage = { ...entry, id: `page-${project.nextPageId++}` };
		project.pages.splice(index, 0, createdPage);
		selectedElements.set(createdPage.id, selection);
		if (!project.metadata.entryPageId) project.metadata.entryPageId = createdPage.id;
		selectPage(createdPage.id);
		await tick();
		const selectedRow = pageList.querySelector<HTMLButtonElement>('[aria-current="page"]');
		selectedRow?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		return selectedRow;
	}

	function createPage(page: Pick<ProjectPage, 'name' | 'type'>) {
		const draft = createPageDraft(page.type);
		for (const element of draft.actionElements) {
			if (
				element.type === 'button' &&
				!project.textures.some((texture) => texture.path === element.icon)
			)
				element.icon = undefined;
		}
		return insertPage({ ...page, draft });
	}

	async function duplicatePage(source: ProjectPage) {
		const copy = $state.snapshot(source);
		const baseName = `${source.name} copy`;
		copy.name = baseName;
		let suffix = 2;
		while (pages.some((entry) => entry.name === copy.name)) copy.name = `${baseName} ${suffix++}`;
		const sourceIndex = pages.findIndex((entry) => entry.id === source.id);
		const selectedRow = await insertPage(
			copy,
			sourceIndex + 1,
			selectedElements.get(source.id) ?? 0
		);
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
			} else if (linksToPage(entry.draft.submit, id)) count += 1;
		}
		return count;
	}

	function clearPageTarget(button: ButtonTarget, id: string) {
		if (button.targetPage !== id) return;
		button.targetPage = '';
		if (button.action === 'Open page') button.action = 'No action';
	}

	function openPageDeletion(entry: ProjectPage, trigger: HTMLElement) {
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
		project.pages.splice(index, 1);
		selectedElements.delete(id);
		if (project.metadata.entryPageId === id) project.metadata.entryPageId = '';
		for (const entry of pages) {
			if (entry.type === 'message') {
				clearPageTarget(entry.draft.button1, id);
				clearPageTarget(entry.draft.button2, id);
			} else if (entry.type === 'action') {
				for (const element of entry.draft.actionElements) {
					if (element.type === 'button') clearPageTarget(element, id);
				}
			} else clearPageTarget(entry.draft.submit, id);
		}
		if (wasSelected) selectPage(pages[Math.min(index, pages.length - 1)]?.id);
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

	function importTexture({ file, name, path }: TextureImport) {
		const assetId = assets.add(file);
		project.textures.push({ id: crypto.randomUUID(), name, path, assetId });
	}

	async function renameTexture(original: EditorTexture, { name, path }: TextureRename) {
		const oldPath = original.path;
		if (original.name === name && oldPath === path) return;
		const index = project.textures.findIndex((texture) => texture.id === original.id);
		if (index < 0) return;
		project.textures[index].name = name;
		project.textures[index].path = path;
		if (oldPath !== path) {
			for (const entry of pages) {
				for (const element of entry.draft.actionElements) {
					if (element.type === 'button' && element.icon === oldPath) element.icon = path;
				}
			}
		}
		await tick();
		textureList
			.querySelectorAll<HTMLButtonElement>('.rename-texture-trigger')
			[index]?.focus({ preventScroll: true });
	}

	function countTextureAssignments(path: string) {
		let count = 0;
		for (const entry of pages) {
			for (const element of entry.draft.actionElements) {
				if (element.type === 'button' && element.icon === path) count += 1;
			}
		}
		return count;
	}

	function openTextureRemoval(texture: EditorTexture, trigger: HTMLElement) {
		textureToRemove = texture;
		removeTextureReturnFocus = trigger;
		removeTextureDialogOpen = true;
	}

	async function confirmTextureRemoval() {
		if (!textureToRemove) return;
		const path = textureToRemove.path;
		const index = project.textures.findIndex((texture) => texture.id === textureToRemove?.id);
		if (index < 0) return;
		project.textures.splice(index, 1);
		for (const entry of pages) {
			for (const element of entry.draft.actionElements) {
				if (element.type === 'button' && element.icon === path) element.icon = undefined;
			}
		}
		await tick();
		assets.retain(project.textures.map((texture) => texture.assetId));
		const controls = textureList.querySelectorAll<HTMLButtonElement>('.remove-texture-trigger');
		removeTextureReturnFocus =
			controls[Math.min(index, controls.length - 1)] ??
			textureList.parentElement?.querySelector<HTMLButtonElement>('[aria-label="Add texture"]') ??
			null;
		removeTextureReturnFocus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		removeTextureDialogOpen = false;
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
			<FileMenu
				status={dirty ? 'Unsaved changes' : 'Saved to project file'}
				onaction={handleFileAction}
			/>
			<button
				type="button"
				class="btn"
				title={projectMetadata.name}
				onclick={(event) => openProjectDialog('settings', event.currentTarget)}>Project</button
			>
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
				<PageList
					{pages}
					selectedId={activePage?.id}
					bind:listElement={pageList}
					onselect={(index) => selectPage(pages[index].id)}
					onduplicate={(index) => duplicatePage(pages[index])}
					onrename={(index, name) => (pages[index].name = name)}
					ondelete={(index, trigger) => openPageDeletion(pages[index], trigger)}
					onreorder={reorderPages}
				/>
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
				<div
					class="resource-list"
					class:empty-resource={availableTextures.length === 0}
					bind:this={textureList}
				>
					<!-- Texture identity is independent of its editable path and preview URL. -->
					{#each availableTextures as texture (texture.id)}
						<div class="texture-row">
							<div class="texture-thumbnail">
								<img src={texture.src} alt="" width="28" height="28" />
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate">{texture.name}</div>
								<div class="texture-path truncate" title={texture.path}>{texture.path}</div>
							</div>
							<div class="flex shrink-0">
								<RenameTexturePopover
									name={texture.name}
									path={texture.path}
									textures={availableTextures}
									onrename={(value) => renameTexture(texture, value)}
								/>
								<button
									type="button"
									class="small-icon remove-texture-trigger hover:preset-tonal"
									aria-label={`Remove ${texture.name}`}
									title={`Remove ${texture.name}`}
									onclick={(event) => openTextureRemoval(texture, event.currentTarget)}
								>
									<X size={14} />
								</button>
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
				hasTextures={scene !== 'empty' && scene !== 'empty-textures'}
			/>
			<FormInspector
				bind:draft={
					() => activePage?.draft ?? null,
					(value) => {
						if (activePage && value) activePage.draft = value;
					}
				}
				bind:selectedIndex={
					() => (activePage ? (selectedElements.get(activePage.id) ?? 0) : 0),
					(index) => {
						if (activePage) selectedElements.set(activePage.id, index);
					}
				}
				pages={pageOptions}
				textures={availableTextures}
				onImportTexture={openTextureImport}
			/>
		{/key}
	</main>
	{#if projectDialog}
		<ProjectSettingsDialog
			mode={projectDialog}
			metadata={projectMetadata}
			pages={pageOptions}
			hasChanges={dirty}
			returnFocusTo={projectReturnFocus}
			onclose={() => (projectDialog = null)}
			onconfirm={applyProjectMetadata}
		/>
	{/if}
	{#if exportDialogOpen}
		<ExportDialog
			metadata={projectMetadata}
			pageCount={pages.length}
			textureCount={availableTextures.length}
			issues={exportIssues}
			returnFocusTo={exportReturnFocus}
			onclose={() => (exportDialogOpen = false)}
			onissue={showExportIssue}
		/>
	{/if}
	<ImportTextureDialog
		bind:open={importDialogOpen}
		returnFocusTo={importReturnFocus}
		textures={availableTextures}
		onimport={importTexture}
	/>
	<DeletePageDialog
		bind:open={deleteDialogOpen}
		pageName={pageToDelete?.name ?? ''}
		linkCount={deleteLinkCount}
		returnFocusTo={deleteReturnFocus}
		onconfirm={confirmPageDeletion}
	/>
	<RemoveTextureDialog
		bind:open={removeTextureDialogOpen}
		textureName={textureToRemove?.name ?? ''}
		assignmentCount={textureAssignmentCount}
		returnFocusTo={removeTextureReturnFocus}
		onconfirm={confirmTextureRemoval}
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
		object-fit: contain;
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
