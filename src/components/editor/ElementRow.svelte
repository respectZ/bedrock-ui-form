<script lang="ts">
	import { Copy, GripVertical, Trash2 } from '@lucide/svelte';

	type Props = {
		elementId: number;
		name: string;
		type: string;
		icon: typeof GripVertical;
		selected: boolean;
		dragging: boolean;
		dropBefore: boolean;
		dropAfter: boolean;
		onselect: () => void;
		onduplicate: () => void;
		ondelete: () => void;
		onmove: (direction: -1 | 1) => void;
		ondragstart: (event: DragEvent) => void;
		ondragover: (event: DragEvent) => void;
		ondragend: () => void;
	};

	let {
		elementId,
		name,
		type,
		icon: Icon,
		selected,
		dragging,
		dropBefore,
		dropAfter,
		onselect,
		onduplicate,
		ondelete,
		onmove,
		ondragstart,
		ondragover,
		ondragend
	}: Props = $props();
	const id = $props.id();

	function reorderWithKeyboard(event: KeyboardEvent) {
		if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			event.preventDefault();
			onmove(event.key === 'ArrowUp' ? -1 : 1);
		}
	}
</script>

<div
	class={selected
		? 'element-row-shell preset-filled-brand'
		: 'element-row-shell hover:preset-tonal'}
	class:dragging
	class:drop-before={dropBefore}
	class:drop-after={dropAfter}
	role="listitem"
	data-element-id={elementId}
	{ondragover}
>
	<button
		type="button"
		class="element-row"
		aria-pressed={selected}
		aria-describedby={`${id}-type ${id}-reorder`}
		aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
		onclick={onselect}
		onkeydown={reorderWithKeyboard}
	>
		<span
			class="element-grip"
			draggable="true"
			aria-hidden="true"
			title={`Drag ${name} to reorder. Alt+Up/Down on the row.`}
			{ondragstart}
			{ondragend}
		>
			<GripVertical size={14} class="opacity-60" />
		</span>
		<Icon size={16} />
		<span class="element-name" title={name}>{name}</span>
	</button>
	<button
		type="button"
		class="element-action"
		aria-label={`Duplicate ${name}`}
		title={`Duplicate ${name}`}
		onclick={onduplicate}
	>
		<Copy size={16} />
	</button>
	<button
		type="button"
		class="element-action delete-element"
		aria-label={`Delete ${name}`}
		title={`Delete ${name}`}
		onclick={ondelete}
	>
		<Trash2 size={16} />
	</button>
	<span id={`${id}-type`} class="element-type">{type}</span>
	<span id={`${id}-reorder`} class="sr-only">Use Alt+Up or Alt+Down to reorder this element.</span>
</div>

<style>
	.element-row-shell {
		position: relative;
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 2px;
		border-radius: 5px;
		padding-right: 8px;
	}
	.element-row-shell.dragging {
		opacity: 0.45;
	}
	.element-row-shell.drop-before::before,
	.element-row-shell.drop-after::after {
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
	.element-row-shell.drop-before::before {
		top: -3.5px;
	}
	.element-row-shell.drop-after::after {
		bottom: -3.5px;
	}
	.element-grip {
		display: grid;
		place-items: center;
		margin: -5px;
		padding: 5px;
		cursor: grab;
		user-select: none;
	}
	.element-grip :global(svg) {
		pointer-events: none;
	}
	.dragging .element-grip {
		cursor: grabbing;
	}
	.element-row {
		display: flex;
		min-width: 0;
		min-height: 39px;
		flex: 1;
		align-items: center;
		gap: 7px;
		border-radius: 5px;
		padding: 8px;
		text-align: left;
		cursor: pointer;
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
		flex-shrink: 0;
		margin-left: 4px;
		border: 1px solid currentColor;
		border-radius: 4px;
		padding: 1px 4px;
		font-size: 9px;
		opacity: 0.75;
	}
	.element-action {
		display: grid;
		width: 28px;
		height: 28px;
		flex-shrink: 0;
		place-items: center;
		border-radius: 4px;
		opacity: 0.65;
		cursor: pointer;
	}
	.element-action:hover,
	.element-action:focus-visible {
		background: color-mix(in oklab, currentColor 12%, transparent);
		opacity: 1;
	}
	.delete-element:hover,
	.delete-element:focus-visible {
		background: var(--color-surface-950);
		color: var(--color-error-400);
	}
	.element-row:focus-visible,
	.element-action:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	.element-row-shell.preset-filled-brand button:focus-visible {
		outline-color: var(--color-surface-50);
	}
	@media (max-width: 1399px) {
		.element-row {
			gap: 5px;
			padding-inline: 6px;
		}
	}
</style>
