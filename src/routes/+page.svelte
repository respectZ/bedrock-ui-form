<script lang="ts">
	import { AppBar } from '@skeletonlabs/skeleton-svelte';
	import { page } from '$app/state';
	import { onDestroy, onMount, tick, untrack } from 'svelte';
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
	import MinecraftGuideDialog from '../components/editor/MinecraftGuideDialog.svelte';
	import SaveProjectDialog from '../components/editor/SaveProjectDialog.svelte';
	import ConfirmProjectDialog from '../components/editor/ConfirmProjectDialog.svelte';
	import { encodeProjectFile, decodeProjectFile } from '#lib/project-file.ts';
	import { buildMcaddon } from '#lib/mcaddon.ts';
	import { ProjectRecovery } from '#lib/project-recovery.ts';
	import {
		fileSaveSupported,
		safeFileStem,
		writeProjectFile,
		downloadBlob,
		type ProjectFileHandle
	} from '#lib/browser-files.ts';
	import RenameTexturePopover, {
		type TextureRename
	} from '../components/editor/RenameTexturePopover.svelte';
	import type { ProjectIssue } from '#lib/project-issues.ts';
	import { validateProject } from '#lib/project-validation.ts';
	import { fieldByLabel } from '../components/editor/field-focus';
	import type { ProjectMetadata } from '#lib/project-metadata.ts';
	import {
		createProjectDocument,
		type ProjectDocument,
		type ProjectPage,
		type ProjectTexture
	} from '#lib/project.ts';
	import { createExampleProject } from '#lib/project-fixtures.ts';
	import { ProjectAssets } from '#lib/project-assets.ts';
	import { ProjectHistory } from '#lib/project-history.ts';
	import { createPageDraft, type PageDraft } from '../components/editor/page-drafts';
	import { Layers, Images, Plus, X } from '@lucide/svelte';

	type EditorTexture = ProjectTexture & { src: string };
	type ButtonTarget = Pick<PageDraft['button1'], 'action' | 'targetPage'>;
	const buttonNames: Record<NonNullable<ProjectIssue['button']>, string> = {
		button1: 'Button 1',
		button2: 'Button 2',
		submit: 'Submit'
	};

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
	const history = new ProjectHistory(initial.project);
	let historyGroup = $state<string | null>(null);
	let canUndo = $state(false);
	let canRedo = $state(false);
	let lastHistorySerialized = '';

	$effect(() => {
		const serialized = serializedProject;
		const group = historyGroup;
		untrack(() => {
			const changed = serialized !== lastHistorySerialized;
			history.capture(project, serialized, group);
			canUndo = history.canUndo;
			canRedo = history.canRedo;
			lastHistorySerialized = serialized;
			if (changed) {
				const owner = assets;
				void tick().then(() => {
					if (!disposed && owner === assets) owner.retain(history.retainedAssetIds());
				});
			}
		});
	});

	onMount(() => {
		// Set grouping before delegated field handlers flush the first input change.
		const closeGroup = () => {
			historyGroup = null;
		};
		window.addEventListener('input', groupHistoryInput, true);
		window.addEventListener('click', closeGroup, true);
		return () => {
			window.removeEventListener('input', groupHistoryInput, true);
			window.removeEventListener('click', closeGroup, true);
		};
	});

	function groupHistoryInput(event: Event) {
		const field = event.target;
		historyGroup =
			(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) &&
			field.closest('.inspector')
				? `${selectedPageId}:${field.getAttribute('aria-labelledby') ?? field.getAttribute('aria-label') ?? field.id}`
				: null;
	}

	function restoreHistory(direction: 'undo' | 'redo') {
		if (!ready || fileBusy) return;
		history.capture(project, serializedProject, null);
		const next = direction === 'undo' ? history.undo() : history.redo();
		if (!next) return;
		const previous = project;
		const restoredPage = next.pages.find(
			(page) => !previous.pages.some((before) => before.id === page.id)
		);
		project = next;
		previewSession++;
		if (restoredPage) selectedPageId = restoredPage.id;
		else if (!next.pages.some((page) => page.id === selectedPageId))
			selectedPageId = next.metadata.entryPageId || next.pages[0]?.id;
		for (const page of next.pages) {
			const before = previous.pages.find((entry) => entry.id === page.id);
			const beforeElements =
				page.type === 'action'
					? (before?.draft.actionElements ?? [])
					: (before?.draft.modalElements ?? []);
			const elements =
				page.type === 'action' ? page.draft.actionElements : page.draft.modalElements;
			const index = selectedElements.get(page.id) ?? 0;
			const selectedId = beforeElements[index]?.id;
			const restoredIndex = elements.findIndex(
				(element) => !beforeElements.some((before) => before.id === element.id)
			);
			const preservedIndex = elements.findIndex((element) => element.id === selectedId);
			selectedElements.set(
				page.id,
				restoredIndex >= 0
					? restoredIndex
					: preservedIndex >= 0
						? preservedIndex
						: Math.min(Math.max(index, 0), elements.length - 1)
			);
		}
		canUndo = history.canUndo;
		canRedo = history.canRedo;
		historyGroup = null;
		operationStatus = direction === 'undo' ? 'Undid change' : 'Redid change';
	}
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
	let previewMode = $state<'edit' | 'preview'>('edit');
	let previewSession = $state(0);

	async function selectPreviewElement(id: number) {
		if (!activePage) return;
		if (id >= 0) {
			const elements =
				activePage.type === 'action'
					? activePage.draft.actionElements
					: activePage.draft.modalElements;
			const index = elements.findIndex((element) => element.id === id);
			if (index >= 0) selectedElements.set(activePage.id, index);
		}
		await tick();
		const fieldLabel =
			activePage.type === 'modal'
				? 'Submit button text'
				: id === -2
					? 'Button 2 text'
					: 'Button 1 text';
		const field =
			id >= 0
				? document.querySelector<HTMLElement>(
						'.inspector [aria-labelledby="element-heading"] input, .inspector [aria-labelledby="element-heading"] textarea'
					)
				: fieldByLabel(document.querySelector('.inspector'), fieldLabel);
		field?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		field?.focus();
	}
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
	let projectInitialField = $state('Project name');
	let exportDialogOpen = $state(false);
	let exportReturnFocus = $state<HTMLElement | null>(null);
	let guideOpen = $state(false);
	let guideReturnFocus = $state<HTMLElement | null>(null);
	let exportIssues = $derived(validateProject(project, assets));
	const generatedVersions = new SvelteMap<string, string>();
	const recovery = new ProjectRecovery();
	let ready = $state(untrack(() => scene !== null));
	let recoveryEnabled = $state(false);
	let fileName = $state('');
	let fileHandle = $state.raw<ProjectFileHandle>();
	let canWriteFile = $state(false);
	let fileBusy = $state(false);
	let saveDialogOpen = $state(false);
	let saveAs = $state(false);
	let saveError = $state('');
	let fileReturnFocus = $state<HTMLElement | null>(null);
	let projectFileInput = $state<HTMLInputElement>()!;
	let pendingOpen = $state.raw<{
		project: ProjectDocument;
		assets: ProjectAssets;
		filename: string;
	} | null>(null);
	let operationError = $state<{ title: string; message: string } | null>(null);
	let operationStatus = $state('');
	let disposed = false;
	let acknowledgedRecovery = $state.raw<{
		serialized: string;
		owner: ProjectAssets;
		filename: string;
		savedContent: string | null;
	} | null>(null);
	let localDraftSaved = $derived(
		recoveryEnabled &&
			ready &&
			scene === null &&
			acknowledgedRecovery?.serialized === serializedProject &&
			acknowledgedRecovery.owner === assets &&
			acknowledgedRecovery.filename === fileName &&
			acknowledgedRecovery.savedContent === savedContent
	);
	let fileStatus = $derived(
		!ready
			? 'Loading local draft…'
			: `${dirty ? 'Unsaved changes' : 'No unsaved changes'}${localDraftSaved ? ' · Local draft saved' : ''}${operationStatus ? ` · ${operationStatus}` : ''}`
	);

	onMount(() => {
		canWriteFile = fileSaveSupported();
		if (scene !== null) return;
		void (async () => {
			try {
				const restored = await recovery.load();
				if (disposed) {
					restored?.assets.dispose();
					return;
				}
				if (restored) {
					await replaceProject(
						restored.project,
						restored.assets,
						restored.project.metadata.entryPageId || restored.project.pages[0]?.id
					);
					savedContent = restored.savedContent;
					fileName = restored.filename;
					acknowledgedRecovery = {
						serialized: JSON.stringify(restored.project),
						owner: restored.assets,
						filename: restored.filename,
						savedContent: restored.savedContent
					};
					operationStatus = 'Recovered local draft';
				}
				recoveryEnabled = true;
			} catch (error) {
				if (!disposed)
					operationError = {
						title: 'Local recovery unavailable',
						message:
							error instanceof Error
								? error.message
								: 'Browser storage could not be opened. Save a project copy to keep your work.'
					};
			} finally {
				if (!disposed) ready = true;
			}
		})();
	});
	onDestroy(() => {
		disposed = true;
		pendingOpen?.assets.dispose();
		recovery.close();
	});

	$effect(() => {
		const serialized = serializedProject;
		const owner = assets;
		const info = { savedContent, filename: fileName };
		if (!ready || !recoveryEnabled || scene !== null) return;
		const acknowledged = untrack(() => acknowledgedRecovery);
		if (
			serialized === acknowledged?.serialized &&
			owner === acknowledged.owner &&
			info.filename === acknowledged.filename &&
			info.savedContent === acknowledged.savedContent
		)
			return;
		const timer = setTimeout(() => {
			void recovery
				.save(serialized, owner, info)
				.then(() => {
					if (!disposed) acknowledgedRecovery = { serialized, owner, ...info };
				})
				.catch((error) => {
					if (!disposed) {
						operationStatus = `Local recovery failed: ${error instanceof Error ? error.message : 'browser storage error'}`;
						recoveryEnabled = false;
					}
				});
		}, 250);
		return () => clearTimeout(timer);
	});

	function beforeUnload(event: BeforeUnloadEvent) {
		if (dirty && ready && scene === null) {
			event.preventDefault();
			event.returnValue = '';
		}
	}

	function editorKeydown(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey)) return;
		const key = event.key.toLowerCase();
		if (key !== 's' && key !== 'z' && key !== 'y') return;
		if (key === 's') event.preventDefault();
		if (
			!ready ||
			fileBusy ||
			projectDialog ||
			saveDialogOpen ||
			exportDialogOpen ||
			guideOpen ||
			pendingOpen ||
			operationError
		)
			return;
		if (key === 's') {
			void handleFileAction(
				event.shiftKey ? 'save-as' : 'save',
				document.querySelector<HTMLElement>('.file-menu-trigger')!
			);
			return;
		}
		const target = event.target;
		if (
			target instanceof HTMLTextAreaElement ||
			(target instanceof HTMLInputElement &&
				(target.type === 'text' || target.type === 'number')) ||
			(target instanceof HTMLElement && target.isContentEditable)
		)
			return;
		event.preventDefault();
		restoreHistory(key === 'y' || event.shiftKey ? 'redo' : 'undo');
	}

	async function saveProject(method: 'file' | 'download', filename: string) {
		if (fileBusy) return;
		fileBusy = true;
		saveError = '';
		const serialized = serializedProject;
		const snapshot = project;
		try {
			const blob = await encodeProjectFile(snapshot, assets);
			if (method === 'file') {
				const handle = await writeProjectFile(blob, filename, saveAs ? undefined : fileHandle);
				if (project.id === snapshot.id) {
					fileHandle = handle;
					fileName = handle.name;
					savedContent = serialized;
					operationStatus = `Saved ${handle.name}`;
				}
			} else {
				downloadBlob(blob, filename);
				if (project.id === snapshot.id) operationStatus = `Download requested: ${filename}`;
			}
			saveDialogOpen = false;
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			saveError = error instanceof Error ? error.message : 'The project could not be saved.';
			if (!saveDialogOpen) operationError = { title: 'Could not save project', message: saveError };
		} finally {
			fileBusy = false;
		}
	}

	async function readProjectFile(event: Event & { currentTarget: HTMLInputElement }) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (!file) return;
		fileBusy = true;
		try {
			const loaded = await decodeProjectFile(file);
			pendingOpen = { ...loaded, filename: file.name };
			if (!dirty) await acceptOpenProject();
		} catch (error) {
			operationError = {
				title: 'Could not open project',
				message: error instanceof Error ? error.message : 'Choose a readable .bui-project file.'
			};
		} finally {
			fileBusy = false;
		}
		if (!pendingOpen && !operationError) {
			await tick();
			fileReturnFocus?.focus();
		}
	}

	function cancelOpenProject() {
		pendingOpen?.assets.dispose();
		pendingOpen = null;
	}

	async function acceptOpenProject() {
		if (!pendingOpen) return;
		const loaded = pendingOpen;
		pendingOpen = null;
		await replaceProject(
			loaded.project,
			loaded.assets,
			loaded.project.metadata.entryPageId || loaded.project.pages[0]?.id
		);
		savedContent = JSON.stringify(loaded.project);
		fileName = loaded.filename;
		operationStatus = `Opened ${loaded.filename}`;
	}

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
		previewSession++;
		history.reset(next);
		historyGroup = null;
		canUndo = false;
		canRedo = false;
		lastHistorySerialized = '';
		savedContent = null;
		fileName = '';
		fileHandle = undefined;
		operationStatus = '';
		await tick();
		previousAssets.dispose();
	}

	async function handleFileAction(action: FileAction, trigger: HTMLElement) {
		if (fileBusy || !ready) return;
		fileReturnFocus = trigger;
		if (action === 'undo' || action === 'redo') {
			restoreHistory(action);
			return;
		}
		if (action === 'new') return openProjectDialog('create', trigger);
		if (action === 'open') {
			projectFileInput.click();
			return;
		}
		if (action === 'save' || action === 'save-as') {
			saveAs = action === 'save-as';
			if (fileHandle && !saveAs) return saveProject('file', fileHandle.name);
			saveError = '';
			await tick();
			saveDialogOpen = true;
		} else if (action === 'export') {
			exportReturnFocus = trigger;
			await tick();
			exportDialogOpen = true;
		} else if (action === 'guide') {
			guideReturnFocus = trigger;
			await tick();
			guideOpen = true;
		}
	}

	async function exportAddon() {
		if (fileBusy) throw new Error('Another file operation is still running.');
		fileBusy = true;
		try {
			const snapshot = $state.snapshot(project);
			const filename = `${safeFileStem(snapshot.metadata.name)}.mcaddon`;
			const archive = await buildMcaddon(snapshot, assets);
			if (disposed) throw new Error('The project closed before export finished.');
			downloadBlob(archive, filename);
			generatedVersions.set(
				snapshot.packs.behavior,
				snapshot.metadata.version.split('.').map(Number).join('.')
			);
			return filename;
		} finally {
			fileBusy = false;
		}
	}

	async function showExportIssue(issue: ProjectIssue) {
		if (!issue.pageId && !issue.textureId && issue.field !== 'Pages') {
			previewSession++;
			exportDialogOpen = false;
			await openProjectDialog('settings', exportReturnFocus, issue.field);
			return;
		}
		if (issue.pageId) {
			selectPage(issue.pageId);
			const page = pages.find((page) => page.id === issue.pageId);
			if (page && issue.elementId !== undefined) {
				const elements =
					page.type === 'action' ? page.draft.actionElements : page.draft.modalElements;
				const index = elements.findIndex((element) => element.id === issue.elementId);
				if (index >= 0) selectedElements.set(page.id, index);
			}
		} else previewSession++;
		await tick();
		let target: HTMLElement | null | undefined;
		const inspector = document.querySelector('.inspector');
		if (issue.textureId) {
			const index = project.textures.findIndex((texture) => texture.id === issue.textureId);
			target = textureList.querySelectorAll<HTMLButtonElement>('.rename-texture-trigger')[index];
		} else if (issue.field === 'Pages') {
			target = pageList.parentElement?.querySelector<HTMLButtonElement>('.add-page-control button');
		} else if (issue.field === 'Page name') {
			const index = pages.findIndex((page) => page.id === issue.pageId);
			target = pageList.querySelectorAll<HTMLButtonElement>('[aria-label^="Rename "]')[index];
		} else if (issue.field === 'Target page') {
			target = issue.button
				? fieldByLabel(inspector, `${buttonNames[issue.button]} target page`)
				: inspector?.querySelector<HTMLSelectElement>('.on-click-picker select');
		} else if (issue.field) target = fieldByLabel(inspector, issue.field);
		target ??= pageList.querySelector<HTMLButtonElement>('[aria-current="page"]');
		target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		exportReturnFocus = target ?? exportReturnFocus;
		exportDialogOpen = false;
	}

	async function openProjectDialog(
		mode: 'create' | 'settings',
		trigger: HTMLElement | null,
		field = 'Project name'
	) {
		projectReturnFocus = trigger;
		projectInitialField = field;
		await tick();
		projectDialog = mode;
	}

	async function applyProjectMetadata(metadata: ProjectMetadata) {
		try {
			if (projectDialog === 'create') {
				if (recoveryEnabled && scene === null) await recovery.clear();
				await replaceProject(createProjectDocument(metadata), new ProjectAssets());
				projectReturnFocus =
					pageList.parentElement?.querySelector<HTMLButtonElement>('.add-page-control button') ??
					null;
			} else project.metadata = metadata;
			projectDialog = null;
		} catch (error) {
			operationError = {
				title: 'Could not replace project',
				message:
					error instanceof Error ? error.message : 'The local recovery draft could not be cleared.'
			};
		}
	}

	function selectPage(id: string | undefined) {
		selectedPageId = id;
		previewSession++;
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
		assets.retain(history.retainedAssetIds());
		const controls = textureList.querySelectorAll<HTMLButtonElement>('.remove-texture-trigger');
		removeTextureReturnFocus =
			controls[Math.min(index, controls.length - 1)] ??
			textureList.parentElement?.querySelector<HTMLButtonElement>('[aria-label="Add texture"]') ??
			null;
		removeTextureReturnFocus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		removeTextureDialogOpen = false;
	}
