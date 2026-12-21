<!-- A count or a short status pill. Renders nothing for a zero count. The count bounces when it changes. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		tone = 'signal',
		count,
		label,
		children
	}: {
		tone?: 'signal' | 'heather' | 'soft' | 'neutral' | 'success';
		count?: number;
		label?: string;
		children?: Snippet;
	} = $props();
</script>

{#if children || count}
	{#key count}
		<span class={['ui-badge', tone]} aria-label={label}>
			{#if children}
				{@render children()}
			{:else}
				{count! > 99 ? '99+' : count}
			{/if}
		</span>
	{/key}
{/if}

<style>
	.ui-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 20px;
		height: 20px;
		padding: 0 6px;
		border-radius: var(--r-pill);
		font: 650 12px / 1 var(--font);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		animation: pop var(--t-slow) var(--ease-spring);
	}
	.signal {
		background: var(--signal);
		color: var(--on-signal);
	}
	.heather {
		background: var(--heather);
		color: var(--surface);
	}
	.soft {
		background: var(--brand-soft);
		color: var(--brand);
	}
	.neutral {
		background: var(--surface-2);
		color: var(--text-2);
	}
	.success {
		background: color-mix(in srgb, var(--success) 16%, transparent);
		color: var(--success);
	}
</style>
