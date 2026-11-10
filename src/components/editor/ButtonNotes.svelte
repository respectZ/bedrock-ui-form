<script lang="ts">
	let { buttonLabel, value = $bindable('') }: { buttonLabel: string; value?: string } = $props();
</script>

<label class="button-notes">
	<span>Notes</span>
	<textarea
		class="textarea"
		aria-label={`${buttonLabel} notes`}
		bind:value
		rows="4"
		placeholder="Add notes…"></textarea>
</label>

<style>
	.button-notes {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
		font-size: 12px;
	}
	span {
		color: var(--color-surface-300);
	}
	textarea {
		width: 100%;
		min-height: 96px;
		resize: vertical;
		overflow-wrap: anywhere;
		border: 1px solid var(--color-surface-700);
		border-radius: 5px;
		padding: 8px 10px;
		background: var(--color-surface-950);
		font: inherit;
		line-height: 1.5;
	}
	textarea:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
