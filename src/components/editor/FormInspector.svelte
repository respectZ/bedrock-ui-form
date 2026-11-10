<script lang="ts">
	import {
		Settings2,
		Layers,
		GripVertical,
		Heading,
		MousePointer2,
		TextCursorInput,
		List,
		ToggleLeft,
		SlidersHorizontal
	} from '@lucide/svelte';
	import PropertyField from './PropertyField.svelte';
	import AddElementMenu from './AddElementMenu.svelte';
	import TexturePicker from './TexturePicker.svelte';
	import EmptyState from './EmptyState.svelte';
	import OnClickPicker from './OnClickPicker.svelte';
	import ButtonNotes from './ButtonNotes.svelte';
	import type { Form } from '#lib/model.ts';
	import { messageForm, modalForm, pageOptions, textures as sampleTextures } from './mockup';

	let {
		formType,
		textures = sampleTextures,
		onImportTexture
	}: {
		formType: Form['type'] | null;
		textures?: typeof sampleTextures;
		onImportTexture: (trigger: HTMLElement) => void;
	} = $props();
	let selectedIndex = $state(0);
	let selectedElement = $derived(modalForm.elements[selectedIndex]);

	const actionElements = [
		{ type: 'header', label: 'Destinations' },
		{
			type: 'button',
			label: 'Crystal shop',
			icon: 'textures/items/amethyst_shard.png'
		},
		{ type: 'button', label: 'Back to spawn', icon: undefined }
	] as const;
	let selectedActionIndex = $state(1);
	let selectedActionElement = $derived(actionElements[selectedActionIndex]);

	const elementIcons = {
		input: TextCursorInput,
		dropdown: List,
		toggle: ToggleLeft,
		slider: SlidersHorizontal
	};
	const propertyTitles = {
		input: 'Text Input Properties',
		dropdown: 'Dropdown Properties',
		toggle: 'Toggle Properties',
		slider: 'Slider Properties'
	};

	const formNames = {
		action: 'ActionForm',
		modal: 'ModalForm',
		message: 'MessageForm'
	};
	const formTitles = {
		action: 'Server menu',
		modal: modalForm.title,
		message: messageForm.title
	};
</script>

