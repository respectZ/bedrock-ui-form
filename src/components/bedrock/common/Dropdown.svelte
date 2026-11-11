<script lang="ts">
	import { tick } from 'svelte';
	import type { DropdownElement } from '#lib/model.ts';
	import LightButton from './LightButton.svelte';
	import Text from './Text.svelte';
	import Tooltip from './Tooltip.svelte';
	import { dropdownChoices } from '#lib/form-options.ts';

	const IMAGES = {
		OFF: 'textures/ui/dropdown_chevron.png',
		HOVER: 'textures/ui/chevron_white_down.png'
	};

	type Props = Omit<DropdownElement, 'type'> & {
		value?: number;
		onchange?: (value: number) => void;
	};
	let { label, items, options, value, onchange }: Props = $props();
	const uid = $props.id();
	let local = $state<{ initial: number; value: number }>();
	const initial = $derived(options?.defaultValueIndex ?? 0);
	const current = $derived(value ?? (local?.initial === initial ? local.value : initial));
	const choices = $derived(dropdownChoices(items));
	let chevronImg = $state(IMAGES.OFF);
	let open = $state(false);
	let active = $state(0);
	let container: HTMLDivElement;
	let listbox = $state<HTMLDivElement>()!;

	async function show() {
		if (!choices.length) return;
		active = Math.max(
			0,
			choices.findIndex((choice) => choice.index === current)
		);
		open = true;
		await tick();
		listbox?.focus();
	}

	function close(restoreFocus = false) {
		open = false;
		if (restoreFocus) container?.querySelector('button')?.focus();
	}

	function choose(index: number) {
		local = { initial, value: index };
		onchange?.(index);
		close(true);
	}

	function listKeydown(event: KeyboardEvent) {
		switch (event.key) {
			case 'ArrowDown':
				active = (active + 1) % choices.length;
				break;
			case 'ArrowUp':
				active = (active - 1 + choices.length) % choices.length;
				break;
			case 'Home':
				active = 0;
				break;
			case 'End':
				active = choices.length - 1;
				break;
			case 'Enter':
			case ' ':
				choose(choices[active].index);
				break;
			case 'Escape':
				close(true);
				break;
			default:
				return;
		}
		event.preventDefault();
		listbox
			?.querySelector(`[data-index="${choices[active]?.index}"]`)
			?.scrollIntoView({ block: 'nearest' });
	}
</script>

<svelte:window
	onpointerdown={(event) => {
		if (open && event.target instanceof Node && !container?.contains(event.target)) close();
	}}
/>

<div class="flex">
	<Text text={label} class="mb-1 flex-1 truncate text-left"></Text>
	{#if options?.tooltip}
		<Tooltip label={options.tooltip} />
	{/if}
</div>
<div class="relative" bind:this={container}>
	<LightButton
		ariaLabel={label || 'Dropdown'}
		ariaHaspopup="listbox"
		ariaExpanded={open}
		ariaControls={`${uid}-options`}
		onclick={() => (open ? close() : show())}
		onkeydown={(event) => {
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				event.preventDefault();
				void show();
			}
		}}
		onmouseenter={() => (chevronImg = IMAGES.HOVER)}
		onmouseleave={() => (chevronImg = IMAGES.OFF)}
	>
		<div class="mx-5 flex h-full items-center truncate">
			<Text text={items[current] ?? ''} class="flex-1 text-left"></Text>
			<div
				style:background-image={`url("${chevronImg}")`}
				class="h-4 w-4 bg-contain bg-center bg-no-repeat"
			></div>
		</div>
	</LightButton>
	{#if open}
		<div
			bind:this={listbox}
			id={`${uid}-options`}
			role="listbox"
			tabindex="0"
			aria-label={label || 'Dropdown'}
			aria-activedescendant={`${uid}-option-${choices[active]?.index}`}
			class="absolute top-full right-0 left-0 z-50 max-h-64 overflow-y-auto border-2 border-black bg-[#d0d1d4] text-black shadow-lg"
			onkeydown={listKeydown}
			onblur={() => close()}
			onclick={(event) => {
				const option = (event.target as Element).closest<HTMLElement>('[data-index]');
				if (option) choose(Number(option.dataset.index));
			}}
		>
			{#each choices as choice, position (choice.index)}
				<div
					id={`${uid}-option-${choice.index}`}
					role="option"
					aria-selected={current === choice.index}
					data-index={choice.index}
					class="px-5 py-2 {active === position ? 'bg-[#218306] text-white' : ''}"
				>
					<Text text={choice.label} />
				</div>
			{/each}
		</div>
	{/if}
</div>
