<script lang="ts">
	import { Eye } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import type { ProjectPage } from '#lib/project.ts';
	import {
		transitionMinecraftNavigation,
		type MinecraftNavigationAction,
		type MinecraftNavigationState
	} from '#lib/minecraft-navigation.ts';
	import { validateSlider } from '#lib/slider-validation.ts';
	import { dropdownChoices } from '#lib/form-options.ts';
	import LiveForm from './LiveForm.svelte';
	import EmptyState from './EmptyState.svelte';

	let {
		selectedPage,
		pages,
		textures,
		resetKey,
		mode = $bindable<'edit' | 'preview'>('edit'),
		onselect,
		oneditpage
	}: {
		selectedPage: ProjectPage | null;
		pages: readonly ProjectPage[];
		textures: readonly { path: string; src: string }[];
		resetKey: number;
		mode: 'edit' | 'preview';
		onselect: (id: number) => void;
		oneditpage: (id: string) => void;
	} = $props();
	let navigation = $state<MinecraftNavigationState | null>(null);
	let session = $state(0);
	let notice = $state('');
	let noticeIsError = $state(false);
	let scope = $state<HTMLElement>()!;
	let seenResetKey = -1;
	let textureSources = $derived(new Map(textures.map((texture) => [texture.path, texture.src])));
	let displayedPage = $derived(
		mode === 'preview'
			? (pages.find((page) => page.id === navigation?.pageId) ?? null)
			: selectedPage
	);
	let pageIssue = $derived(displayedPage ? formIssue(displayedPage) : '');

	$effect(() => {
		if (resetKey === seenResetKey) return;
		seenResetKey = resetKey;
		untrack(() => {
			mode = 'edit';
			navigation = null;
			notice = '';
			session++;
		});
	});

	function formIssue(page: ProjectPage) {
		if (page.type === 'action') {
			for (const element of page.draft.actionElements) {
				if (element.type === 'button' && element.icon && !textureSources.get(element.icon))
					return `Missing texture: ${element.name}`;
			}
		}
		if (page.type === 'modal') {
			for (const element of page.draft.modalElements) {
				if (element.type === 'slider' && Object.values(validateSlider(element)).some(Boolean))
					return `Invalid slider values: ${element.name}`;
				if (element.type === 'dropdown') {
					const choices = dropdownChoices(element.items);
					if (
						!choices.length ||
						!choices.some((choice) => choice.index === element.options?.defaultValueIndex)
					)
						return `Choose a valid default option: ${element.name}`;
				}
			}
		}
		return '';
	}

	function beginPreview() {
		if (!selectedPage || formIssue(selectedPage)) return;
		mode = 'preview';
		navigation = { pageId: selectedPage.id, history: [] };
		notice = '';
		noticeIsError = false;
		session++;
	}

	function editPage() {
		const id = displayedPage?.id;
		mode = 'edit';
		navigation = null;
		notice = '';
		session++;
		if (id && id !== selectedPage?.id) oneditpage(id);
	}

	function activate(
		action: MinecraftNavigationAction,
		values?: Record<number, string | number | boolean>
	) {
		if (!navigation) return;
		try {
			const next = transitionMinecraftNavigation(navigation, action);
			if (next && !pages.some((page) => page.id === next.pageId))
				throw new Error('The target page does not exist.');
			navigation = next;
			notice = values
				? `Submitted ${Object.keys(values).length} values${next ? '.' : '. Preview closed.'}`
				: next
					? ''
					: 'Preview closed.';
			noticeIsError = false;
			session++;
		} catch (error) {
			notice = error instanceof Error ? error.message : 'The preview could not open this page.';
			noticeIsError = true;
		}
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (
			mode === 'preview' &&
			event.key === 'Escape' &&
			!event.defaultPrevented &&
			event.target instanceof Node &&
			scope?.contains(event.target)
		) {
			event.preventDefault();
			navigation = null;
			notice = 'Preview closed.';
			session++;
		}
	}}
/>

