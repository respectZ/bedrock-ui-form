<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	import { tick, untrack } from 'svelte';
	import { fieldByLabel } from './field-focus';
	import {
		createProjectMetadata,
		metadataErrors,
		SUPPORTED_TARGET_VERSION,
		suggestNamespace,
		type ProjectMetadata
	} from '#lib/project-metadata.ts';

	let {
		mode,
		metadata,
		pages,
		hasChanges,
		returnFocusTo,
		initialField = 'Project name',
		onclose,
		onconfirm
	}: {
		mode: 'create' | 'settings';
		metadata: ProjectMetadata;
		pages: readonly { value: string; label: string }[];
		hasChanges: boolean;
		returnFocusTo: HTMLElement | null;
		initialField?: string;
		onclose: () => void;
		onconfirm: (metadata: ProjectMetadata) => void;
	} = $props();
	let draft = $state<ProjectMetadata>(
		untrack(() => (mode === 'create' ? createProjectMetadata() : { ...metadata }))
	);
	let namespaceEdited = $state(untrack(() => mode !== 'create'));
	let submitted = $state(false);
	let confirmingReplacement = $state(false);
	let nameInput = $state<HTMLInputElement>()!;
	let cancelButton = $state<HTMLButtonElement>()!;
	let formElement = $state<HTMLFormElement>()!;
	let errors = $derived(metadataErrors(draft));
	const id = $props.id();

	function editName(value: string) {
		draft.name = value;
		if (!namespaceEdited) draft.namespace = suggestNamespace(value);
	}
	async function submit(event: SubmitEvent) {
		event.preventDefault();
		submitted = true;
		if (Object.keys(errors).length) return;
		if (mode === 'create' && hasChanges) {
			confirmingReplacement = true;
			await tick();
			cancelButton.focus();
		} else confirm();
	}
	function confirm() {
		onconfirm({ ...draft, name: draft.name.trim(), description: draft.description.trim() });
	}
</script>

<Dialog
	open
	onOpenChange={(details) => {
		if (!details.open) onclose();
	}}
	initialFocusEl={() => fieldByLabel(formElement ?? null, initialField) ?? nameInput}
	finalFocusEl={() => returnFocusTo}
