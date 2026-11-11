<script lang="ts">
	import { Portal, Tooltip } from '@skeletonlabs/skeleton-svelte';
	import Text from './Text.svelte';

	const srcImg = 'textures/ui/infobulb.png';
	type Props = {
		label: string;
		class?: string;
	};
	let { label, class: className }: Props = $props();
</script>

<div class="flex items-center justify-center">
	<Tooltip positioning={{ placement: 'top' }}>
		<Tooltip.Trigger aria-label={label}>
			<div
				style:background-image={`url(${srcImg})`}
				class="h-4 w-4 items-center justify-center bg-contain bg-center bg-no-repeat {className}"
			></div>
		</Tooltip.Trigger>
		<Portal>
			<Tooltip.Positioner>
				<Tooltip.Content class="card preset-filled-surface-950-50 p-2">
					<div class="tooltip-content">
						<Text text={label} />
					</div>
					<Tooltip.Arrow
						class="[--arrow-background:var(--color-surface-950-50)] [--arrow-size:--spacing(2)]"
					>
						<Tooltip.ArrowTip />
					</Tooltip.Arrow>
				</Tooltip.Content>
			</Tooltip.Positioner>
		</Portal>
	</Tooltip>
</div>

<style>
	.tooltip-content {
		font-family: 'Mojangles', sans-serif;
	}
</style>
