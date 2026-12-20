<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { categories, categoryLabel } from '#lib/categories.ts';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Listing } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let f = $state(untrack(() => ({ ...data.filters })));
	let listings = $state(untrack(() => data.listings));
	let more = $state(untrack(() => data.listings.length >= 20));
	$effect.pre(() => {
		listings = data.listings;
		more = data.listings.length >= 20;
	});

	function apply(e?: SubmitEvent) {
		e?.preventDefault();
		const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
		goto(`/marketplace?${qs}`);
	}
	async function loadMore() {
		const next = await api<Listing[]>(`/listings?${data.query}&before=${listings[listings.length - 1].id}`);
		listings.push(...next);
		more = next.length >= 20;
	}
</script>

<svelte:head><title>{m.market_title()} · Zencial</title></svelte:head>

<div class="page-head">
	<h1>{m.market_title()}</h1>
	<div class="row">
		<a class="btn ghost" href="/marketplace?seller={data.me.id}">{m.my_listings()}</a>
		<a class="btn primary" href="/marketplace/new">{m.new_listing()}</a>
	</div>
</div>

<form class="filters" onsubmit={apply}>
	<input type="search" bind:value={f.q} placeholder={m.search_placeholder()} aria-label={m.nav_search()} class="q">
	<select class="cat" bind:value={f.category} onchange={() => apply()} aria-label={m.category()}>
		<option value="">{m.all_categories()}</option>
		{#each categories as c (c)}
			<option value={c}>{categoryLabel(c)}</option>
		{/each}
	</select>
	<input
		type="number"
		min="0"
		bind:value={f.min}
		placeholder={m.min_price()}
		aria-label={m.min_price()}
		onchange={() => apply()}
	>
	<input
		type="number"
		min="0"
		bind:value={f.max}
		placeholder={m.max_price()}
		aria-label={m.max_price()}
		onchange={() => apply()}
	>
</form>

<div class="grid">
	{#each listings as l (l.id)}
		<ListingCard {l} />
	{:else}
		<p class="muted">{m.nothing_here()}</p>
	{/each}
</div>
{#if more}
	<button class="btn more" onclick={loadMore}>{m.load_more()}</button>
{/if}

<style>
	.filters {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--s2);
		margin-bottom: var(--s5);
	}
	.q,
	.cat {
		grid-column: 1 / -1;
	}
	@media (min-width: 640px) {
		.filters {
			grid-template-columns: 2fr 1.4fr 1fr 1fr;
		}
		.q,
		.cat {
			grid-column: auto;
		}
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--s5) var(--s4);
	}
	.more {
		width: 100%;
		margin-top: var(--s5);
	}
</style>
