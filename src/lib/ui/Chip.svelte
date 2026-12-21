<!-- A filter or category pill. As a link it marks the current one; as a button it toggles. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	let {
		href,
		selected = false,
		onclick,
		children
	}: { href?: string; selected?: boolean; onclick?: () => void; children: Snippet } = $props();
</script>

{#if href}
	<a {href} class={['ui-chip', selected && 'on']} aria-current={selected ? 'page' : undefined} data-sveltekit-noscroll
		>{@render children()}</a
	>
{:else}
	<button type="button" class={['ui-chip', selected && 'on']} aria-pressed={selected} {onclick}>
		{@render children()}
	</button>
{/if}

<style>
	.ui-chip {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 6px;
		height: 36px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		background: var(--surface);
		color: var(--text-2);
		font: 550 var(--fs-xs) / 1 var(--font);
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out),
			border-color var(--t-fast) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.ui-chip:hover {
		border-color: var(--border-strong);
		color: var(--text);
	}
	.ui-chip:active {
		transform: scale(0.96);
	}
	.on,
	.on:hover {
		border-color: var(--text);
		background: var(--text);
		color: var(--surface);
	}
</style>
