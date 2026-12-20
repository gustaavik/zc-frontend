<!-- A "⋮" button (or your own `trigger` content) with a dropdown. Children are the items: use <button role="menuitem">. Closes on pick, Escape or outside click. -->
<script lang="ts">
	import { EllipsisVertical } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let { label, trigger, children }: { label: string; trigger?: Snippet; children: Snippet } = $props();
	let open = $state(false);
	let el: HTMLDivElement;
</script>

<svelte:window
	onclick={(e) => open && !el.contains(e.target as Node) && (open = false)}
	onkeydown={(e) => e.key === 'Escape' && (open = false)}
/>

<div class="menu-wrap" bind:this={el}>
	<button
		class={['btn ghost', !trigger && 'icon round']}
		aria-label={label}
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		{#if trigger}
			{@render trigger()}
		{:else}
			<EllipsisVertical size={18} />
		{/if}
	</button>
	{#if open}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<div class="menu card" role="menu" tabindex="-1" onclick={() => (open = false)}>
			{@render children()}
		</div>
	{/if}
</div>

<style>
	.menu-wrap {
		position: relative;
	}
	.menu {
		position: absolute;
		right: 0;
		top: 100%;
		z-index: 10;
		min-width: 160px;
		padding: var(--s1);
		box-shadow: 0 8px 24px rgb(16 24 40 / 0.1);
	}
	.menu :global(button),
	.menu :global(a) {
		display: block;
		width: 100%;
		padding: var(--s2) var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--ink);
		font: 14px var(--sans);
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.menu :global(button:hover),
	.menu :global(a:hover) {
		background: var(--sunk);
	}
	.menu :global(.danger) {
		color: var(--danger);
	}
</style>
