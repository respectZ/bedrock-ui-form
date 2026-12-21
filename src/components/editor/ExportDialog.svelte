<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	import type { BedrockExportFormat } from '#lib/bedrock/project.ts';
	import type { ProjectMetadata } from '#lib/project-metadata.ts';
	import type { ProjectIssue } from '#lib/project-issues.ts';

	let {
		format,
		metadata,
		pageCount,
		textureCount,
		issues,
		returnFocusTo,
		previousVersion = null,
		onclose,
		onissue,
		onexport
	}: {
		format: BedrockExportFormat;
		metadata: ProjectMetadata;
		pageCount: number;
		textureCount: number;
		issues: readonly ProjectIssue[];
		returnFocusTo: HTMLElement | null;
		previousVersion?: string | null;
		onclose: () => void;
		onissue: (issue: ProjectIssue) => void;
		onexport: () => Promise<string>;
	} = $props();
	let stage = $state<'ready' | 'working' | 'complete' | 'error'>('ready');
	let result = $state('');
	let closeButton = $state<HTMLButtonElement>()!;
	let blocked = $derived(issues.some((issue) => issue.severity === 'error'));
	let sameVersion = $derived(previousVersion === metadata.version.split('.').map(Number).join('.'));
	let label = $derived(format === 'mcaddon' ? 'Export .mcaddon' : 'Export packs + TypeScript');
	async function generate() {
		if (blocked || stage === 'working') return;
		stage = 'working';
		try {
			result = await onexport();
			stage = 'complete';
		} catch (error) {
			result = error instanceof Error ? error.message : 'The add-on could not be generated.';
			stage = 'error';
		}
	}
</script>

<Dialog
	open
	onOpenChange={(details) => {
		if (!details.open && stage !== 'working') onclose();
	}}
	initialFocusEl={() => closeButton}
	finalFocusEl={() => returnFocusTo}
>
	<Portal
		><Dialog.Backdrop class="export-dialog-backdrop" /><Dialog.Positioner
			class="export-dialog-positioner"
			><Dialog.Content class="export-dialog">
				<Dialog.Title class="export-dialog-heading">{label}</Dialog.Title>
				<Dialog.Description class="sr-only"
					>Review project compatibility before generating Minecraft packs.</Dialog.Description
				>
				<div class="export-dialog-body">
					{#if format === 'mcaddon'}
						<p class="export-help">
							Use it with command <code>/{metadata.namespace}:open [page]</code>.
						</p>
					{/if}
					<dl>
						<dt>Project</dt>
						<dd>{metadata.name}</dd>
						<dt>Namespace</dt>
						<dd>{metadata.namespace}</dd>
						<dt>Version</dt>
						<dd>{metadata.version}</dd>
						<dt>Content</dt>
						<dd>{pageCount} pages · {textureCount} textures</dd>
					</dl>
					{#if issues.length}<ul aria-label="Project issues">
							{#each issues as issue (issue.id)}<li>
									<button
										type="button"
										class="issue"
										class:error={issue.severity === 'error'}
										disabled={stage === 'working'}
										onclick={() => onissue(issue)}
										><strong>{issue.severity === 'error' ? 'Error' : 'Warning'}</strong><span
											>{issue.message}</span
										></button
									>
								</li>{/each}
						</ul>{:else}<p>No blocking issues.</p>{/if}
					{#if stage === 'working'}<p role="status">
							Generating Minecraft packs…
						</p>{:else if stage === 'complete'}<p role="status">
							Download requested: {result}
						</p>{:else if stage === 'error'}<p role="alert" class="failure">{result}</p>{/if}
				</div>
				<div class="export-dialog-actions">
					<button
						type="button"
						class="btn hover:preset-tonal"
						bind:this={closeButton}
						disabled={stage === 'working'}
						onclick={onclose}>Close</button
					><button
						type="button"
						class="btn preset-filled-brand"
						disabled={blocked || stage === 'working'}
						onclick={generate}>{label}</button
					>
				</div>
			</Dialog.Content></Dialog.Positioner
		></Portal
	>
</Dialog>

<style>
	:global(.export-dialog-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.export-dialog-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.export-dialog) {
		width: 420px;
		max-width: 100%;
		max-height: calc(100dvh - 32px);
		overflow-y: auto;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 12px 36px #0006;
		font:
			12px system-ui,
			sans-serif;
	}
	:global(.export-dialog-heading) {
		padding: 18px 20px;
		border-bottom: 1px solid var(--color-surface-700);
		font-size: 14px;
		font-weight: 600;
	}
	.export-dialog-body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 20px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	dl {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 8px 20px;
	}
	dt,
	.export-help {
		color: var(--color-surface-300);
	}
	.version-warning {
		color: var(--color-warning-300);
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.issue {
		display: flex;
		width: 100%;
		flex-direction: column;
		gap: 3px;
		padding: 9px 12px;
		border: 1px solid var(--color-surface-600);
		border-radius: 4px;
		text-align: left;
		cursor: pointer;
	}
	.issue strong {
		color: var(--color-warning-300);
	}
	.issue.error strong,
	.failure {
		color: var(--color-error-300);
	}
	.issue:hover {
		background: var(--color-surface-800);
	}
	.export-dialog-actions {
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
	button:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
