<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import { PenLine } from '@lucide/svelte';

	let { name, onrename }: { name: string; onrename: (name: string) => void } = $props();
	let open = $state(false);
	let pageName = $state('');
	let nameInput: HTMLInputElement;

	function handleOpenChange(details: { open: boolean }) {
		open = details.open;
		if (open) pageName = name;
	}

	function renamePage(event: SubmitEvent) {
		event.preventDefault();
		const nextName = pageName.trim();
		if (!open || !nextName) return;
		open = false;
		onrename(nextName);
	}
</script>

<div class="rename-page-control">
	<Popover
		{open}
		onOpenChange={handleOpenChange}
		initialFocusEl={() => nameInput}
		positioning={{ placement: 'bottom-end', gutter: 10, strategy: 'fixed' }}
	>
		<Popover.Trigger
			class="rename-page-trigger hover:preset-tonal"
			aria-label={`Rename ${name}`}
			title={`Rename ${name}`}
		>
			<PenLine size={14} />
		</Popover.Trigger>
		<Portal>
			<Popover.Positioner class="z-50">
				<Popover.Content>
					<form class="rename-page-panel" onsubmit={renamePage}>
						<Popover.Title class="text-[13px] font-semibold">Rename page</Popover.Title>
						<label>
							<span>Name</span>
							<input
								class="input"
								bind:this={nameInput}
								bind:value={pageName}
								autocomplete="off"
								required
							/>
						</label>
						<div class="actions">
							<Popover.CloseTrigger type="button" class="btn hover:preset-tonal" aria-label="Cancel"
								>Cancel</Popover.CloseTrigger
							>
							<button type="submit" class="btn preset-filled-brand" disabled={!pageName.trim()}
								>Rename</button
							>
						</div>
					</form>
				</Popover.Content>
			</Popover.Positioner>
		</Portal>
	</Popover>
</div>

<style>
	.rename-page-control {
		flex-shrink: 0;
	}
	.rename-page-control :global(.rename-page-trigger) {
		display: grid;
		width: 30px;
		height: 30px;
		place-items: center;
		border-radius: 4px;
		padding: 0;
	}
	.rename-page-panel {
		width: 304px;
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 16px);
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		padding: 16px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 8px 24px #0005;
		font-family: system-ui, sans-serif;
		font-size: 12px;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 7px;
		margin-block: 16px;
	}
	label > span {
		color: var(--color-surface-300);
	}
	input {
		width: 100%;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background-color: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		border-top: 1px solid var(--color-surface-700);
		padding-top: 14px;
	}
	.actions :global(button) {
		min-height: 32px;
		border-radius: 5px;
		padding: 6px 12px;
		font-size: 12px;
	}
	.rename-page-control :global(button),
	.actions :global(button) {
		cursor: pointer;
	}
	.rename-page-control :global(button:focus-visible),
	.actions :global(button:focus-visible),
	input:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
