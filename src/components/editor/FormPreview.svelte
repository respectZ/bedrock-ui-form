<script lang="ts">
	import { Eye } from '@lucide/svelte';
	import Bedrock from '../bedrock';
	import type { Form } from '#lib/model.ts';
	import { messageForm, modalForm } from './mockup';
	import EmptyState from './EmptyState.svelte';

	let {
		formType,
		pageName,
		hasTextures = true
	}: {
		formType: Form['type'] | null;
		pageName: string;
		hasTextures?: boolean;
	} = $props();
</script>

<section
	class="preview flex min-h-0 flex-1 flex-col overflow-hidden rounded-md"
	aria-labelledby="preview-heading"
>
	<div class="preview-toolbar">
		<Eye size={17} />
		<h2 id="preview-heading">Preview</h2>
		{#if formType}
			<span class="preview-page" title={pageName}>{pageName}</span>
			<span class="preview-scale">100%</span>
		{/if}
	</div>
	<div class="preview-canvas grid-bg">
		{#if formType}
			<div class="preview-form">
				{#if formType === 'message'}
					<Bedrock.MessageForm
						title={messageForm.title}
						body={messageForm.body}
						button1={messageForm.btn1}
						button2={messageForm.btn2}
					/>
				{:else if formType === 'modal'}
					<Bedrock.LongForm title={modalForm.title}>
						{#each modalForm.elements as element (element.type)}
							{#if element.type === 'input'}
								<Bedrock.TextInput {...element} />
							{:else if element.type === 'dropdown'}
								<Bedrock.Dropdown {...element} />
							{:else if element.type === 'toggle'}
								<Bedrock.Toggle {...element} />
							{:else if element.type === 'slider'}
								<Bedrock.Slider {...element} />
							{/if}
						{/each}
						<Bedrock.LightButton>
							<div class="flex h-full items-center justify-center text-center">
								<Bedrock.Text text="Submit" class="line-clamp-2" />
							</div>
						</Bedrock.LightButton>
					</Bedrock.LongForm>
				{:else}
					<Bedrock.LongForm title="Server menu" body="Choose a destination.">
						<Bedrock.Header label="Destinations" />
						<Bedrock.LightButton icon={hasTextures ? 'textures/amethyst_shard.png' : undefined}>
							<div class="flex h-full items-center justify-center text-center">
								<Bedrock.Text text="Crystal shop" class="line-clamp-2" />
							</div>
						</Bedrock.LightButton>
						<Bedrock.LightButton>
							<div class="flex h-full items-center justify-center text-center">
								<Bedrock.Text text="Back to spawn" class="line-clamp-2" />
							</div>
						</Bedrock.LightButton>
					</Bedrock.LongForm>
				{/if}
			</div>
		{:else}
			<div class="preview-empty">
				<EmptyState title="No page selected">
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
</style>
