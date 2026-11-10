<script lang="ts">
	type Props = {
		label: string;
		value: string | number;
		multiline?: boolean;
		rows?: number;
		readonly?: boolean;
		onvaluechange?: (value: string) => void;
	};

	let {
		label,
		value,
		multiline = false,
		rows = 2,
		readonly = true,
		onvaluechange
	}: Props = $props();
</script>

<label class="property-field">
	<span>{label}</span>
	{#if multiline}
		<textarea
			class="textarea"
			{rows}
			{value}
			{readonly}
			oninput={(event) => onvaluechange?.(event.currentTarget.value)}></textarea>
	{:else}
		<input
			class="input"
			{value}
			{readonly}
			oninput={(event) => onvaluechange?.(event.currentTarget.value)}
		/>
	{/if}
</label>

<style>
	.property-field {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
	}
	span {
		color: var(--color-surface-300);
	}
	input,
	textarea {
		width: 100%;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
	}
	textarea {
		resize: none;
	}
	input:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