<aside class="inspector card preset-filled-surface-100-900" aria-label="Form inspector">
	{#if formType}
		<section class="inspector-section" aria-labelledby="form-heading">
			<div class="section-heading">
				<Settings2 size={18} />
				<h2 id="form-heading">Form Properties</h2>
			</div>
			<div class="form-type">
				<span>Type</span><code>{formNames[formType]}</code>
			</div>
			<div class="property-fields">
				<PropertyField label="Title" value={formTitles[formType]} />
				{#if formType === 'action'}
					<PropertyField label="Body" value="Choose a destination." multiline />
				{:else if formType === 'message'}
					<PropertyField label="Body" value={messageForm.body} multiline rows={4} />
				{/if}
			</div>
		</section>

		{#if formType === 'message'}
			<section class="inspector-section" aria-labelledby="buttons-heading">
				<div class="section-heading">
					<MousePointer2 size={18} />
					<h2 id="buttons-heading">Buttons</h2>
					<span class="count">2</span>
				</div>
				<div class="property-fields">
					<PropertyField label="Button 1 text" value={messageForm.btn1} />
					<OnClickPicker buttonLabel="Button 1" pages={pageOptions} />
					<ButtonNotes buttonLabel="Button 1" />
					<PropertyField label="Button 2 text" value={messageForm.btn2} />
					<OnClickPicker buttonLabel="Button 2" pages={pageOptions} />
					<ButtonNotes buttonLabel="Button 2" />
				</div>
			</section>
		{:else}
			<section class="inspector-section" aria-labelledby="elements-heading">
				<div class="section-heading">
					<Layers size={18} />
					<h2 id="elements-heading">Elements</h2>
					<span class="count">
						{formType === 'modal' ? modalForm.elements.length : actionElements.length}
					</span>
					<AddElementMenu {formType} />
				</div>
				<div class="element-list">
					{#if formType === 'modal'}
						{#each modalForm.elements as element, index (element.type)}
							{@const ElementIcon = elementIcons[element.type]}
							<button
								type="button"
								class={index === selectedIndex
									? 'element-row preset-filled-brand'
									: 'element-row hover:preset-tonal'}
								aria-pressed={index === selectedIndex}
								onclick={() => (selectedIndex = index)}
							>
								<GripVertical size={14} class="opacity-60" />
								<ElementIcon size={16} />
								<span class="element-name">{element.label}</span>
								<span class="element-type">{element.type}</span>
							</button>
						{/each}
					{:else}
						{#each actionElements as element, index (element.label)}
							{@const ElementIcon = element.type === 'header' ? Heading : MousePointer2}
							<button
								type="button"
								class={index === selectedActionIndex
									? 'element-row preset-filled-brand'
									: 'element-row hover:preset-tonal'}
								aria-pressed={index === selectedActionIndex}
								onclick={() => (selectedActionIndex = index)}
							>
								<GripVertical
									size={14}
									class={index === selectedActionIndex ? 'opacity-60' : 'muted'}
								/>
								<ElementIcon size={16} />
								<span class="element-name">{element.label}</span>
								<span class="element-type">{element.type}</span>
							</button>
						{/each}
					{/if}
				</div>
			</section>

			<section class="inspector-section" aria-labelledby="element-heading">
				{#if formType === 'modal'}
					{@const SelectedIcon = elementIcons[selectedElement.type]}
					<div class="section-heading">
						<SelectedIcon size={18} />
						<h2 id="element-heading">{propertyTitles[selectedElement.type]}</h2>
					</div>
					<div class="property-fields">
						<PropertyField label="Label" value={selectedElement.label} />
						{#if selectedElement.type === 'input'}
							<PropertyField label="Placeholder" value={selectedElement.placeholderText} />
							<PropertyField label="Default value" value={selectedElement.options.defaultValue} />
						{:else if selectedElement.type === 'dropdown'}
							<PropertyField
								label="Options"
								value={selectedElement.items.join('\n')}
								multiline
								rows={3}
							/>
							<PropertyField
								label="Default option"
								value={selectedElement.items[selectedElement.options.defaultValueIndex]}
							/>
						{:else if selectedElement.type === 'toggle'}
							<PropertyField
								label="Default value"
								value={selectedElement.options.defaultValue ? 'On' : 'Off'}
							/>
						{:else if selectedElement.type === 'slider'}
							<div class="property-pair">
								<PropertyField label="Minimum" value={selectedElement.minimumValue} />
								<PropertyField label="Maximum" value={selectedElement.maximumValue} />
							</div>
							<div class="property-pair">
								<PropertyField label="Default value" value={selectedElement.options.defaultValue} />
								<PropertyField label="Step" value={selectedElement.options.valueStep} />
							</div>
						{/if}
						<PropertyField label="Tooltip" value={selectedElement.options.tooltip} multiline />
					</div>
				{:else}
					{@const SelectedIcon = selectedActionElement.type === 'header' ? Heading : MousePointer2}
					<div class="section-heading">
						<SelectedIcon size={18} />
						<h2 id="element-heading">
							{selectedActionElement.type === 'header' ? 'Header Properties' : 'Button Properties'}
						</h2>
					</div>
					<!-- Keep each panel mounted so switching elements preserves its local drafts. -->
					{#each actionElements as element, index (element.label)}
						<div hidden={index !== selectedActionIndex}>
							<div class="property-fields">
								<PropertyField label="Text" value={element.label} />
								{#if element.type === 'button'}
									<TexturePicker {textures} selectedPath={element.icon} {onImportTexture} />
									<OnClickPicker buttonLabel={element.label} pages={pageOptions} />
									<ButtonNotes buttonLabel={element.label} />
								{/if}
							</div>
						</div>
					{/each}
				{/if}
			</section>
		{/if}
	{:else}
		<div class="inspector-empty">
			<EmptyState title="No page selected">
				{#snippet icon()}<Settings2 size={24} />{/snippet}
			</EmptyState>
		</div>
	{/if}
</aside>

<style>
	.inspector {
		width: 320px;
		min-height: 0;
		flex-shrink: 0;
		overflow-y: auto;
	}
	.inspector-empty {
		display: grid;
		min-height: 100%;
		place-items: center;
	}
	.inspector-section {
		padding: 16px;
	}
	.inspector-section + .inspector-section {
		border-top: 1px solid var(--color-surface-700);
	}
	.section-heading {
		display: flex;
		min-height: 30px;
		align-items: center;
		gap: 8px;
		margin-bottom: 16px;
	}
	h2 {
		font-size: 13px;
		font-weight: 600;
	}
	.count {
		min-width: 19px;
		padding: 1px 5px;
		border-radius: 4px;
		background: var(--color-surface-800);
		color: var(--color-surface-300);
		text-align: center;
		font-size: 11px;
	}
	.form-type {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16px;
		font-size: 12px;
	}
	.form-type > span {
		color: var(--color-surface-300);
	}
	.form-type code {
		border: 1px solid var(--color-surface-700);
		border-radius: 4px;
		padding: 2px 7px;
		font-size: 11px;
	}
	.property-fields {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.property-pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.element-list {
		display: flex;
		flex-direction: column;
		gap: 5px;
	}
	.element-row {
		display: flex;
		min-width: 0;
		min-height: 39px;
		align-items: center;
		gap: 7px;
		border-radius: 5px;
		padding: 8px;
		text-align: left;
	}
	.element-name {
		min-width: 0;
		flex: 1;
		overflow: hidden;
		font-size: 12px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.element-type {
		border: 1px solid currentColor;
		border-radius: 4px;
		padding: 1px 4px;
		font-size: 9px;
		opacity: 0.75;
	}
	.inspector :global(.muted) {
		color: var(--color-surface-400);
	}
	button {
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
	@media (max-width: 1399px) {
		.inspector {
			width: 272px;
		}
		.inspector-section {
			padding: 14px;
		}
		.element-row {
			gap: 5px;
			padding-inline: 6px;
		}
	}
</style>
