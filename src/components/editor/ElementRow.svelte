<script lang="ts">
	import { Copy, GripVertical, Trash2 } from '@lucide/svelte';

	type Props = {
		name: string;
		type: string;
		icon: typeof GripVertical;
		selected: boolean;
		onselect: () => void;
		onduplicate: () => void;
		ondelete: () => void;
	};

	let { name, type, icon: Icon, selected, onselect, onduplicate, ondelete }: Props = $props();
	const id = $props.id();
</script>

<div
	class={selected
		? 'element-row-shell preset-filled-brand'
		: 'element-row-shell hover:preset-tonal'}
>
	<button
		type="button"
		class="element-row"
		aria-pressed={selected}
		aria-describedby={`${id}-type`}
		onclick={onselect}
	>
		<GripVertical size={14} class="opacity-60" />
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
</div>

<style>
	.element-row-shell {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 2px;
		border-radius: 5px;
		padding-right: 8px;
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
