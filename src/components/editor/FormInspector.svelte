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
	import type { DropdownElement } from '#lib/model.ts';
	import { textures as sampleTextures } from './mockup';
	import type { PageDraft } from './page-drafts';
	import {
		createActionElement,
		createModalElement,
		elementLabels,
		type ElementType
	} from './element-drafts';

	let {
		draft = $bindable(null),
		selectedIndex = $bindable(0),
		disabled = false,
		pages,
		textures = sampleTextures,
		onImportTexture
	}: {
		draft: PageDraft | null;
		selectedIndex: number;
		disabled?: boolean;
		pages: readonly { value: string; label: string }[];
		textures?: typeof sampleTextures;
		onImportTexture: (trigger: HTMLElement) => void;
	} = $props();
	let inspectorElement: HTMLElement;
	let formType = $derived(draft?.type ?? null);
	let modalElements = $derived(draft?.modalElements ?? []);
	let actionElements = $derived(draft?.actionElements ?? []);
	let selectedElement = $derived(draft ? modalElements[selectedIndex] : undefined);
	let selectedActionElement = $derived(draft ? actionElements[selectedIndex] : undefined);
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
		if (!draft) return;
		if (
			formType === 'action' &&
			(type === 'button' || type === 'label' || type === 'header' || type === 'divider')
		) {
			const name = availableName(elementLabels[type], actionElements);
			actionElements.push(createActionElement(type, draft.nextElementId++, name));
			selectedIndex = actionElements.length - 1;
		} else if (formType === 'modal' && type !== 'button') {
			const name = availableName(elementLabels[type], modalElements);
			modalElements.push(createModalElement(type, draft.nextElementId++, name));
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
		if (!draft) return;
		if (formType === 'modal') {
			const copy = $state.snapshot(modalElements[index]);
			copy.id = draft.nextElementId++;
			copy.name = availableName(`${copy.name} copy`, modalElements);
			modalElements.splice(index + 1, 0, copy);
			selectedIndex = index + 1;
		} else if (formType === 'action') {
			const copy = $state.snapshot(actionElements[index]);
			copy.id = draft.nextElementId++;
			copy.name = availableName(`${copy.name} copy`, actionElements);
			actionElements.splice(index + 1, 0, copy);
			selectedIndex = index + 1;
		}
		await focusSelection();
	}

	async function deleteElement(index: number) {
		if (!draft) return;
		if (formType === 'modal') {
			modalElements.splice(index, 1);
			if (index < selectedIndex) selectedIndex -= 1;
			else if (index === selectedIndex) selectedIndex = Math.min(index, modalElements.length - 1);
		} else if (formType === 'action') {
			actionElements.splice(index, 1);
			if (index < selectedIndex) selectedIndex -= 1;
			else if (index === selectedIndex) {
				selectedIndex = Math.min(index, actionElements.length - 1);
			}
		}
		await focusSelection();
	}

	function selectElement(index: number) {
		if (draft) selectedIndex = index;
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
		if (!draft) return;
		if (formType === 'modal') {
			selectedIndex = moveInList(modalElements, from, to, selectedIndex);
		} else if (formType === 'action') {
			selectedIndex = moveInList(actionElements, from, to, selectedIndex);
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
	inert={disabled}
	bind:this={inspectorElement}
>
	{#if formType && draft}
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
					value={draft.title}
					readonly={false}
					onvaluechange={(value) => (draft.title = value)}
				/>
				{#if formType === 'action'}
					<PropertyField
						label="Body"
						value={draft.body}
						multiline
						readonly={false}
						onvaluechange={(value) => (draft.body = value)}
					/>
				{:else if formType === 'message'}
					<PropertyField
						label="Body"
						value={draft.body}
						multiline
						rows={4}
						readonly={false}
						onvaluechange={(value) => (draft.body = value)}
					/>
				{/if}
				{#if formType === 'modal'}
					<PropertyField
						label="Submit button text"
						value={draft.submitLabel}
						readonly={false}
						onvaluechange={(value) => (draft.submitLabel = value)}
					/>
					<OnClickPicker
						buttonLabel="Submit"
						{pages}
						bind:action={draft.submit.action}
						bind:targetPage={draft.submit.targetPage}
					/>
					<ButtonNotes buttonLabel="Submit" bind:value={draft.submit.notes} />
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
						value={draft.button1.text}
						readonly={false}
						onvaluechange={(value) => (draft.button1.text = value)}
					/>
					<OnClickPicker
						buttonLabel="Button 1"
						{pages}
						bind:action={draft.button1.action}
						bind:targetPage={draft.button1.targetPage}
					/>
					<ButtonNotes buttonLabel="Button 1" bind:value={draft.button1.notes} />
					<PropertyField
						label="Button 2 text"
						value={draft.button2.text}
						readonly={false}
						onvaluechange={(value) => (draft.button2.text = value)}
					/>
					<OnClickPicker
						buttonLabel="Button 2"
						{pages}
						bind:action={draft.button2.action}
						bind:targetPage={draft.button2.targetPage}
					/>
					<ButtonNotes buttonLabel="Button 2" bind:value={draft.button2.notes} />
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
									<TexturePicker
										{textures}
										selectedPath={element.icon}
										onselect={(path) => (element.icon = path)}
										{onImportTexture}
									/>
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
											aria-label="Default option"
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
