<script lang="ts">
	import {
		ArrowLeft,
		ChevronLeft,
		ChevronRight,
		Flag,
		MapPin,
		MessageSquare,
		Pencil,
		ShieldCheck,
		Trash2,
		Users
	} from '@lucide/svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import { categoryLabel, conditionLabel, statusLabel } from '#lib/categories.ts';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import Time from '#lib/components/Time.svelte';
	import { price } from '#lib/format.ts';
	import { fade } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Conversation } from '#lib/types.ts';
	import { Badge, Button, Card, Chip, Dialog, Notice, PageHeader, UserRow } from '#lib/ui/index.ts';
	import ListingForm from '../ListingForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const l = $derived(data.listing);
	const mine = $derived(l.seller.id === data.me.id);
	let current = $state(0);
	let editing = $state(false);
	let reporting = $state(false);
	let confirmDelete = $state(false);
	let busy = $state('');

	async function contact() {
		busy = 'contact';
		try {
			const c = await api<Conversation>('/conversations', { method: 'POST', body: { user_ids: [l.seller.id] } });
			goto(`/messages/${c.id}?about=${l.id}`);
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			busy = '';
		}
	}
	async function setStatus(status: string) {
		busy = status;
		try {
			await api(`/listings/${l.id}`, { method: 'PATCH', body: { status } });
			await invalidateAll();
			toast(m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}
	async function remove() {
		busy = 'delete';
		try {
			await api(`/listings/${l.id}`, { method: 'DELETE' });
			toast(m.deleted());
			goto('/marketplace');
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			busy = '';
		}
	}
	const step = (d: number) => (current = (current + d + l.media.length) % l.media.length);
</script>

<svelte:head><title>{l.title} · Zencial</title></svelte:head>

<div class="wide-page">
	{#if editing}
		<PageHeader title={m.edit()} />
		<ListingForm
			initial={l}
			submitLabel={m.save()}
			oncancel={() => (editing = false)}
			onsubmit={async (v) => {
				await api(`/listings/${l.id}`, { method: 'PATCH', body: v });
				editing = false;
				await invalidateAll();
				toast(m.saved());
			}}
		/>
	{:else}
		<div class="back">
			<Button variant="ghost" size="sm" href="/marketplace"><ArrowLeft size={16} /> {m.market_title()}</Button>
		</div>
		<article class="listing">
			<div class="gallery">
				{#if l.media.length}
					<div class="stage">
						{#key current}
							<img src={mediaUrl(l.media[current]?.id ?? l.media[0].id)} alt={l.title} in:fade={{ duration: 240 }}>
						{/key}
						{#if l.media.length > 1}
							<button class="nav prev" aria-label={m.prev_photo()} onclick={() => step(-1)}>
								<ChevronLeft size={22} />
							</button>
							<button class="nav next" aria-label={m.next_photo()} onclick={() => step(1)}>
								<ChevronRight size={22} />
							</button>
						{/if}
						{#if l.status !== 'active'}
							<span class="status"><Badge tone="neutral">{statusLabel(l.status)}</Badge></span>
						{/if}
					</div>
					{#if l.media.length > 1}
						<div class="thumbs">
							{#each l.media as x, i (x.id)}
								<button
									class={{ on: i === current }}
									onclick={() => (current = i)}
									aria-label="{m.photo()} {i + 1}"
									aria-pressed={i === current}
								>
									<img src={mediaUrl(x.id)} alt="">
								</button>
							{/each}
						</div>
					{/if}
				{:else}
					<div class="stage none spruce-field"></div>
				{/if}
			</div>

			<aside class="panel">
				<Card>
					<div class="head">
						<h1>{l.title}</h1>
						<p class="price">{price(l.price_minor, l.currency)}</p>
					</div>
					<div class="tags">
						<Chip href="/marketplace?category={l.category}">{categoryLabel(l.category)}</Chip>
						<span class="cond">{conditionLabel(l.condition)}</span>
					</div>
					{#if l.communities.length}
						<div class="tags">
							{#each l.communities as c (c.id)}
								<Chip href="/c/{c.slug}"><Users size={14} /> {c.name}</Chip>
							{/each}
						</div>
					{/if}
					<p class="meta">
						{#if l.location}
							<span><MapPin size={14} /> {l.location}</span>
						{/if}
						{#if l.status === 'active' && !l.buyable}
							<span>{m.parcel_pickup()}</span>
						{/if}
						<span><Time iso={l.created_at} /></span>
					</p>
					{#if mine && l.parcel_size && l.status === 'active' && !l.buyable}
						<Notice>{m.ship_setup_needed()}</Notice>
					{/if}

					{#if !mine}
						<div class="cta">
							{#if l.buyable}
								<Button variant="primary" full href="/marketplace/{l.id}/checkout">{m.buy_now()}</Button>
								<p class="safe"><ShieldCheck size={16} /> {m.buy_hint()}</p>
							{/if}
							<Button full variant={l.buyable ? 'secondary' : 'primary'} loading={busy === 'contact'} onclick={contact}>
								<MessageSquare size={16} /> {m.contact_seller()}
							</Button>
						</div>
					{:else}
						<div class="owner">
							{#if l.status !== 'reserved'}
								<Button size="sm" loading={busy === 'reserved'} onclick={() => setStatus('reserved')}
									>{m.mark_reserved()}</Button
								>
							{/if}
							{#if l.status !== 'sold'}
								<Button size="sm" loading={busy === 'sold'} onclick={() => setStatus('sold')}>{m.mark_sold()}</Button>
							{/if}
							{#if l.status !== 'active'}
								<Button size="sm" loading={busy === 'active'} onclick={() => setStatus('active')}
									>{m.mark_active()}</Button
								>
							{/if}
							<Button size="sm" variant="ghost" onclick={() => (editing = true)}
								><Pencil size={14} /> {m.edit()}</Button
							>
							<Button size="sm" variant="danger" onclick={() => (confirmDelete = true)}
								><Trash2 size={14} /> {m.delete()}</Button
							>
						</div>
					{/if}
				</Card>

				<Card>
					<UserRow user={l.seller} sub="@{l.seller.handle}" size={44} />
				</Card>

				{#if !mine}
					<button class="report" onclick={() => (reporting = true)}><Flag size={14} /> {m.report()}</button>
				{/if}
			</aside>

			{#if l.description}
				<section class="desc">
					<Card title={m.description()}><p>{l.description}</p></Card>
				</section>
			{/if}
		</article>
		<ReportDialog bind:open={reporting} subjectType="listing" subjectId={l.id} />
		<Dialog bind:open={confirmDelete} title={m.delete()}>
			<p>{m.confirm_delete()}</p>
			{#snippet footer()}
				<Button variant="ghost" onclick={() => (confirmDelete = false)}>{m.cancel()}</Button>
				<Button variant="danger" loading={busy === 'delete'} onclick={remove}><Trash2 size={16} /> {m.delete()}</Button>
			{/snippet}
		</Dialog>
	{/if}
</div>

<style>
	.back {
		margin-bottom: var(--s3);
	}
	.listing {
		display: grid;
		gap: var(--s5);
	}
	.gallery {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		min-width: 0;
	}
	.stage {
		position: relative;
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr); /* or a portrait photo stretches the row and is cut off */
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: var(--r-lg);
		background: var(--surface-2);
	}
	.stage img {
		grid-area: 1 / 1;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.nav {
		position: absolute;
		top: 50%;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: color-mix(in srgb, var(--surface) 85%, transparent);
		color: var(--text);
		box-shadow: var(--shadow-pop);
		cursor: pointer;
		translate: 0 -50%;
		opacity: 0;
		transition:
			opacity var(--t-base) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.stage:hover .nav,
	.nav:focus-visible {
		opacity: 1;
	}
	.nav:active {
		transform: scale(0.92);
	}
	.prev {
		left: var(--s3);
	}
	.next {
		right: var(--s3);
	}
	@media (hover: none) {
		.nav {
			opacity: 1;
		}
	}
	.status {
		position: absolute;
		top: var(--s3);
		left: var(--s3);
	}
	.thumbs {
		display: flex;
		gap: var(--s2);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.thumbs button {
		flex: none;
		width: 72px;
		height: 72px;
		padding: 0;
		overflow: hidden;
		border: 2px solid transparent;
		border-radius: var(--r-sm);
		background: none;
		opacity: 0.6;
		cursor: pointer;
		transition:
			opacity var(--t-base) var(--ease-out),
			border-color var(--t-base) var(--ease-out);
	}
	.thumbs button:hover {
		opacity: 1;
	}
	.thumbs .on {
		border-color: var(--brand);
		opacity: 1;
	}
	.thumbs img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
	}
	.head h1 {
		font-size: var(--fs-xl);
	}
	.price {
		margin-top: var(--s1);
		color: var(--brand);
		font-size: var(--fs-2xl);
		font-weight: 760;
		letter-spacing: -0.03em;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2);
		margin-top: var(--s4);
	}
	.cond {
		color: var(--text-2);
		font-size: var(--fs-sm);
		font-weight: 550;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s4);
		margin-top: var(--s3);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.meta span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.cta {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		margin-top: var(--s5);
	}
	.safe {
		display: flex;
		gap: var(--s2);
		margin-bottom: var(--s2);
		color: var(--text-2);
		font-size: var(--fs-xs);
	}
	.safe :global(svg) {
		flex: none;
		color: var(--success);
	}
	.owner {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		margin-top: var(--s5);
	}
	.report {
		display: inline-flex;
		align-items: center;
		align-self: center;
		gap: 6px;
		padding: var(--s2);
		border: 0;
		background: none;
		color: var(--text-3);
		font: 500 var(--fs-xs) var(--font);
		cursor: pointer;
	}
	.report:hover {
		color: var(--danger);
	}
	.desc p {
		color: var(--text-2);
		white-space: pre-wrap;
	}
	@media (min-width: 1000px) {
		.listing {
			grid-template-columns: minmax(0, 1fr) 340px;
			align-items: start;
		}
		.panel {
			position: sticky;
			top: calc(var(--topbar) + var(--s6));
			grid-row: span 2;
		}
	}
</style>