<section
	class="preview flex min-h-0 flex-1 flex-col overflow-hidden rounded-md"
	aria-labelledby="preview-heading"
	data-preview-mode={mode}
	bind:this={scope}
>
	<div class="preview-toolbar">
		<Eye size={17} />
		<h2 id="preview-heading">Preview</h2>
		{#if selectedPage}<span class="preview-page" title={displayedPage?.name ?? selectedPage.name}
				>{displayedPage?.name ?? selectedPage.name}</span
			>{/if}
		<div class="preview-controls">
			<button type="button" class="preview-mode" aria-pressed={mode === 'edit'} onclick={editPage}
				>Edit</button
			>
			<button
				type="button"
				class="preview-mode"
				aria-pressed={mode === 'preview'}
				aria-label={mode === 'preview' ? 'Restart preview' : 'Start preview'}
				disabled={!selectedPage || (!!pageIssue && mode === 'edit')}
				onclick={beginPreview}>Preview</button
			>
			{#if selectedPage}<span class="preview-scale">100%</span>{/if}
		</div>
	</div>
	{#if notice && displayedPage && !pageIssue}<div
			class="preview-notice"
			role={noticeIsError ? 'alert' : 'status'}
		>
			{notice}
		</div>{/if}
	<div class="preview-canvas grid-bg">
		{#if displayedPage && !pageIssue}
			<div class="preview-form">
				{#key `${displayedPage.id}:${session}:${mode}`}
					<LiveForm
						draft={displayedPage.draft}
						{textureSources}
						{mode}
						{onselect}
						onaction={activate}
					/>
				{/key}
			</div>
		{:else}
			<div
				class="preview-empty"
				role={pageIssue ? 'alert' : mode === 'preview' ? 'status' : undefined}
			>
				<EmptyState
					title={pageIssue ||
						(mode === 'preview' ? notice || 'Preview closed.' : 'No page selected')}
				>
					{#snippet icon()}<Eye size={24} />{/snippet}
				</EmptyState>
			</div>
		{/if}
	</div>
</section>

<style>
	.preview {
		min-width: 600px;
		border: 1px solid var(--color-surface-700);
	}
	.preview-toolbar {
		display: flex;
		min-height: 45px;
		flex-shrink: 0;
		align-items: center;
		gap: 8px;
		padding: 0 16px;
		border-bottom: 1px solid var(--color-surface-700);
		background: var(--color-surface-900);
	}
	h2 {
		font-size: 13px;
		font-weight: 600;
	}
	.preview-page {
		min-width: 0;
		overflow: hidden;
		margin-left: 8px;
		border-left: 1px solid var(--color-surface-700);
		padding-left: 16px;
		color: var(--color-surface-400);
		font-size: 12px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.preview-scale {
		flex-shrink: 0;
		margin-left: auto;
		color: var(--color-surface-400);
		font-size: 11px;
		font-variant-numeric: tabular-nums;
	}
	.preview-canvas {
		display: flex;
		min-height: 0;
		flex: 1;
		overflow: auto;
		padding: 24px;
	}
	.preview-form {
		flex-shrink: 0;
		margin: auto;
	}
	.preview-empty {
		width: 100%;
		margin: auto;
	}
	.grid-bg {
		background-image:
			linear-gradient(to right, #73737320 1px, transparent 1px),
			linear-gradient(to bottom, #73737320 1px, transparent 1px);
		background-size: 20px 20px;
	}
	.preview-controls {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-left: auto;
	}
	.preview-mode {
		padding: 4px 8px;
		border-radius: 4px;
		color: var(--color-surface-300);
		font-size: 11px;
		cursor: pointer;
	}
	.preview-mode[aria-pressed='true'] {
		background: var(--color-surface-700);
		color: var(--color-surface-50);
	}
	.preview-mode:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.preview-mode:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	.preview-notice {
		padding: 8px 16px;
		border-bottom: 1px solid var(--color-surface-700);
		color: var(--color-surface-300);
		font-size: 12px;
	}
</style>
