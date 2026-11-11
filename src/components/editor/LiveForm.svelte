<script lang="ts">
	import { untrack } from 'svelte';
	import Bedrock from '../bedrock';
	import PreviewElement from './PreviewElement.svelte';
	import type { PageDraft } from './page-drafts';
	import type { ModalElementDraft } from './element-drafts';

	type Value = string | number | boolean;
	type Action = { action: 'No action' | 'Back' | 'Open page'; targetPage: string };
	type Props = {
		draft: PageDraft;
		textureSources: ReadonlyMap<string, string>;
		mode: 'edit' | 'preview';
		onselect: (elementId: number) => void;
		onaction: (action: Action, values?: Record<number, Value>) => void;
	};
	let { draft, textureSources, mode, onselect, onaction }: Props = $props();
	let overrides = $state<Record<number, { initial: Value; value: Value }>>({});

	function defaultValue(element: ModalElementDraft): Value | undefined {
		switch (element.type) {
			case 'input':
				return element.options?.defaultValue ?? '';
			case 'dropdown':
				return element.options?.defaultValueIndex ?? 0;
			case 'toggle':
				return element.options?.defaultValue ?? false;
			case 'slider':
				return Number(element.options.defaultValue);
			default:
				return undefined;
		}
	}

	const defaults = $derived.by(() => {
		const values: Record<number, Value> = {};
		for (const element of draft.modalElements) {
			const value = defaultValue(element);
			if (value !== undefined) values[element.id] = value;
		}
		return values;
	});
	const values = $derived.by(() => {
		const result = { ...defaults };
		if (mode === 'preview') {
			for (const [id, override] of Object.entries(overrides)) {
				const key = Number(id);
				if (defaults[key] === override.initial) result[key] = override.value;
			}
		}
		return result;
	});

	// Discard stale overrides so changing a default away and back cannot revive old input.
	$effect(() => {
		const nextDefaults = defaults;
		untrack(() => {
			for (const [id, override] of Object.entries(overrides)) {
				if (nextDefaults[Number(id)] !== override.initial) delete overrides[Number(id)];
			}
		});
	});

	function change(id: number, value: Value) {
		if (mode === 'preview') overrides[id] = { initial: defaults[id], value };
	}

	function activate(action: Action, selection: number, submittedValues?: Record<number, Value>) {
		if (mode === 'edit') onselect(selection);
		else onaction({ action: action.action, targetPage: action.targetPage }, submittedValues);
	}
</script>

{#if draft.type === 'message'}
	<Bedrock.MessageForm
		title={draft.title}
		body={draft.body}
		button1={draft.button1.text}
		button2={draft.button2.text}
		onbutton1={() => activate(draft.button1, -1)}
		onbutton2={() => activate(draft.button2, -2)}
	/>
{:else}
	<Bedrock.LongForm title={draft.title} body={draft.body}>
		{#if draft.type === 'action'}
			{#each draft.actionElements as element (element.id)}
				<PreviewElement {mode} id={element.id} name={element.name} {onselect}>
					<div class="flex flex-col gap-y-2" inert={mode === 'edit'}>
						{#if element.type === 'header'}
							<Bedrock.Header label={element.label} />
						{:else if element.type === 'label'}
							<Bedrock.Text text={element.label} />
						{:else if element.type === 'divider'}
							<Bedrock.Divider />
						{:else if element.type === 'button'}
							<Bedrock.LightButton
								icon={element.icon ? textureSources.get(element.icon) : undefined}
								onclick={() => activate(element, element.id)}
							>
								<div class="flex h-full items-center justify-center text-center">
									<Bedrock.Text text={element.label} class="line-clamp-2" />
								</div>
							</Bedrock.LightButton>
						{/if}
					</div>
				</PreviewElement>
			{/each}
		{:else}
			{#each draft.modalElements as element (element.id)}
				<PreviewElement {mode} id={element.id} name={element.name} {onselect}>
					<div class="flex flex-col gap-y-2" inert={mode === 'edit'}>
						{#if element.type === 'input'}
							<Bedrock.TextInput
								{...element}
								value={String(values[element.id])}
								onchange={(value) => change(element.id, value)}
							/>
						{:else if element.type === 'dropdown'}
							<Bedrock.Dropdown
								{...element}
								value={Number(values[element.id])}
								onchange={(value) => change(element.id, value)}
							/>
						{:else if element.type === 'toggle'}
							<Bedrock.Toggle
								{...element}
								value={Boolean(values[element.id])}
								onchange={(value) => change(element.id, value)}
							/>
						{:else if element.type === 'slider'}
							<Bedrock.Slider
								label={element.label}
								minimumValue={Number(element.minimumValue)}
								maximumValue={Number(element.maximumValue)}
								options={{
									defaultValue: Number(element.options.defaultValue),
									valueStep: Number(element.options.valueStep),
									tooltip: element.options.tooltip
								}}
								value={Number(values[element.id])}
								onchange={(value) => change(element.id, value)}
							/>
						{:else if element.type === 'header'}
							<Bedrock.Header label={element.label} />
						{:else if element.type === 'label'}
							<Bedrock.Text text={element.label} />
						{:else if element.type === 'divider'}
							<Bedrock.Divider />
						{/if}
					</div>
				</PreviewElement>
			{/each}
			<Bedrock.LightButton onclick={() => activate(draft.submit, -1, { ...values })}>
				<div class="flex h-full items-center justify-center text-center">
					<Bedrock.Text text={draft.submitLabel} class="line-clamp-2" />
				</div>
			</Bedrock.LightButton>
		{/if}
	</Bedrock.LongForm>
{/if}
