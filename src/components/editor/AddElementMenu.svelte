<script lang="ts">
	import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import {
		Plus,
		MousePointer2,
		TextCursorInput,
		List,
		ToggleLeft,
		SlidersHorizontal,
		Type,
		Heading,
		Minus
	} from '@lucide/svelte';
	import { elementLabels, type ElementType } from './element-drafts';

	let {
		formType,
		onadd
	}: {
		formType: 'action' | 'modal';
		onadd: (type: ElementType) => void;
	} = $props();

	const actionElements = [{ value: 'button', icon: MousePointer2 }] as const;
	const modalElements = [
		{ value: 'input', icon: TextCursorInput },
		{ value: 'dropdown', icon: List },
		{ value: 'toggle', icon: ToggleLeft },
		{ value: 'slider', icon: SlidersHorizontal }
	] as const;
	const sharedElements = [
		{ value: 'label', icon: Type },
		{ value: 'header', icon: Heading },
		{ value: 'divider', icon: Minus }
	] as const;

	let formElements = $derived(formType === 'action' ? actionElements : modalElements);
</script>

<div class="add-element-control">
	<Menu
		positioning={{ placement: 'bottom-end', gutter: 10, strategy: 'fixed' }}
		onSelect={({ value }) => {
			const element =
				formElements.find((element) => element.value === value) ??
				sharedElements.find((element) => element.value === value);
			if (element) onadd(element.value);
		}}
	>
		<Menu.Trigger class="btn preset-filled-brand" aria-label="Add element" title="Add element">
			<Plus size={17} />
		</Menu.Trigger>
		<Portal>
			<Menu.Positioner class="z-50">
				<Menu.Content class="add-element-menu">
					<div class="menu-heading">Add element</div>
					{#each formElements as element (element.value)}
						<Menu.Item value={element.value}>
							<element.icon size={17} />
							<span>{elementLabels[element.value]}</span>
						</Menu.Item>
					{/each}
					<Menu.Separator />
					{#each sharedElements as element (element.value)}
						<Menu.Item value={element.value}>
							<element.icon size={17} />
							<span>{elementLabels[element.value]}</span>
						</Menu.Item>
					{/each}
				</Menu.Content>
			</Menu.Positioner>
		</Portal>
	</Menu>
</div>

<style>
	.add-element-control {
		margin-left: auto;
	}
	.add-element-control :global([data-part='trigger']) {
		width: 30px;
		height: 30px;
		border-radius: 5px;
		padding: 0;
		cursor: pointer;
	}
	.add-element-control :global(button:focus-visible) {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	:global(.add-element-menu) {
		gap: 0;
		width: 232px;
		max-width: calc(100vw - 32px);
		max-height: min(360px, var(--available-height, calc(100dvh - 16px)));
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		padding: 6px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 8px 24px #0005;
		font-family: system-ui, sans-serif;
		font-size: 12px;
	}
	:global(.add-element-menu:focus-visible) {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	.menu-heading {
		padding: 6px 10px 10px;
		font-size: 13px;
		font-weight: 600;
	}
	:global(.add-element-menu [role='menuitem']) {
		display: flex;
		min-height: 36px;
		align-items: center;
		justify-content: flex-start;
		gap: 10px;
		border-radius: 5px;
		padding: 8px 10px;
		cursor: pointer;
	}
	:global(.add-element-menu [role='menuitem'][data-highlighted]) {
		background: var(--color-surface-700);
	}
	:global(.add-element-menu [role='separator']) {
		margin: 6px 4px;
		border-top: 1px solid var(--color-surface-700);
	}
</style>
