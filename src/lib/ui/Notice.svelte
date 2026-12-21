<!-- An inline message across the top of a page: info (brand tint) or error. -->
<script lang="ts">
	import { CircleAlert, Info } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	let { tone = 'info', children, action }: { tone?: 'info' | 'error'; children: Snippet; action?: Snippet } = $props();
</script>

<div class={['ui-notice', tone]} role={tone === 'error' ? 'alert' : 'status'}>
	{#if tone === 'error'}
		<CircleAlert size={18} />
	{:else}
		<Info size={18} />
	{/if}
	<p>{@render children()}</p>
	{@render action?.()}
</div>

<style>
	.ui-notice {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3) var(--s3) var(--s3) var(--s4);
		border-radius: var(--r-md);
		font-size: var(--fs-sm);
	}
	.info {
		background: var(--brand-soft);
		color: var(--text);
	}
	.info > :global(svg) {
		color: var(--brand);
	}
	.error {
		background: var(--danger-soft);
		color: var(--danger);
	}
	p {
		flex: 1;
		min-width: 200px;
	}
</style>
