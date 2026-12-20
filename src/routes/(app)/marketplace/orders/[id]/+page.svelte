<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import { dateShort, dateTime, price } from '#lib/format.ts';
	import { orderStatus } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const o = $derived(data.order);
	const other = $derived(o.role === 'buyer' ? o.seller : o.buyer);
	let error = $state('');
	let busy = $state(false);

	async function act(action: 'ship' | 'confirm' | 'cancel') {
		if (action !== 'ship' && !confirm(m.confirm_delete())) return;
		busy = true;
		error = '';
		try {
			await api(`/orders/${o.id}/${action}`, { method: 'POST' });
			await invalidateAll();
		} catch (err) {
			error = errorText(err);
		}
		busy = false;
	}
</script>

<svelte:head><title>{m.order_title()} · Zencial</title></svelte:head>

<div class="page-head"><h1>{m.order_title()}</h1></div>

<div class="card pad stack">
	{#if page.url.searchParams.get('paid') && o.role === 'buyer'}
		<p class="ok">{m.paid_thanks()}</p>
	{/if}
	<div class="spread">
		<h2>
			{#if o.listing.id}
				<a href="/marketplace/{o.listing.id}">{o.listing.title}</a>
			{:else}
				{o.listing.title}
			{/if}
		</h2>
		<span class="status">{orderStatus(o.status)}</span>
	</div>
	{#if other}
		<a class="row who" href="/u/{other.handle}"><Avatar user={other} size={32} /> {other.display_name}</a>
	{/if}

	<dl>
		<dt>{m.amount()}</dt>
		<dd>{price(o.amount_minor, o.currency)}</dd>
		{#if o.role === 'seller'}
			<dt>{m.fee()}</dt>
			<dd>−{price(o.fee_minor, o.currency)}</dd>
			<dt>{m.payout()}</dt>
			<dd><strong>{price(o.amount_minor - o.fee_minor, o.currency)}</strong></dd>
		{/if}
		{#if o.paid_at}
			<dt>{m.order_paid()}</dt>
			<dd>{dateTime(o.paid_at)}</dd>
		{/if}
		{#if o.shipped_at}
			<dt>{m.order_shipped()}</dt>
			<dd>{dateTime(o.shipped_at)}</dd>
		{/if}
		{#if o.completed_at}
			<dt>{m.order_completed()}</dt>
			<dd>{dateTime(o.completed_at)}</dd>
		{/if}
	</dl>

	{#if error}
		<p class="error">{error}</p>
	{/if}
	<div class="row wrap">
		{#if o.role === 'seller' && o.status === 'paid'}
			<button class="btn primary" disabled={busy} onclick={() => act('ship')}>{m.mark_shipped()}</button>
			<button class="btn ghost danger" disabled={busy} onclick={() => act('cancel')}>{m.cancel_refund()}</button>
		{/if}
		{#if o.role === 'buyer' && (o.status === 'paid' || o.status === 'shipped')}
			<button class="btn primary" disabled={busy} onclick={() => act('confirm')}>{m.confirm_received()}</button>
		{/if}
	</div>
	{#if o.role === 'buyer' && o.status === 'shipped' && o.auto_release_at}
		<p class="hint">{m.confirm_received_hint({ date: dateShort(o.auto_release_at) })}</p>
	{/if}
</div>

<style>
	.ok {
		color: var(--ok);
		font-weight: 500;
	}
	.status {
		padding: var(--s1) var(--s3);
		border-radius: var(--r-sm);
		background: var(--sunk);
		font-size: 14px;
		font-weight: 500;
	}
	.who {
		text-decoration: none;
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--s2) var(--s5);
		margin: 0;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
	.wrap {
		flex-wrap: wrap;
	}
</style>
