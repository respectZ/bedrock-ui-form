<script lang="ts">
	import {
		Settings2,
		Layers,
		Plus,
		GripVertical,
		Heading,
		MousePointer2,
		ChevronDown,
		TextCursorInput,
		List,
		ToggleLeft,
		SlidersHorizontal
	} from '@lucide/svelte';
	import PropertyField from './PropertyField.svelte';
	import type { Form } from '#lib/model.ts';
	import { messageForm, modalForm } from './mockup';

	let { formType }: { formType: Form['type'] } = $props();
	let selectedIndex = $state(0);
	let selectedElement = $derived(modalForm.elements[selectedIndex]);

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
				<div class="property-field">
					<span id="button-1-on-click-label"><span class="sr-only">Button 1 </span>On click</span>
					<button type="button" class="texture-picker" aria-labelledby="button-1-on-click-label">
						<span>Back</span>
						<ChevronDown size={15} class="muted" />
					</button>
				</div>
				<PropertyField label="Button 2 text" value={messageForm.btn2} />
				<div class="property-field">
					<span id="button-2-on-click-label"><span class="sr-only">Button 2 </span>On click</span>
					<button type="button" class="texture-picker" aria-labelledby="button-2-on-click-label">
						<span>Back</span>
						<ChevronDown size={15} class="muted" />
					</button>
				</div>
			</div>
		</section>
	{:else}
		<section class="inspector-section" aria-labelledby="elements-heading">
			<div class="section-heading">
				<Layers size={18} />
				<h2 id="elements-heading">Elements</h2>
				<span class="count">{formType === 'modal' ? modalForm.elements.length : 3}</span>
				<button
					type="button"
					class="icon-button btn preset-filled-brand"
					aria-label="Add element"
					title="Add element"><Plus size={17} /></button
				>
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
					<button type="button" class="element-row hover:preset-tonal" aria-pressed="false">
						<GripVertical size={14} class="muted" />
						<Heading size={16} />
						<span class="element-name">Destinations</span>
						<span class="element-type">header</span>
					</button>
					<button type="button" class="element-row preset-filled-brand" aria-pressed="true">
						<GripVertical size={14} class="opacity-60" />
						<MousePointer2 size={16} />
						<span class="element-name">Crystal shop</span>
						<span class="element-type">button</span>
					</button>
					<button type="button" class="element-row hover:preset-tonal" aria-pressed="false">
						<GripVertical size={14} class="muted" />
						<MousePointer2 size={16} />
						<span class="element-name">Back to spawn</span>
						<span class="element-type">button</span>
					</button>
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
				<div class="section-heading">
					<MousePointer2 size={18} />
					<h2 id="element-heading">Button Properties</h2>
				</div>
				<div class="property-fields">
					<PropertyField label="Text" value="Crystal shop" />
					<div class="property-field">
						<span id="icon-label">Icon</span>
						<button
							type="button"
							class="texture-picker"
							aria-labelledby="icon-label selected-texture"
						>
							<img src="/textures/amethyst_shard.png" alt="" width="24" height="24" />
							<span id="selected-texture">Amethyst Shard</span>
							<ChevronDown size={15} class="muted" />
						</button>
						<span class="texture-path truncate" title="textures/items/amethyst_shard.png"
							>textures/items/amethyst_shard.png</span
						>
					</div>
					<div class="property-field">
						<span id="on-click-label">On click</span>
						<button type="button" class="texture-picker" aria-labelledby="on-click-label">
							<span id="selected-on-click">Back</span>
							<ChevronDown size={15} class="muted" />
						</button>
					</div>
				</div>
			{/if}
		</section>
	{/if}
</aside>

<style>
	.inspector {
		width: 320px;
		min-height: 0;
		flex-shrink: 0;
		overflow-y: auto;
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
	.icon-button {
		width: 30px;
		height: 30px;
		margin-left: auto;
		padding: 0;
		border-radius: 5px;
	}
	.form-type {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16px;
		font-size: 12px;
	}
	.form-type > span,
	.property-field > span:first-child {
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
	.property-field {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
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
	.texture-picker {
		display: flex;
		align-items: center;
		gap: 9px;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 9px 10px;
		background: var(--color-surface-950);
		text-align: left;
	}
	.texture-picker span {
		flex: 1;
	}
	.texture-picker img {
		image-rendering: pixelated;
	}
	.texture-path {
		color: var(--color-surface-400);
		font-size: 10px;
		line-height: 1.6;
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
