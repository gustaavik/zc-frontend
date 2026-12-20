<!-- Underline tabs as links. An item with count shows it in brackets in the accent colour (like "Requests (4)"). -->
<script lang="ts">
	type Tab = { href: string; label: string; current: boolean; count?: number };
	let { items, label, noscroll = false }: { items: Tab[]; label?: string; noscroll?: boolean } = $props();
</script>

<nav class="tabs" aria-label={label}>
	{#each items as t (t.href)}
		<a href={t.href} aria-current={t.current ? 'page' : undefined} data-sveltekit-noscroll={noscroll || undefined}
			>{t.label}{#if t.count}
				<span class="count"> ({t.count})</span>
			{/if}</a
		>
	{/each}
</nav>

<style>
	.count {
		color: var(--accent);
	}
</style>
