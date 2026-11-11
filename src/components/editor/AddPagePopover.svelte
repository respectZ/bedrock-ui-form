<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import { Plus } from '@lucide/svelte';
	import type { Form } from '#lib/model.ts';

	let {
		pageNumber = 4,
		onadd
	}: {
		pageNumber?: number;
		onadd: (page: { name: string; type: Form['type'] }) => void;
	} = $props();

	const formTypes = ['action', 'modal', 'message'] as const;
	const formNames = { action: 'ActionForm', modal: 'ModalForm', message: 'MessageForm' };
	let open = $state(false);
	let formType = $state<Form['type']>('action');
	let pageName = $state('');
	let nameInput: HTMLInputElement;

	function handleOpenChange(details: { open: boolean }) {
		open = details.open;
		if (open) {
			formType = 'action';
			pageName = `${formNames.action} ${pageNumber}`;
		}
	}

	function changeFormType(nextType: Form['type']) {
		// Keep a custom name; only replace the untouched suggestion.
		if (pageName === `${formNames[formType]} ${pageNumber}`) {
			pageName = `${formNames[nextType]} ${pageNumber}`;
		}
		formType = nextType;
	}

	function addPage(event: SubmitEvent) {
		event.preventDefault();
		const name = pageName.trim();
		if (!open || !name) return;
		open = false;
		onadd({ name, type: formType });
	}
</script>

<div class="add-page-control">
	<Popover
		{open}
		onOpenChange={handleOpenChange}
		initialFocusEl={() => nameInput}
		positioning={{ placement: 'bottom-end', gutter: 10, strategy: 'fixed' }}
	>
		<Popover.Trigger class="btn preset-filled-brand" aria-label="Add page" title="Add page">
			<Plus size={17} />
		</Popover.Trigger>
		<Portal>
			<Popover.Positioner class="z-50">
				<Popover.Content>
					<form class="add-page-panel" onsubmit={addPage}>
						<Popover.Title class="text-[13px] font-semibold">Add page</Popover.Title>
						<div class="fields">
							<label>
								<span>Form type</span>
								<select class="select" bind:value={() => formType, changeFormType}>
									{#each formTypes as type (type)}
										<option value={type}>{formNames[type]}</option>
									{/each}
								</select>
							</label>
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
						</div>
						<div class="actions">
							<Popover.CloseTrigger type="button" class="btn hover:preset-tonal" aria-label="Cancel"
								>Cancel</Popover.CloseTrigger
							>
							<button type="submit" class="btn preset-filled-brand" disabled={!pageName.trim()}
								>Add page</button
							>
						</div>
					</form>
				</Popover.Content>
			</Popover.Positioner>
		</Portal>
	</Popover>
</div>

<style>
	.add-page-control {
		margin-left: auto;
	}
	.add-page-control :global([data-part='trigger']) {
		width: 30px;
		height: 30px;
		border-radius: 5px;
		padding: 0;
	}
	.add-page-panel {
		width: 304px;
		max-width: calc(100vw - 32px);
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		padding: 16px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 8px 24px #0005;
		font-family: system-ui, sans-serif;
		font-size: 12px;
	}
	.fields {
		display: flex;
		flex-direction: column;
		gap: 14px;
		margin-block: 16px;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 7px;
	}
	label > span {
		color: var(--color-surface-300);
	}
	input,
	select {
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
	.add-page-control :global(button),
	.actions :global(button),
	select {
		cursor: pointer;
	}
	.add-page-control :global(button:focus-visible),
	.actions :global(button:focus-visible),
	input:focus-visible,
	select:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
