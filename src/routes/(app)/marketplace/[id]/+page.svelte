<script lang="ts">
	import { MapPin } from '@lucide/svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import { categoryLabel, conditionLabel, statusLabel } from '#lib/categories.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import Time from '#lib/components/Time.svelte';
	import { price } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Conversation, Listing } from '#lib/types.ts';
	import ListingForm from '../ListingForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const l = $derived(data.listing);
	const mine = $derived(l.seller.id === data.me.id);
	let current = $state(0);
	let editing = $state(false);
	let reporting = $state(false);

	async function contact() {
		const c = await api<Conversation>('/conversations', { method: 'POST', body: { user_ids: [l.seller.id] } });
		goto(`/messages/${c.id}?about=${l.id}`);
	}
	let buying = $state(false);
	let buyError = $state('');
	async function buy() {
		buying = true;
		buyError = '';
		try {
			location.href = (await api<{ url: string }>(`/listings/${l.id}/buy`, { method: 'POST' })).url;
		} catch (err) {
			buyError = errorText(err);
			buying = false;
		}
	}
	async function setStatus(status: string) {
		await api(`/listings/${l.id}`, { method: 'PATCH', body: { status } });
		invalidateAll();
	}
	async function remove() {
		if (!confirm(m.confirm_delete())) return;
		await api(`/listings/${l.id}`, { method: 'DELETE' });
		goto('/marketplace');
	}
</script>

<svelte:head><title>{l.title} · Zencial</title></svelte:head>

{#if editing}
	<div class="page-head">
		<h1>{m.edit()}</h1>
		<button class="btn ghost" onclick={() => (editing = false)}>{m.cancel()}</button>
	</div>
	<ListingForm
		initial={l}
		submitLabel={m.save()}
		onsubmit={async (v) => {
			await api(`/listings/${l.id}`, { method: 'PATCH', body: v });
			editing = false;
			invalidateAll();
		}}
	/>
{:else}
	<article class="stack">
		{#if l.media.length}
			<div class="gallery">
				<img class="main" src={mediaUrl(l.media[current]?.id ?? l.media[0].id)} alt={l.title}>
				{#if l.media.length > 1}
					<div class="thumbs">
						{#each l.media as x, i (x.id)}
							<button class={{ on: i === current }} onclick={() => (current = i)} aria-label={String(i + 1)}>
								<img src={mediaUrl(x.id)} alt="">
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{/if}

		<div class="card pad stack">
			<div class="spread top">
				<div>
					<h1>{l.title}</h1>
					<p class="price">{price(l.price_minor, l.currency)}</p>
				</div>
				{#if l.status !== 'active'}
					<span class="status">{statusLabel(l.status)}</span>
				{/if}
			</div>
			<p class="small muted row wrap">
				{categoryLabel(l.category)} · {conditionLabel(l.condition)}
				{#if l.location}
					· <MapPin size={14} /> {l.location}
				{/if}
				· <Time iso={l.created_at} />
			</p>
			{#if l.description}
				<p class="desc">{l.description}</p>
			{/if}

			{#if l.buyable && !mine}
				<div class="buy stack">
					<button class="btn accent" onclick={buy} disabled={buying}>
						{m.buy_now()} · {price(l.price_minor, l.currency)}
					</button>
					<p class="hint">{m.buy_hint()}</p>
					{#if buyError}
						<p class="error">{buyError}</p>
					{/if}
				</div>
			{/if}

			<div class="seller row">
				<a class="row who" href="/u/{l.seller.handle}"
					><Avatar user={l.seller} size={40} /> <strong>{l.seller.display_name}</strong></a
				>
				{#if !mine}
					<button class="btn primary" onclick={contact}>{m.contact_seller()}</button>
				{/if}
			</div>

			{#if mine}
				<div class="row wrap">
					{#if l.status !== 'reserved'}
						<button class="btn sm" onclick={() => setStatus('reserved')}>{m.mark_reserved()}</button>
					{/if}
					{#if l.status !== 'sold'}
						<button class="btn sm" onclick={() => setStatus('sold')}>{m.mark_sold()}</button>
					{/if}
					{#if l.status !== 'active'}
						<button class="btn sm" onclick={() => setStatus('active')}>{m.mark_active()}</button>
					{/if}
					<button class="btn sm ghost" onclick={() => (editing = true)}>{m.edit()}</button>
					<button class="btn sm ghost danger" onclick={remove}>{m.delete()}</button>
				</div>
			{:else}
				<button class="link small muted" onclick={() => (reporting = true)}>{m.report()}</button>
			{/if}
		</div>
	</article>
	<ReportDialog bind:open={reporting} subjectType="listing" subjectId={l.id} />
{/if}

<style>
	.gallery {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
	}
	.main {
		width: 100%;
		max-height: 520px;
		object-fit: contain;
		border-radius: var(--r);
		background: var(--sunk);
	}
	.thumbs {
		display: flex;
		gap: var(--s2);
		overflow-x: auto;
	}
	.thumbs button {
		flex: none;
		width: 64px;
		height: 64px;
		padding: 0;
		border: 2px solid transparent;
		border-radius: var(--r-sm);
		overflow: hidden;
		cursor: pointer;
		background: none;
	}
	.thumbs .on {
		border-color: var(--ink);
	}
	.thumbs img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.top {
		align-items: start;
	}
	.price {
		margin-top: var(--s2);
		font: 600 26px var(--serif);
	}
	.status {
		padding: 4px 10px;
		border-radius: var(--r-sm);
		background: var(--ink);
		color: var(--paper);
		font-size: 13px;
		font-weight: 600;
	}
	.wrap {
		flex-wrap: wrap;
	}
	.desc {
		white-space: pre-wrap;
	}
	.buy {
		gap: var(--s2);
	}
	.buy .btn {
		height: 46px;
		font-size: 16px;
	}
	.seller {
		padding-top: var(--s4);
		border-top: 1px solid var(--line);
	}
	.who {
		flex: 1;
		text-decoration: none;
	}
	.link {
		align-self: start;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
</style>
