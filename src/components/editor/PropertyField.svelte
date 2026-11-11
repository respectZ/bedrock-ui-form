<script lang="ts">
	type Props = {
		label: string;
		value: string | number;
		multiline?: boolean;
		rows?: number;
		readonly?: boolean;
		inputmode?: 'decimal';
		error?: string;
		onvaluechange?: (value: string) => void;
	};

	let {
		label,
		value,
		multiline = false,
		rows = 2,
		readonly = true,
		inputmode,
		error = '',
		onvaluechange
	}: Props = $props();
	const id = $props.id();
	const labelId = `${id}-label`;
	const errorId = `${id}-error`;
</script>

<label class="property-field">
	<span id={labelId}>{label}</span>
	{#if multiline}
		<textarea
			class="textarea"
			{rows}
			{value}
			{readonly}
			aria-labelledby={labelId}
			aria-invalid={error ? true : undefined}
			aria-describedby={error ? errorId : undefined}
			oninput={(event) => onvaluechange?.(event.currentTarget.value)}></textarea>
	{:else}
		<input
			class="input"
			{value}
			{readonly}
			{inputmode}
			aria-labelledby={labelId}
			aria-invalid={error ? true : undefined}
			aria-describedby={error ? errorId : undefined}
			oninput={(event) => onvaluechange?.(event.currentTarget.value)}
		/>
	{/if}
	{#if error}
		<span class="field-error" id={errorId}>{error}</span>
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
	input[aria-invalid='true'],
	textarea[aria-invalid='true'] {
		border-color: var(--color-error-400);
	}
	.field-error {
		color: var(--color-error-400);
		line-height: 1.4;
	}
	input:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