</script>

<svelte:window onbeforeunload={beforeUnload} onkeydown={editorKeydown} />

<svelte:head>
	<title>bedrock-ui-form</title>
	<meta name="description" content="Minecraft Bedrock form editor mockup." />
</svelte:head>

<div
	class="editor flex h-dvh w-full flex-col overflow-hidden"
	inert={!ready}
	data-project-ready={ready}
>
	<AppBar class="editor-appbar">
		<AppBar.Toolbar class="editor-toolbar flex items-center justify-start gap-2">
			<AppBar.Headline class="mr-5 text-xl font-bold">bedrock-ui-form</AppBar.Headline>
			<FileMenu
				status={fileBusy ? 'Preparing project file…' : fileStatus}
				persistenceAvailable={ready && !fileBusy}
				busy={fileBusy}
				{canUndo}
				{canRedo}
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
				selectedPage={activePage}
				{pages}
				textures={availableTextures}
				issues={exportIssues}
				resetKey={previewSession}
				bind:mode={previewMode}
				onselect={selectPreviewElement}
				oneditpage={(id) => (selectedPageId = id)}
			/>
			<FormInspector
				disabled={previewMode === 'preview'}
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
			initialField={projectInitialField}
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
			previousVersion={generatedVersions.get(project.packs.behavior) ?? null}
			onexport={exportAddon}
			onclose={() => (exportDialogOpen = false)}
			onissue={showExportIssue}
		/>
	{/if}
	{#if guideOpen}
		<MinecraftGuideDialog
			{project}
			returnFocusTo={guideReturnFocus}
			onclose={() => (guideOpen = false)}
		/>
	{/if}
	<input
		type="file"
		accept=".bui-project,application/zip"
		aria-label="Project file"
		bind:this={projectFileInput}
		onchange={readProjectFile}
		hidden
	/>
	{#if saveDialogOpen}
		<SaveProjectDialog
			suggestedName={saveAs || !fileName
				? `${safeFileStem(projectMetadata.name)}.bui-project`
				: fileName}
			{canWriteFile}
			busy={fileBusy}
			error={saveError}
			returnFocusTo={fileReturnFocus}
			onclose={() => (saveDialogOpen = false)}
			onsave={saveProject}
		/>
	{/if}
	{#if pendingOpen}
		<ConfirmProjectDialog
			title={`Open ${pendingOpen.project.metadata.name}?`}
			message="Opening this project replaces the current pages, textures and unsaved edits."
			confirmLabel="Discard and open"
			returnFocusTo={fileReturnFocus}
			onclose={cancelOpenProject}
			onconfirm={acceptOpenProject}
		/>
	{/if}
	{#if operationError}
		<ConfirmProjectDialog
			title={operationError.title}
			message={operationError.message}
			returnFocusTo={fileReturnFocus}
			onclose={() => (operationError = null)}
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
