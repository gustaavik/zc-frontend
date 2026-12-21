<script lang="ts">
	import { Package, Plus, Search, Store } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { categories, categoryLabel } from '#lib/categories.ts';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import { flip, rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Listing } from '#lib/types.ts';
	import { Button, Chip, EmptyState, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let f = $state(untrack(() => ({ ...data.filters })));
	let listings = $state(untrack(() => data.listings));
	let more = $state(untrack(() => data.listings.length >= 20));
	let loading = $state(false);
	$effect.pre(() => {
		listings = data.listings;
		more = data.listings.length >= 20;
		f = { ...data.filters };
	});

	function apply(e?: SubmitEvent) {
		e?.preventDefault();
		const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
		goto(`/marketplace?${qs}`, { reset: false });
	}
	function pick(cat: string) {
		f.category = cat;
		apply();
	}
	async function loadMore() {
		loading = true;
		try {
			const next = await api<Listing[]>(`/listings?${data.query}&before=${listings[listings.length - 1].id}`);
			listings.push(...next);
			more = next.length >= 20;
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>{m.market_title()} · Zencial</title></svelte:head>

<div class="market wide-page">
	<PageHeader title={m.market_title()}>
		{#snippet actions()}
			<Button variant="ghost" href="/marketplace/orders"><Package size={16} /> {m.orders_title()}</Button>
			<Button href="/marketplace?seller={data.me.id}"><Store size={16} /> {m.my_listings()}</Button>
			<Button variant="primary" href="/marketplace/new"><Plus size={16} /> {m.new_listing()}</Button>
		{/snippet}
	</PageHeader>

	<form class="filters" onsubmit={apply}>
		<label class="q">
			<Search size={18} />
			<input type="search" bind:value={f.q} placeholder={m.find_listings()} aria-label={m.find_listings()}>
		</label>
		<div class="price">
			<input
				type="number"
				min="0"
				inputmode="numeric"
				bind:value={f.min}
				placeholder={m.min_price()}
				aria-label={m.min_price()}
				onchange={() => apply()}
			>
			<span aria-hidden="true">–</span>
			<input
				type="number"
				min="0"
				inputmode="numeric"
				bind:value={f.max}
				placeholder={m.max_price()}
				aria-label={m.max_price()}
				onchange={() => apply()}
			>
		</div>
	</form>

	<nav class="chips" aria-label={m.category()}>
		<Chip selected={!f.category} onclick={() => pick('')}>{m.all_categories()}</Chip>
		{#each categories as c (c)}
			<Chip selected={f.category === c} onclick={() => pick(c)}>{categoryLabel(c)}</Chip>
		{/each}
	</nav>

	{#if listings.length}
		<ul class="grid">
			{#each listings as l, i (l.id)}
				<li animate:flip {@attach (n) => rise(n, i)}><ListingCard {l} /></li>
			{/each}
		</ul>
	{:else}
		<div class="empty">
			<EmptyState icon={Store} text={m.nothing_here()}>
				{#snippet action()}
					<Button variant="primary" href="/marketplace/new"><Plus size={16} /> {m.new_listing()}</Button>
				{/snippet}
			</EmptyState>
		</div>
	{/if}
	{#if more}
		<div class="more"><Button {loading} onclick={loadMore}>{m.load_more()}</Button></div>
	{/if}
</div>

<style>
	.market {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.market :global(.ui-ph) {
		margin-bottom: 0;
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
	.q {
		display: flex;
		flex: 1 1 260px;
		align-items: center;
		gap: var(--s2);
		padding-left: var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		background: var(--surface);
		color: var(--text-3);
		transition:
			border-color var(--t-fast) var(--ease-out),
			box-shadow var(--t-fast) var(--ease-out);
	}
	.q:focus-within {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 18%, transparent);
	}
	.q input {
		border: 0 !important;
		background: none !important;
		box-shadow: none !important;
	}
	.price {
		display: flex;
		align-items: center;
		gap: var(--s2);
		color: var(--text-3);
	}
	.price input {
		width: 112px;
		border-radius: var(--r-pill);
		background: var(--surface);
	}
	.chips {
		display: flex;
		gap: var(--s2);
		margin: 0 calc(var(--s3) * -1);
		padding: 0 var(--s3) var(--s1);
		overflow-x: auto;
		scrollbar-width: none;
		mask: linear-gradient(90deg, transparent, #000 12px, #000 calc(100% - 24px), transparent);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		gap: var(--s4);
	}
	.empty {
		border: 1px dashed var(--border-strong);
		border-radius: var(--r-md);
	}
	.more {
		display: flex;
		justify-content: center;
	}
	@media (max-width: 520px) {
		.grid {
			grid-template-columns: 1fr 1fr;
			gap: var(--s3);
		}
		.price {
			flex: 1;
		}
		.price input {
			width: auto;
		}
	}
</style>