>
	<Portal>
		<Dialog.Backdrop class="project-dialog-backdrop" />
		<Dialog.Positioner class="project-dialog-positioner">
			<Dialog.Content class="project-dialog">
				<Dialog.Title class="project-dialog-heading"
					>{confirmingReplacement
						? 'Discard current project?'
						: mode === 'create'
							? 'New project'
							: 'Project settings'}</Dialog.Title
				>
				<Dialog.Description class="sr-only"
					>Edit project metadata. Project name is independent of the namespace used by Minecraft.</Dialog.Description
				>
				{#if confirmingReplacement}
					<p class="project-dialog-body">
						The current pages, textures and unsaved edits will be replaced by <strong
							>{draft.name.trim()}</strong
						>.
					</p>
					<div class="project-dialog-actions">
						<button
							type="button"
							class="btn hover:preset-tonal"
							bind:this={cancelButton}
							onclick={() => (confirmingReplacement = false)}>Cancel</button
						>
						<button type="button" class="btn bg-error-900 text-error-contrast-900" onclick={confirm}
							>Discard and create</button
						>
					</div>
				{:else}
					<form onsubmit={submit} novalidate bind:this={formElement}>
						<div class="project-dialog-body">
							<label
								>Project name<input
									class="input"
									aria-label="Project name"
									bind:this={nameInput}
									value={draft.name}
									oninput={(event) => editName(event.currentTarget.value)}
									aria-invalid={submitted && !!errors.name}
									aria-describedby={submitted && errors.name ? `${id}-name-error` : undefined}
									autocomplete="off"
								/>
								{#if submitted && errors.name}<span class="field-error" id={`${id}-name-error`}
										>{errors.name}</span
									>{/if}
							</label>
							<label
								>Namespace<input
									class="input"
									aria-label="Namespace"
									bind:value={draft.namespace}
									oninput={() => (namespaceEdited = true)}
									aria-invalid={submitted && !!errors.namespace}
									aria-describedby={`${id}-namespace-help`}
									spellcheck="false"
									autocomplete="off"
								/>
								<span
									id={`${id}-namespace-help`}
									class:field-error={submitted && !!errors.namespace}
									>{submitted && errors.namespace
										? errors.namespace
										: 'Lowercase identifier, for example crystal_ui.'}</span
								>
							</label>
							{#if mode === 'settings' && draft.namespace !== metadata.namespace}<p
									class="field-warning"
								>
									Changing the namespace changes the generated launch identifier. Existing external
									integrations will need updating.
								</p>{/if}
							<label
								>Description<textarea class="textarea" bind:value={draft.description} rows="2"
								></textarea></label
							>
							<label
								>Version<input
									class="input"
									aria-label="Version"
									bind:value={draft.version}
									aria-invalid={submitted && !!errors.version}
									aria-describedby={submitted && errors.version ? `${id}-version-error` : undefined}
								/>
								{#if submitted && errors.version}<span
										class="field-error"
										id={`${id}-version-error`}>{errors.version}</span
									>{/if}
							</label>
							{#if mode === 'settings'}<label
									>Entry page<select
										class="select"
										aria-label="Entry page"
										bind:value={draft.entryPageId}
										><option value="">Choose an entry page</option
										>{#each pages as page (page.value)}<option value={page.value}
												>{page.label}</option
											>{/each}</select
									></label
								>{/if}
							<details open={initialField === 'Target version'}>
								<summary>Compatibility</summary>
								<label>
									Target version
									<select
										class="select"
										aria-label="Target version"
										bind:value={draft.targetVersion}
										aria-invalid={submitted && !!errors.targetVersion}
									>
										{#if draft.targetVersion !== SUPPORTED_TARGET_VERSION}
											<option value={draft.targetVersion}
												>{draft.targetVersion} (unsupported)</option
											>
										{/if}
										<option value={SUPPORTED_TARGET_VERSION}
											>Bedrock {SUPPORTED_TARGET_VERSION}</option
										>
									</select>
									{#if submitted && errors.targetVersion}<span class="field-error"
											>{errors.targetVersion}</span
										>{/if}
								</label>
							</details>
						</div>
						<div class="project-dialog-actions">
							<button type="button" class="btn hover:preset-tonal" onclick={onclose}>Cancel</button
							><button type="submit" class="btn preset-filled-brand"
								>{mode === 'create' ? 'Create project' : 'Apply settings'}</button
							>
						</div>
					</form>
				{/if}
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>

<style>
	:global(.project-dialog-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.project-dialog-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.project-dialog) {
		width: 420px;
		max-width: 100%;
		max-height: calc(100dvh - 32px);
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 12px 36px #0006;
		font-family: system-ui, sans-serif;
		font-size: 12px;
	}
	:global(.project-dialog-heading) {
		padding: 18px 20px;
		border-bottom: 1px solid var(--color-surface-700);
		font-size: 14px;
		font-weight: 600;
	}
	.project-dialog-body {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.input,
	.textarea,
	.select {
		width: 100%;
		border: 1px solid var(--color-surface-600);
		border-radius: 4px;
		padding: 7px 9px;
		background: var(--color-surface-950);
		font: inherit;
	}
	.textarea {
		resize: vertical;
	}
	label span,
	details {
		color: var(--color-surface-300);
		font-size: 11px;
	}
	.field-error {
		color: var(--color-error-300);
	}
	.field-warning {
		color: var(--color-warning-300);
	}
	.project-dialog-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		padding: 14px 20px;
		border-top: 1px solid var(--color-surface-700);
	}
	.btn {
		min-height: 32px;
		border-radius: 5px;
		padding: 6px 12px;
		font-size: 12px;
		cursor: pointer;
	}
	button:focus-visible,
	input:focus-visible,
	textarea:focus-visible,
	select:focus-visible,
	summary:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
