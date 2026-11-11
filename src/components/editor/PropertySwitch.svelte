<script lang="ts">
	import { Switch } from '@skeletonlabs/skeleton-svelte';

	let {
		label,
		checked,
		oncheckedchange
	}: {
		label: string;
		checked: boolean;
		oncheckedchange: (checked: boolean) => void;
	} = $props();
</script>

<div class="property-switch">
	<span>{label}</span>
	<Switch class="switch-row" {checked} onCheckedChange={({ checked }) => oncheckedchange(checked)}>
		<Switch.HiddenInput role="switch" />
		<Switch.Control class="switch-track">
			<Switch.Thumb class="switch-thumb" />
		</Switch.Control>
		<Switch.Label class="sr-only">{label}</Switch.Label>
		<span aria-hidden="true">{checked ? 'On' : 'Off'}</span>
	</Switch>
</div>

<style>
	.property-switch {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
	}
	.property-switch > span {
		color: var(--color-surface-300);
	}
	.property-switch :global(.switch-row) {
		position: relative;
		display: flex;
		min-height: 36px;
		align-items: center;
		gap: 8px;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background: var(--color-surface-950);
		cursor: pointer;
	}
	.property-switch :global(.switch-track) {
		display: inline-flex;
		width: 32px;
		height: 18px;
		flex-shrink: 0;
		align-items: center;
		border: 1px solid var(--color-surface-600);
		border-radius: 999px;
		padding: 2px;
		background: var(--color-surface-700);
	}
	.property-switch :global(.switch-thumb) {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--color-surface-50);
	}
	.property-switch :global(.switch-track[data-state='checked']) {
		border-color: var(--color-primary-500);
		background: var(--color-primary-500);
	}
	.property-switch :global(.switch-thumb[data-state='checked']) {
		transform: translateX(14px);
	}
	.property-switch :global(.switch-row:has(input:focus-visible)) {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
