<script lang="ts">
	import { mediaUrl } from '#lib/api.ts';
	import Time from '#lib/components/Time.svelte';
	import { price } from '#lib/format.ts';
	import { orderStatus } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.orders_title()} · Zencial</title></svelte:head>

<div class="page-head"><h1>{m.orders_title()}</h1></div>

<div class="card list-divided">
	{#each data.orders as o (o.id)}
		<a class="o" href="/marketplace/orders/{o.id}">
			<span
				class="thumb"
				style:background-image={o.listing.media[0] ? `url(${mediaUrl(o.listing.media[0].id)})` : undefined}
			></span>
			<span class="txt">
				<strong>{o.listing.title}</strong>
				<span class="small muted"
					>{o.role === 'buyer' ? m.bought() : m.sold()} · <Time iso={o.created_at} /> · {orderStatus(o.status)}</span
				>
			</span>
			<strong>{price(o.amount_minor, o.currency)}</strong>
		</a>
	{:else}
		<p class="pad muted">{m.nothing_here()}</p>
	{/each}
</div>

<style>
	.o {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3) var(--s4);
		text-decoration: none;
	}
	.o:hover {
		background: var(--sunk);
	}
	.thumb {
		flex: none;
		width: 52px;
		height: 52px;
		border-radius: var(--r-sm);
		background: var(--sunk) center / cover;
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
</style>
