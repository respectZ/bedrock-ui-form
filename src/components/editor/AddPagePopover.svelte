<script lang="ts">
	import { Popover, Portal } from '@skeletonlabs/skeleton-svelte';
	import { Plus } from '@lucide/svelte';

	let { pageNumber = 4 }: { pageNumber?: number } = $props();

	const formTypes = ['ActionForm', 'ModalForm', 'MessageForm'];
	let open = $state(false);
	let formType = $state('ActionForm');
	let pageName = $state('');
	let nameInput: HTMLInputElement;

	function handleOpenChange(details: { open: boolean }) {
		open = details.open;
		if (open) {
			formType = 'ActionForm';
			pageName = `ActionForm ${pageNumber}`;
		}
	}

	function changeFormType(nextType: string) {
		// Keep a custom name; only replace the untouched suggestion.
		if (pageName === `${formType} ${pageNumber}`) {
			pageName = `${nextType} ${pageNumber}`;
		}
		formType = nextType;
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
					<div class="add-page-panel">
						<Popover.Title class="text-[13px] font-semibold">Add page</Popover.Title>
						<div class="fields">
							<label>
								<span>Form type</span>
								<select
									class="select"
									value={formType}
									onchange={(event) => changeFormType(event.currentTarget.value)}
								>
									{#each formTypes as type (type)}
										<option value={type}>{type}</option>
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
								/>
							</label>
						</div>
						<div class="actions">
							<Popover.CloseTrigger class="btn hover:preset-tonal" aria-label="Cancel"
								>Cancel</Popover.CloseTrigger
							>
							<button type="button" class="btn preset-filled-brand">Add page</button>
						</div>
					</div>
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
