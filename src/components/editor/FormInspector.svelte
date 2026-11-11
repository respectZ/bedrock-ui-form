<script lang="ts">
	import {
		Settings2,
		Layers,
		Heading,
		MousePointer2,
		TextCursorInput,
		List,
		ToggleLeft,
		SlidersHorizontal,
		Type,
		Minus
	} from '@lucide/svelte';
	import { tick } from 'svelte';
	import ElementList from './ElementList.svelte';
	import PropertyField from './PropertyField.svelte';
	import PropertySwitch from './PropertySwitch.svelte';
	import SliderProperties from './SliderProperties.svelte';
	import AddElementMenu from './AddElementMenu.svelte';
	import TexturePicker from './TexturePicker.svelte';
	import EmptyState from './EmptyState.svelte';
	import OnClickPicker from './OnClickPicker.svelte';
	import ButtonNotes from './ButtonNotes.svelte';
	import type { DropdownElement, Form } from '#lib/model.ts';
	import { messageForm, modalForm, textures as sampleTextures } from './mockup';
	import {
		createActionElement,
		createModalElement,
		elementLabels,
		type ActionElementDraft,
		type ModalElementDraft,
		type ElementType
	} from './element-drafts';

	let {
		formType,
		pages,
		textures = sampleTextures,
		onImportTexture
	}: {
		formType: Form['type'] | null;
		pages: readonly { value: string; label: string }[];
		textures?: typeof sampleTextures;
		onImportTexture: (trigger: HTMLElement) => void;
	} = $props();
	let nextElementId = 0;
	let inspectorElement: HTMLElement;
	let formDrafts = $state({
		action: { title: 'Server menu', body: 'Choose a destination.' },
		modal: { title: modalForm.title },
		message: {
			title: messageForm.title,
			body: messageForm.body,
			btn1: messageForm.btn1,
			btn2: messageForm.btn2
		}
	});
	let modalElements = $state<ModalElementDraft[]>(
		modalForm.elements.map((element) => {
			const draft = {
				...structuredClone(element),
				id: nextElementId++,
				name: element.label
			};
			if (draft.type !== 'slider') return draft;
			return {
				...draft,
				minimumValue: String(draft.minimumValue),
				maximumValue: String(draft.maximumValue),
				options: {
					defaultValue: String(draft.options?.defaultValue ?? draft.minimumValue),
					valueStep: String(draft.options?.valueStep ?? 1),
					tooltip: draft.options?.tooltip ?? ''
				}
			};
		})
	);
	let selectedIndex = $state(0);
	let selectedElement = $derived(modalElements[selectedIndex]);

	let actionElements = $state<ActionElementDraft[]>([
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
	let activeElement = $derived(formType === 'modal' ? selectedElement : selectedActionElement);

	function updateDropdownOptions(element: DropdownElement, text: string) {
		const previousIndex = element.options?.defaultValueIndex;
		const selectedItem = previousIndex === undefined ? undefined : element.items[previousIndex];
		let occurrence = 0;
		for (let index = 0; index < (previousIndex ?? 0); index++) {
			if (element.items[index] === selectedItem) occurrence += 1;
		}

		element.items = text === '' ? [] : text.split('\n');
		if (!element.options || previousIndex === undefined) return;

		// Keep duplicate labels distinct by their occurrence, rather than their old line index.
		let nextIndex: number | undefined;
		if (selectedItem?.trim()) {
			for (let index = 0; index < element.items.length; index++) {
				if (element.items[index] !== selectedItem) continue;
				if (occurrence === 0) {
					nextIndex = index;
					break;
				}
				occurrence -= 1;
			}
		}
		element.options.defaultValueIndex = nextIndex;
	}

	function availableName(base: string, elements: readonly { name: string }[]) {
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
			inspectorElement.querySelector<HTMLButtonElement>('.element-row[aria-pressed="true"]') ??
			inspectorElement.querySelector<HTMLButtonElement>('[aria-label="Add element"]');
		target?.focus();
	}

	async function addElement(type: ElementType) {
		if (
			formType === 'action' &&
			(type === 'button' || type === 'label' || type === 'header' || type === 'divider')
		) {
			const name = availableName(elementLabels[type], actionElements);
			actionElements.push(createActionElement(type, nextElementId++, name));
			selectedActionIndex = actionElements.length - 1;
		} else if (formType === 'modal' && type !== 'button') {
			const name = availableName(elementLabels[type], modalElements);
			modalElements.push(createModalElement(type, nextElementId++, name));
			selectedIndex = modalElements.length - 1;
		} else {
			return;
		}
		await focusSelection();
		inspectorElement
			.querySelector<HTMLElement>('section[aria-labelledby="element-heading"]')
			?.scrollIntoView({ block: 'nearest' });
	}

	async function duplicateElement(index: number) {
		if (formType === 'modal') {
			const copy = $state.snapshot(modalElements[index]);
			copy.id = nextElementId++;
			copy.name = availableName(`${copy.name} copy`, modalElements);
			modalElements.splice(index + 1, 0, copy);
			selectedIndex = index + 1;
		} else if (formType === 'action') {
			const copy = $state.snapshot(actionElements[index]);
			copy.id = nextElementId++;
			copy.name = availableName(`${copy.name} copy`, actionElements);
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

	function selectElement(index: number) {
		if (formType === 'modal') selectedIndex = index;
		else selectedActionIndex = index;
	}

	function moveInList<T extends { id: number }>(
		elements: T[],
		from: number,
		to: number,
		selection: number
	) {
		const selectedId = elements[selection]?.id;
		const [moved] = elements.splice(from, 1);
		elements.splice(to, 0, moved);
		return elements.findIndex((element) => element.id === selectedId);
	}

	function reorderElements(from: number, to: number) {
		if (formType === 'modal') {
			selectedIndex = moveInList(modalElements, from, to, selectedIndex);
		} else if (formType === 'action') {
			selectedActionIndex = moveInList(actionElements, from, to, selectedActionIndex);
		}
	}

	const elementIcons = {
		button: MousePointer2,
		label: Type,
		header: Heading,
		divider: Minus,
		input: TextCursorInput,
		dropdown: List,
		toggle: ToggleLeft,
		slider: SlidersHorizontal
	};
	const propertyTitles = {
		button: 'Button Properties',
		label: 'Label Properties',
		header: 'Header Properties',
		divider: 'Divider Properties',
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
</script>

<aside
	class="inspector card preset-filled-surface-100-900"
	aria-label="Form inspector"
	bind:this={inspectorElement}
>
	{#if formType}
		{@const formDraft = formDrafts[formType]}
		<section class="inspector-section" aria-labelledby="form-heading">
			<div class="section-heading">
				<Settings2 size={18} />
				<h2 id="form-heading">Form Properties</h2>
			</div>
			<div class="form-type">
				<span>Type</span><code>{formNames[formType]}</code>
			</div>
			<div class="property-fields">
				<PropertyField
					label="Title"
					value={formDraft.title}
					readonly={false}
					onvaluechange={(value) => (formDraft.title = value)}
				/>
				{#if formType === 'action'}
					<PropertyField
						label="Body"
						value={formDrafts.action.body}
						multiline
						readonly={false}
						onvaluechange={(value) => (formDrafts.action.body = value)}
					/>
				{:else if formType === 'message'}
					<PropertyField
						label="Body"
						value={formDrafts.message.body}
						multiline
						rows={4}
						readonly={false}
						onvaluechange={(value) => (formDrafts.message.body = value)}
					/>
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
					<PropertyField
						label="Button 1 text"
						value={formDrafts.message.btn1}
						readonly={false}
						onvaluechange={(value) => (formDrafts.message.btn1 = value)}
					/>
					<OnClickPicker buttonLabel="Button 1" {pages} />
					<ButtonNotes buttonLabel="Button 1" />
					<PropertyField
						label="Button 2 text"
						value={formDrafts.message.btn2}
						readonly={false}
						onvaluechange={(value) => (formDrafts.message.btn2 = value)}
					/>
					<OnClickPicker buttonLabel="Button 2" {pages} />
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
					<AddElementMenu {formType} onadd={addElement} />
				</div>
				<ElementList
					elements={formType === 'modal' ? modalElements : actionElements}
					selectedId={activeElement?.id}
					icons={elementIcons}
					onselect={selectElement}
					onduplicate={duplicateElement}
					ondelete={deleteElement}
					onreorder={reorderElements}
				/>
			</section>

			{#if activeElement}
				{@const element = activeElement}
				{@const SelectedIcon = elementIcons[element.type]}
				{#key element.id}
					<section class="inspector-section" aria-labelledby="element-heading">
						<div class="section-heading">
							<SelectedIcon size={18} />
							<h2 id="element-heading">{propertyTitles[element.type]}</h2>
						</div>
						{#if element.type === 'divider'}
							<EmptyState title="No configurable properties" />
						{:else}
							<div class="property-fields">
								<PropertyField
									label={element.type === 'button' ||
									element.type === 'header' ||
									element.type === 'label'
										? 'Text'
										: 'Label'}
									value={element.label}
									readonly={false}
									onvaluechange={(value) => {
										element.label = value;
										element.name = value.trim() ? value : elementLabels[element.type];
									}}
								/>
								{#if element.type === 'button'}
									<TexturePicker {textures} selectedPath={element.icon} {onImportTexture} />
									<OnClickPicker
										buttonLabel={element.name}
										{pages}
										bind:action={element.action}
										bind:targetPage={element.targetPage}
									/>
									<ButtonNotes buttonLabel={element.name} bind:value={element.notes} />
								{:else if element.type === 'input'}
									<PropertyField
										label="Placeholder"
										value={element.placeholderText}
										readonly={false}
										onvaluechange={(value) => (element.placeholderText = value)}
									/>
									<PropertyField
										label="Default value"
										value={element.options?.defaultValue ?? ''}
										readonly={false}
										onvaluechange={(value) => {
											element.options ??= {};
											element.options.defaultValue = value;
										}}
									/>
								{:else if element.type === 'dropdown'}
									<PropertyField
										label="Options"
										value={element.items.join('\n')}
										multiline
										rows={3}
										readonly={false}
										onvaluechange={(value) => updateDropdownOptions(element, value)}
									/>
									<label class="dropdown-default">
										<span>Default option</span>
										<select
											class="select"
											bind:value={
												() => element.options?.defaultValueIndex ?? '',
												(value) => {
													element.options ??= {};
													element.options.defaultValueIndex = value === '' ? undefined : value;
												}
											}
										>
											<option value="" disabled>Select a default</option>
											{#each element.items as item, index (index)}
												{#if item.trim()}
													<option value={index}>{item}</option>
												{/if}
											{/each}
										</select>
									</label>
								{:else if element.type === 'toggle'}
									<PropertySwitch
										label="Default value"
										checked={element.options?.defaultValue ?? false}
										oncheckedchange={(checked) => {
											element.options ??= {};
											element.options.defaultValue = checked;
										}}
									/>
								{:else if element.type === 'slider'}
									<SliderProperties
										{element}
										onvaluechange={(field, value) => {
											if (field === 'minimumValue' || field === 'maximumValue')
												element[field] = value;
											else element.options[field] = value;
										}}
									/>
								{/if}
								{#if element.type === 'input' || element.type === 'dropdown' || element.type === 'toggle'}
									<PropertyField
										label="Tooltip"
										value={element.options?.tooltip ?? ''}
										multiline
										readonly={false}
										onvaluechange={(value) => {
											element.options ??= {};
											element.options.tooltip = value;
										}}
									/>
								{/if}
							</div>
						{/if}
					</section>
				{/key}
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
	.dropdown-default {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
	}
	.dropdown-default > span {
		color: var(--color-surface-300);
	}
	.dropdown-default select {
		width: 100%;
		min-width: 0;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 30px 8px 10px;
		background: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
		text-overflow: ellipsis;
		cursor: pointer;
	}
	.dropdown-default select:focus-visible {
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
	}
</style>
