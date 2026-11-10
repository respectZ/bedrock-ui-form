<script lang="ts">
	import { tick } from 'svelte';
	import { Layers, type GripVertical } from '@lucide/svelte';
	import ElementRow from './ElementRow.svelte';
	import EmptyState from './EmptyState.svelte';
	import type { ElementType } from './element-drafts';

	type ListElement = { id: number; name: string; type: ElementType };
	type Props = {
		elements: readonly ListElement[];
		selectedId?: number;
		icons: Record<ElementType, typeof GripVertical>;
		onselect: (index: number) => void;
		onduplicate: (index: number) => void;
		ondelete: (index: number) => void;
		onreorder: (from: number, to: number) => void;
	};

	let { elements, selectedId, icons, onselect, onduplicate, ondelete, onreorder }: Props = $props();
	let listElement: HTMLDivElement;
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
		event.dataTransfer.setData('application/x-bedrock-ui-element', String(elements[index].id));
		const row = (event.currentTarget as HTMLElement).closest<HTMLElement>('.element-row-shell')!;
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
		const rows = listElement.querySelectorAll<HTMLElement>('.element-row-shell');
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

	async function moveElement(from: number, to: number) {
		if (to < 0 || to >= elements.length || from === to) return;
		const moved = elements[from];
		onreorder(from, to);
		announcement = `${moved.name} moved to position ${to + 1} of ${elements.length}.`;
		await tick();
		listElement
			.querySelector<HTMLButtonElement>(`[data-element-id="${moved.id}"] .element-row`)
			?.focus();
	}

	function dropElement(event: DragEvent) {
		if (dragIndex === null) return;
		event.preventDefault();
		const from = dragIndex;
		const boundary = dropIndex;
		clearDrag();
		if (boundary !== null) void moveElement(from, boundary > from ? boundary - 1 : boundary);
	}
</script>

<div class="element-list-region">
	<div
		class="element-list"
		role="list"
		aria-label="Elements"
		bind:this={listElement}
		ondragover={dragOverGap}
		ondragleave={leaveList}
		ondrop={dropElement}
	>
		{#each elements as element, index (element.id)}
			<ElementRow
				elementId={element.id}
				name={element.name}
				type={element.type}
				icon={icons[element.type]}
				selected={element.id === selectedId}
				dragging={index === dragIndex}
				dropBefore={dropIndex === index}
				dropAfter={index === elements.length - 1 && dropIndex === elements.length}
				onselect={() => onselect(index)}
				onduplicate={() => onduplicate(index)}
				ondelete={() => ondelete(index)}
				onmove={(direction) => moveElement(index, index + direction)}
				ondragstart={(event) => startDrag(event, index)}
				ondragover={(event) => dragOverRow(event, index)}
				ondragend={clearDrag}
			/>
		{:else}
			<EmptyState title="No elements yet">
				{#snippet icon()}<Layers size={24} />{/snippet}
			</EmptyState>
		{/each}
	</div>
	<p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
</div>

<style>
	.element-list-region {
		display: flow-root;
		position: relative;
	}
	.element-list {
		display: flex;
		flex-direction: column;
		gap: 5px;
		margin-block: -5px;
		padding-block: 5px;
	}
</style>
