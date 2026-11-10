<script lang="ts">
	import {
		Settings2,
		Layers,
		Heading,
		MousePointer2,
		TextCursorInput,
		List,
		ToggleLeft,
		SlidersHorizontal
	} from '@lucide/svelte';
	import { tick } from 'svelte';
	import ElementRow from './ElementRow.svelte';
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
	let nextElementId = 0;
	let inspectorElement: HTMLElement;
	let elementList = $state<HTMLDivElement>();
	let modalElements = $state(
		modalForm.elements.map((element) => ({
			...structuredClone(element),
			id: nextElementId++,
			name: element.label
		}))
	);
	let selectedIndex = $state(0);
	let selectedElement = $derived(modalElements[selectedIndex]);

	type ActionElement = {
		id: number;
		name: string;
		label: string;
	} & (
		| { type: 'header' }
		| {
				type: 'button';
				icon?: string;
				action: 'No action' | 'Back' | 'Open page';
				targetPage: string;
				notes: string;
		  }
	);
	let actionElements = $state<ActionElement[]>([
		{ id: nextElementId++, name: 'Destinations', type: 'header', label: 'Destinations' },
		{
			id: nextElementId++,
			name: 'Crystal shop',
			type: 'button',
			label: 'Crystal shop',
			icon: 'textures/items/amethyst_shard.png',
			action: 'Back',
			targetPage: '',
			notes: ''
		},
		{
			id: nextElementId++,
			name: 'Back to spawn',
			type: 'button',
			label: 'Back to spawn',
			action: 'Back',
			targetPage: '',
			notes: ''
		}
	]);
	let selectedActionIndex = $state(1);
	let selectedActionElement = $derived(actionElements[selectedActionIndex]);

	function copyName(name: string, elements: readonly { name: string }[]) {
		const base = `${name} copy`;
		let candidate = base;
		let suffix = 2;
		while (elements.some((element) => element.name === candidate)) {
			candidate = `${base} ${suffix++}`;
		}
		return candidate;
	}

	async function focusSelection() {
		await tick();
		const target =
			elementList?.querySelector<HTMLButtonElement>('.element-row[aria-pressed="true"]') ??
			inspectorElement.querySelector<HTMLButtonElement>('[aria-label="Add element"]');
		target?.focus();
	}

	async function duplicateElement(index: number) {
		if (formType === 'modal') {
			const copy = $state.snapshot(modalElements[index]);
			copy.id = nextElementId++;
			copy.name = copyName(copy.name, modalElements);
			modalElements.splice(index + 1, 0, copy);
			selectedIndex = index + 1;
		} else if (formType === 'action') {
			const copy = $state.snapshot(actionElements[index]);
			copy.id = nextElementId++;
			copy.name = copyName(copy.name, actionElements);
			actionElements.splice(index + 1, 0, copy);
			selectedActionIndex = index + 1;
		}
		await focusSelection();
	}

	async function deleteElement(index: number) {
		if (formType === 'modal') {
			modalElements.splice(index, 1);
			if (index < selectedIndex) selectedIndex -= 1;
			else if (index === selectedIndex) selectedIndex = Math.min(index, modalElements.length - 1);
		} else if (formType === 'action') {
			actionElements.splice(index, 1);
			if (index < selectedActionIndex) selectedActionIndex -= 1;
			else if (index === selectedActionIndex) {
				selectedActionIndex = Math.min(index, actionElements.length - 1);
			}
		}
		await focusSelection();
	}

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

<aside
	class="inspector card preset-filled-surface-100-900"
	aria-label="Form inspector"
	bind:this={inspectorElement}
>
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
						{formType === 'modal' ? modalElements.length : actionElements.length}
					</span>
					<AddElementMenu {formType} />
				</div>
				<div class="element-list" bind:this={elementList}>
					{#if formType === 'modal'}
						{#each modalElements as element, index (element.id)}
							<ElementRow
								name={element.name}
								type={element.type}
								icon={elementIcons[element.type]}
								selected={index === selectedIndex}
								onselect={() => (selectedIndex = index)}
								onduplicate={() => duplicateElement(index)}
								ondelete={() => deleteElement(index)}
							/>
						{/each}
					{:else}
						{#each actionElements as element, index (element.id)}
							<ElementRow
								name={element.name}
								type={element.type}
								icon={element.type === 'header' ? Heading : MousePointer2}
								selected={index === selectedActionIndex}
								onselect={() => (selectedActionIndex = index)}
								onduplicate={() => duplicateElement(index)}
								ondelete={() => deleteElement(index)}
							/>
						{/each}
					{/if}
					{#if (formType === 'modal' ? modalElements.length : actionElements.length) === 0}
						<EmptyState title="No elements yet">
							{#snippet icon()}<Layers size={24} />{/snippet}
						</EmptyState>
					{/if}
				</div>
			</section>

			{#if formType === 'modal' ? selectedElement : selectedActionElement}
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
									<PropertyField
										label="Default value"
										value={selectedElement.options.defaultValue}
									/>
									<PropertyField label="Step" value={selectedElement.options.valueStep} />
								</div>
							{/if}
							<PropertyField label="Tooltip" value={selectedElement.options.tooltip} multiline />
						</div>
					{:else}
						{@const SelectedIcon =
							selectedActionElement.type === 'header' ? Heading : MousePointer2}
						<div class="section-heading">
							<SelectedIcon size={18} />
							<h2 id="element-heading">
								{selectedActionElement.type === 'header'
									? 'Header Properties'
									: 'Button Properties'}
							</h2>
						</div>
						<!-- Keep each panel mounted so switching elements preserves its local drafts. -->
						{#each actionElements as element, index (element.id)}
							<div hidden={index !== selectedActionIndex}>
								<div class="property-fields">
									<PropertyField label="Text" value={element.label} />
									{#if element.type === 'button'}
										<TexturePicker {textures} selectedPath={element.icon} {onImportTexture} />
										<OnClickPicker
											buttonLabel={element.name}
											pages={pageOptions}
											bind:action={element.action}
											bind:targetPage={element.targetPage}
										/>
										<ButtonNotes buttonLabel={element.name} bind:value={element.notes} />
									{/if}
								</div>
							</div>
						{/each}
					{/if}
				</section>
			{/if}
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
	@media (max-width: 1399px) {
		.inspector {
			width: 272px;
		}
		.inspector-section {
			padding: 14px;
		}
	}
</style>
