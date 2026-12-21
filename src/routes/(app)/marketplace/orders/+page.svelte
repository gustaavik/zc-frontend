<script lang="ts">
	import { Package } from '@lucide/svelte';
	import { mediaUrl } from '#lib/api.ts';
	import Time from '#lib/components/Time.svelte';
	import { price } from '#lib/format.ts';
	import { rise } from '#lib/motion.ts';
	import { orderStatus } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge, Button, Card, EmptyState, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tone = (s: string) =>
		s === 'completed' ? 'success' : s === 'cancelled' || s === 'refunded' ? 'neutral' : 'soft';
</script>

<svelte:head><title>{m.orders_title()} · Zencial</title></svelte:head>

<PageHeader title={m.orders_title()} />

<Card flush>
	{#each data.orders as o, i (o.id)}
		<a class="o" href="/marketplace/orders/{o.id}" {@attach (n) => rise(n, i)}>
			<span
				class="thumb"
				style:background-image={o.listing.media[0] ? `url(${mediaUrl(o.listing.media[0].id)})` : undefined}
			></span>
			<span class="txt">
				<strong>{o.listing.title}</strong>
				<span class="sub">{o.role === 'buyer' ? m.bought() : m.sold()} · <Time iso={o.created_at} /></span>
			</span>
			<span class="end">
				<strong class="amt">{price(o.amount_minor, o.currency)}</strong>
				<Badge tone={tone(o.status)}>{orderStatus(o.status)}</Badge>
			</span>
		</a>
	{:else}
		<EmptyState icon={Package} text={m.nothing_here()}>
			{#snippet action()}
				<Button variant="primary" href="/marketplace">{m.market_title()}</Button>
			{/snippet}
		</EmptyState>
	{/each}
</Card>

<style>
	.o {
		display: flex;
		align-items: center;
		gap: var(--s4);
		padding: var(--s3) var(--s5);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.o + .o {
		border-top: 1px solid var(--border);
	}
	.o:hover {
		background: var(--surface-2);
	}
	.thumb {
		flex: none;
		width: 56px;
		height: 56px;
		border-radius: var(--r-sm);
		background: var(--surface-2) center / cover;
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.txt strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.sub {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.end {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 4px;
	}
	.amt {
		font-weight: 650;
	}
</style>
