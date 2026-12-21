<script module lang="ts">
	export type FileAction =
		'new' | 'open' | 'save' | 'save-as' | 'export' | 'export-source' | 'undo' | 'redo';
</script>

<script lang="ts">
	import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import { ChevronDown } from '@lucide/svelte';
	let {
		status,
		persistenceAvailable = false,
		busy = false,
		canUndo = false,
		canRedo = false,
		onaction
	}: {
		status: string;
		persistenceAvailable?: boolean;
		busy?: boolean;
		canUndo?: boolean;
		canRedo?: boolean;
		onaction: (action: FileAction, trigger: HTMLElement) => void;
	} = $props();
	const select = (action: FileAction) =>
		onaction(action, document.querySelector<HTMLElement>('.file-menu-trigger')!);
</script>

<Menu>
	<Menu.Trigger class="file-menu-trigger btn w-fit" disabled={busy}
		>File <ChevronDown size={14} /></Menu.Trigger
	>
	<Portal
		><Menu.Positioner
			><Menu.Content>
				<Menu.Item value="new" onclick={() => select('new')}>New project</Menu.Item>
				<Menu.Item value="open" disabled={!persistenceAvailable} onclick={() => select('open')}
					>Open project…</Menu.Item
				>
				<Menu.Separator />
				<Menu.Item value="undo" disabled={!canUndo} onclick={() => select('undo')}>Undo</Menu.Item>
				<Menu.Item value="redo" disabled={!canRedo} onclick={() => select('redo')}>Redo</Menu.Item>
				<Menu.Separator />
				<Menu.Item value="save" disabled={!persistenceAvailable} onclick={() => select('save')}
					>Save project</Menu.Item
				>
				<Menu.Item
					value="save-as"
					disabled={!persistenceAvailable}
					onclick={() => select('save-as')}>Save as…</Menu.Item
				>
				<Menu.Separator />
				<Menu.Item value="export" onclick={() => select('export')}>Export as .mcaddon…</Menu.Item>
				<Menu.Item value="export-source" onclick={() => select('export-source')}
					>Export packs + TypeScript (.zip)…</Menu.Item
				>
				<div class="file-status" role="status">{status}</div>
			</Menu.Content></Menu.Positioner
		></Portal
	>
</Menu>

<style>
	.file-status {
		max-width: 280px;
		border-top: 1px solid var(--color-surface-700);
		padding: 10px 12px 4px;
		color: var(--color-surface-300);
		font-size: 11px;
		overflow-wrap: anywhere;
	}
</style>
