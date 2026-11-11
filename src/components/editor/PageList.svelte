<script lang="ts">
	import { tick } from 'svelte';
	import { Copy, Form, GripVertical, Info, Layers, Settings2, Trash2 } from '@lucide/svelte';
	import type { Form as FormData } from '#lib/model.ts';
	import EmptyState from './EmptyState.svelte';
	import RenamePagePopover from './RenamePagePopover.svelte';

	type ListPage = { id: string; name: string; type: FormData['type'] };
	type Props = {
		pages: readonly ListPage[];
		selectedId?: string;
		listElement: HTMLDivElement;
		onselect: (index: number) => void;
		onduplicate: (index: number) => void;
		onrename: (index: number, name: string) => void;
		ondelete: (index: number, trigger: HTMLElement) => void;
		onreorder: (from: number, to: number) => void;
	};

	let {
		pages,
		selectedId,
		listElement = $bindable(),
		onselect,
		onduplicate,
		onrename,
		ondelete,
		onreorder
	}: Props = $props();
	const pageIcons = { action: Form, modal: Settings2, message: Info };
	const id = $props.id();
	let dragIndex = $state<number | null>(null);
	let dropIndex = $state<number | null>(null);
	let announcement = $state('');

	function clearDrag() {
		dragIndex = null;
		dropIndex = null;
	}

	function startDrag(event: DragEvent, index: number) {
		if (!event.dataTransfer) return;
		dragIndex = index;
		dropIndex = null;
		announcement = '';
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('application/x-bedrock-ui-page', pages[index].id);
		const row = (event.currentTarget as HTMLElement).closest<HTMLElement>('.page-row-shell')!;
		const box = row.getBoundingClientRect();
		event.dataTransfer.setDragImage(row, event.clientX - box.left, event.clientY - box.top);
	}

	function setDropPosition(event: DragEvent, boundary: number) {
		if (dragIndex === null) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		dropIndex = boundary === dragIndex || boundary === dragIndex + 1 ? null : boundary;
	}

	function dragOverRow(event: DragEvent, index: number) {
		if (dragIndex === null) return;
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		setDropPosition(event, index + (event.clientY >= box.top + box.height / 2 ? 1 : 0));
	}

	function dragOverGap(event: DragEvent) {
		if (dragIndex === null || event.target !== event.currentTarget) return;
		const rows = listElement.querySelectorAll<HTMLElement>('.page-row-shell');
		let boundary = rows.length;
		for (let index = 0; index < rows.length; index++) {
			const box = rows[index].getBoundingClientRect();
			if (event.clientY < box.top + box.height / 2) {
				boundary = index;
				break;
			}
		}
		setDropPosition(event, boundary);
	}

	function leaveList(event: DragEvent) {
		if (event.relatedTarget instanceof Node) {
			if (!listElement.contains(event.relatedTarget)) dropIndex = null;
			return;
		}
		const box = listElement.getBoundingClientRect();
		if (
			event.clientX < box.left ||
			event.clientX > box.right ||
			event.clientY < box.top ||
			event.clientY > box.bottom
		) {
			dropIndex = null;
		}
	}

	async function movePage(from: number, to: number) {
		if (to < 0 || to >= pages.length || from === to) return;
		const moved = pages[from];
		onreorder(from, to);
		announcement = `${moved.name} moved to position ${to + 1} of ${pages.length}.`;
		await tick();
		const row = listElement.querySelector<HTMLButtonElement>(
			`[data-page-id="${moved.id}"] .page-row`
		);
		row?.focus({ preventScroll: true });
		row?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function reorderWithKeyboard(event: KeyboardEvent, index: number) {
		if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			event.preventDefault();
			void movePage(index, index + (event.key === 'ArrowUp' ? -1 : 1));
		}
	}

	function dropPage(event: DragEvent) {
		if (dragIndex === null) return;
		event.preventDefault();
		const from = dragIndex;
		const boundary = dropIndex;
		clearDrag();
		if (boundary !== null) void movePage(from, boundary > from ? boundary - 1 : boundary);
	}
</script>

<div
	class="resource-list page-list"
	class:empty-resource={pages.length === 0}
	role="list"
	aria-label="Pages"
	bind:this={listElement}
	ondragenter={dragOverGap}
	ondragover={dragOverGap}
	ondragleave={leaveList}
	ondrop={dropPage}
>
	{#each pages as editorPage, index (editorPage.id)}
		{@const PageIcon = pageIcons[editorPage.type]}
		<div
			class={selectedId === editorPage.id
				? 'page-row-shell preset-filled-brand'
				: 'page-row-shell hover:preset-tonal'}
			class:dragging={index === dragIndex}
			class:drop-before={dropIndex === index}
			class:drop-after={index === pages.length - 1 && dropIndex === pages.length}
			role="listitem"
			data-page-id={editorPage.id}
			ondragenter={(event) => dragOverRow(event, index)}
			ondragover={(event) => dragOverRow(event, index)}
		>
			<button
				type="button"
				class="page-row"
				aria-current={selectedId === editorPage.id ? 'page' : undefined}
				aria-describedby={`${id}-reorder`}
				aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
				onclick={() => onselect(index)}
				onkeydown={(event) => reorderWithKeyboard(event, index)}
			>
				<span
					class="page-grip"
					draggable="true"
					aria-hidden="true"
					title={`Drag ${editorPage.name} to reorder. Alt+Up/Down on the row.`}
					ondragstart={(event) => startDrag(event, index)}
					ondragend={clearDrag}
				>
					<GripVertical size={14} class="opacity-60" />
				</span>
				<PageIcon size={19} class="shrink-0" />
				<span class="page-name" title={editorPage.name}>{editorPage.name}</span>
			</button>
			<button
				type="button"
				class="page-action hover:preset-tonal"
				aria-label={`Duplicate ${editorPage.name}`}
				title={`Duplicate ${editorPage.name}`}
				onclick={() => onduplicate(index)}
			>
				<Copy size={14} />
			</button>
			<RenamePagePopover name={editorPage.name} onrename={(name) => onrename(index, name)} />
			<button
				type="button"
				class="page-action delete-page hover:preset-tonal"
				aria-label={`Delete ${editorPage.name}`}
				title={`Delete ${editorPage.name}`}
				onclick={(event) => ondelete(index, event.currentTarget)}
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
<span id={`${id}-reorder`} class="sr-only">Use Alt+Up or Alt+Down to reorder this page.</span>
<p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

<style>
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
		position: relative;
		display: flex;
		align-items: center;
		border-radius: 5px;
		padding-right: 4px;
	}
	.page-row-shell.dragging {
		opacity: 0.45;
	}
	.page-row-shell.drop-before::before,
	.page-row-shell.drop-after::after {
		position: absolute;
		z-index: 1;
		right: 0;
		left: 0;
		height: 2px;
		border-radius: 1px;
		background: var(--color-primary-400);
		content: '';
		pointer-events: none;
	}
	.page-row-shell.drop-before::before {
		top: -4px;
	}
	.page-row-shell.drop-after::after {
		bottom: -4px;
	}
	.page-grip {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		margin: -5px;
		padding: 5px;
		cursor: grab;
		user-select: none;
	}
	.page-grip :global(svg) {
		pointer-events: none;
	}
	.dragging .page-grip {
		cursor: grabbing;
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
	.page-name {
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
	button {
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	@media (max-width: 1399px) {
		.page-row {
			gap: 5px;
			padding-inline: 6px;
		}
	}
</style>
