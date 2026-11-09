<script lang="ts">
	import Text from './Text.svelte';
	type Props = {
		label?: string;
	};
	let { label = '' }: Props = $props();
</script>

<div class="my-6 text-6xl">
	<Text text={label} />
</div>
