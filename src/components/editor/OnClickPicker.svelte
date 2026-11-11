<script lang="ts">
	import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import { ArrowLeft, ArrowUpRight, Check, ChevronDown, Minus } from '@lucide/svelte';

	type Props = {
		buttonLabel: string;
		pages: readonly { value: string; label: string }[];
		action?: Action;
		targetPage?: string;
	};

	let {
		buttonLabel,
		pages,
		action = $bindable('Back'),
		targetPage = $bindable('')
	}: Props = $props();
	const id = $props.id();
	const actions = [
		{ label: 'No action', icon: Minus },
		{ label: 'Back', icon: ArrowLeft },
		{ label: 'Open page', icon: ArrowUpRight }
	] as const;

	type Action = (typeof actions)[number]['label'];
</script>

<div class="on-click-picker">
	<div class="field">
		<span class="field-label">On click</span>
		<Menu positioning={{ placement: 'top-end', gutter: 6, strategy: 'fixed', sameWidth: true }}>
			<Menu.Trigger
				class="click-action-trigger"
				aria-label={`${buttonLabel} on click`}
				aria-describedby={`${id}-value`}
			>
				<span id={`${id}-value`} class="action-value">{action}</span>
				<ChevronDown size={15} class="opacity-60" />
			</Menu.Trigger>
			<Portal>
				<Menu.Positioner class="z-50">
					<Menu.Content class="click-action-menu">
						{#each actions as option (option.label)}
							<Menu.OptionItem
								type="radio"
								value={option.label}
								valueText={option.label}
								checked={action === option.label}
								closeOnSelect
								onCheckedChange={(checked) => {
									if (checked) action = option.label;
								}}
							>
								<option.icon size={17} />
								<span class="option-label">{option.label}</span>
								{#if action === option.label}<Check size={15} />{/if}
							</Menu.OptionItem>
						{/each}
					</Menu.Content>
				</Menu.Positioner>
			</Portal>
		</Menu>
	</div>

	{#if action === 'Open page'}
		<label class="field">
			<span class="field-label">Target page</span>
			<select class="select" aria-label={`${buttonLabel} target page`} bind:value={targetPage}>
				<option value="" disabled>Select a page</option>
				{#each pages as page (page.value)}
					<option value={page.value}>{page.label}</option>
				{/each}
			</select>
		</label>
	{/if}
</div>

<style>
	.on-click-picker {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 14px;
		font-size: 12px;
	}
	.field {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
	}
	.field-label {
		color: var(--color-surface-300);
	}
	.on-click-picker :global(.click-action-trigger),
	select {
		width: 100%;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 9px 10px;
		background-color: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
		cursor: pointer;
	}
	select {
		min-width: 0;
		padding-right: 30px;
		text-overflow: ellipsis;
	}
	.on-click-picker :global(.click-action-trigger) {
		display: flex;
		align-items: center;
		gap: 9px;
		text-align: left;
	}
	.action-value {
		flex: 1;
	}
	.on-click-picker :global(.click-action-trigger:focus-visible),
	select:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	:global(.click-action-menu) {
		gap: 0;
		width: var(--reference-width);
		max-width: calc(100vw - 32px);
		max-height: min(240px, var(--available-height, calc(100dvh - 16px)));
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
	:global(.click-action-menu:focus-visible) {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	:global(.click-action-menu [role='menuitemradio']) {
		display: flex;
		min-height: 36px;
		align-items: center;
		justify-content: flex-start;
		gap: 10px;
		border-radius: 5px;
		padding: 8px 10px;
		cursor: pointer;
	}
	:global(.click-action-menu [role='menuitemradio'][data-highlighted]) {
		background: var(--color-surface-700);
	}
	.option-label {
		flex: 1;
	}
</style>
