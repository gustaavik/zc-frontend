<script lang="ts">
	import { ArrowLeft, Check, CircleCheck, Download, ExternalLink, X } from '@lucide/svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { dateShort, dateTime, price } from '#lib/format.ts';
	import { carrierName, orderStatus } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import { Button, Card, Dialog, Notice, UserRow } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const o = $derived(data.order);
	const other = $derived(o.role === 'buyer' ? o.seller : o.buyer);
	let busy = $state('');
	let confirming = $state<'confirm' | 'cancel'>('confirm');
	let asking = $state(false);
	const ask = (a: 'confirm' | 'cancel') => ((confirming = a), (asking = true));

	// The order's path, in order; the timeline fills up to the furthest step reached
	const steps = $derived([
		{ label: m.order_pending(), at: o.created_at },
		{ label: m.order_paid(), at: o.paid_at },
		{ label: m.order_shipped(), at: o.shipped_at },
		{ label: m.order_completed(), at: o.completed_at }
	]);
	const reached = $derived(steps.findLastIndex((s) => s.at));
	const stopped = $derived(o.status === 'cancelled' || o.status === 'refunded');

	async function act(action: 'ship' | 'label' | 'confirm' | 'cancel') {
		asking = false;
		busy = action;
		try {
			await api(`/orders/${o.id}/${action}`, { method: 'POST' });
			await invalidateAll();
			if (action !== 'label') toast(orderStatus(data.order.status));
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}
</script>

<svelte:head><title>{m.order_title()} · Zencial</title></svelte:head>

<div class="order">
	<Button variant="ghost" size="sm" href="/marketplace/orders"><ArrowLeft size={16} /> {m.orders_title()}</Button>

	{#if page.url.searchParams.get('paid') && o.role === 'buyer'}
		<Notice>{m.paid_thanks()}</Notice>
	{/if}

	<Card>
		<div class="head">
			<p class="kind">{o.role === 'buyer' ? m.bought() : m.sold()}</p>
			<h1>
				{#if o.listing.id}
					<a href="/marketplace/{o.listing.id}">{o.listing.title}</a>
				{:else}
					{o.listing.title}
				{/if}
			</h1>
		</div>

		<ol class={['steps', stopped && 'stopped']} style:--done={stopped ? 0 : reached / (steps.length - 1)}>
			{#each steps as s, i}
				<li class={{ done: !stopped && i <= reached, now: !stopped && i === reached }}>
					<span class="dot"
						>{#if !stopped && i <= reached}
							<Check size={14} strokeWidth={3} />
						{:else}
							{i + 1}
						{/if}</span
					>
					<span class="lbl">{s.label}</span>
					{#if s.at}
						<span class="at">{dateTime(s.at)}</span>
					{/if}
				</li>
			{/each}
		</ol>
		{#if stopped}
			<p class="halt"><X size={16} /> {orderStatus(o.status)}</p>
		{/if}

		<dl>
			<dt>{m.amount()}</dt>
			<dd>{price(o.amount_minor, o.currency)}</dd>
			{#if o.role === 'buyer' && o.shipping}
				<dt>{m.shipping()} ({carrierName(o.shipping.carrier)})</dt>
				<dd>{price(o.shipping_minor, o.currency)}</dd>
				<dt class="total">{m.checkout_total()}</dt>
				<dd class="total">{price(o.amount_minor + o.shipping_minor, o.currency)}</dd>
			{/if}
			{#if o.role === 'seller'}
				<dt>{m.fee()}</dt>
				<dd>−{price(o.fee_minor, o.currency)}</dd>
				<dt class="total">{m.payout()}</dt>
				<dd class="total">{price(o.amount_minor - o.fee_minor, o.currency)}</dd>
			{/if}
		</dl>

		<div class="acts">
			{#if o.role === 'seller' && o.shipping?.labelled && (o.status === 'paid' || o.status === 'shipped')}
				<Button variant="primary" href="/api/orders/{o.id}/label" download>
					<Download size={16} /> {m.label_download()}
				</Button>
			{/if}
			{#if o.role === 'seller' && o.status === 'paid'}
				{#if !o.shipping}
					<Button variant="primary" loading={busy === 'ship'} onclick={() => act('ship')}>{m.mark_shipped()}</Button>
				{:else if !o.shipping.labelled}
					<Button variant="primary" loading={busy === 'label'} onclick={() => act('label')}>{m.label_get()}</Button>
				{/if}
				<Button variant="danger" loading={busy === 'cancel'} onclick={() => ask('cancel')}>{m.cancel_refund()}</Button>
			{/if}
			{#if o.role === 'buyer' && (o.status === 'paid' || o.status === 'shipped')}
				<Button variant="primary" loading={busy === 'confirm'} onclick={() => ask('confirm')}>
					<CircleCheck size={16} /> {m.confirm_received()}
				</Button>
			{/if}
			{#if o.shipping?.tracking_url}
				<Button href={o.shipping.tracking_url} target="_blank" rel="noreferrer">
					<ExternalLink size={16} /> {m.track_parcel()}
				</Button>
			{/if}
		</div>
		{#if o.role === 'seller' && o.status === 'paid' && o.shipping?.labelled}
			<p class="hint">{m.label_next({ carrier: carrierName(o.shipping.carrier) })}</p>
		{/if}
		{#if o.status === 'paid' && o.auto_refund_at}
			<p class="hint">
				{o.role === 'seller'
					? (o.shipping ? m.ship_deadline_label : m.ship_deadline_seller)({ date: dateShort(o.auto_refund_at) })
					: m.ship_deadline_buyer({ date: dateShort(o.auto_refund_at) })}
			</p>
		{/if}
		{#if o.role === 'buyer' && o.status === 'shipped' && o.auto_release_at}
			<p class="hint">{m.confirm_received_hint({ date: dateShort(o.auto_release_at) })}</p>
		{/if}
	</Card>

	{#if other}
		<Card><UserRow user={other} sub="@{other.handle}" size={44} /></Card>
	{/if}
</div>

<Dialog bind:open={asking} title={confirming === 'cancel' ? m.cancel_refund() : m.confirm_received()}>
	<p>
		{confirming === 'confirm'
			? m.confirm_received_hint({ date: o.auto_release_at ? dateShort(o.auto_release_at) : '' })
			: m.confirm_delete()}
	</p>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (asking = false)}>{m.cancel()}</Button>
		<Button variant={confirming === 'cancel' ? 'danger' : 'primary'} onclick={() => act(confirming)}>
			{confirming === 'cancel' ? m.cancel_refund() : m.confirm_received()}
		</Button>
	{/snippet}
</Dialog>

<style>
	.order {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s4);
	}
	.order > :global(.ui-card) {
		width: 100%;
	}
	.kind {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	h1 {
		font-size: var(--fs-xl);
	}
	h1 a {
		text-decoration: none;
	}
	h1 a:hover {
		color: var(--brand);
	}

	/* Timeline: a track under the dots fills (animated) up to the current step */
	.steps {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin: var(--s6) 0 var(--s5);
	}
	.steps::before,
	.steps::after {
		content: "";
		position: absolute;
		top: 15px;
		left: 12.5%;
		right: 12.5%;
		height: 2px;
		background: var(--border);
	}
	.steps::after {
		background: var(--brand);
		transform: scaleX(var(--done));
		transform-origin: left;
		animation: fill 900ms var(--ease-out) 200ms both;
	}
	@keyframes fill {
		from {
			transform: scaleX(0);
		}
	}
	.steps li {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		text-align: center;
	}
	.dot {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 2px solid var(--border);
		border-radius: 50%;
		background: var(--surface);
		color: var(--text-3);
		font-size: var(--fs-xs);
		font-weight: 700;
		transition:
			background-color var(--t-slow) var(--ease-out),
			border-color var(--t-slow) var(--ease-out);
	}
	.done .dot {
		border-color: var(--brand);
		background: var(--brand);
		color: var(--on-brand);
	}
	.now .dot {
		box-shadow: 0 0 0 6px var(--brand-soft);
		animation: pop 500ms var(--ease-spring) 700ms;
	}
	.lbl {
		font-size: var(--fs-xs);
		font-weight: 650;
	}
	.at {
		color: var(--text-3);
		font-size: 11px;
	}
	.stopped {
		opacity: 0.5;
	}
	.halt {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: var(--s4);
		color: var(--danger);
		font-weight: 650;
	}

	dl {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--s2) var(--s4);
		margin: 0;
		padding-top: var(--s4);
		border-top: 1px solid var(--border);
	}
	dt {
		color: var(--text-2);
	}
	dd {
		margin: 0;
		text-align: right;
	}
	.total {
		padding-top: var(--s2);
		border-top: 1px dashed var(--border);
		color: var(--text);
		font-weight: 700;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		margin-top: var(--s5);
	}
	.acts:empty {
		display: none;
	}
	.hint {
		margin-top: var(--s3);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	@media (max-width: 480px) {
		.at {
			display: none;
		}
	}
</style>
