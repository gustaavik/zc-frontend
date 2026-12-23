<script lang="ts">
	import { api, errorText } from '#lib/api.ts';
	import Supporter from '#lib/components/Supporter.svelte';
	import { dateShort, price } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Membership } from '#lib/types.ts';
	import { Button, Card, Dialog, Notice, PageHeader, Switch } from '#lib/ui/index.ts';
	import { goto, invalidateAll, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { Check } from '@lucide/svelte';
	import { onMount, untrack } from 'svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let member = $state<Membership>(untrack(() => data.membership));
	let interval = $state<'month' | 'year'>('year');
	let busy = $state('');
	let waiting = $state(false); // paid, but Stripe hasn't told us yet
	let withdrawOpen = $state(false);

	const club = $derived(data.community); // null until an admin has created it
	const perks = $derived([
		m.member_perk_badge(),
		...(club ? [m.member_perk_community({ name: club.name })] : []),
		m.member_perk_vote(),
		m.member_perk_free()
	]);

	const cost = (i: 'month' | 'year') =>
		(i === 'month' ? m.member_per_month : m.member_per_year)({ price: price(member.prices[i], member.currency) });

	async function run(name: string, f: () => Promise<unknown>) {
		busy = name;
		try {
			await f();
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}
	const post = <T>(path: string, body?: unknown) => api<T>(`/me/membership/${path}`, { method: 'POST', body });

	const leave = (path: string, body?: unknown) =>
		run(path, async () => {
			location.href = (await post<{ url: string }>(path, body)).url;
		});

	// Back from Stripe: ask it directly, since its webhook may still be on the way
	const sync = () =>
		run('sync', async () => {
			waiting = true;
			member = await post<Membership>('sync');
			waiting = !member.status;
			if (waiting) return;
			if (page.url.pathname !== '/membership') return; // they've moved on; don't pull them back
			replaceState('/membership', page.state);
			await invalidateAll();
			toast(m.member_thanks());
		});
	onMount(() => {
		if (page.url.searchParams.get('paid')) sync();
	});

	const showBadge = (show_supporter: boolean) =>
		run('badge', async () => {
			await api('/me', { method: 'PATCH', body: { show_supporter } });
			await invalidateAll();
			toast(m.saved());
		});

	const joinCommunity = (slug: string) =>
		run('join', async () => {
			await api(`/communities/${slug}/join`, { method: 'POST' });
			await goto(`/c/${slug}`);
		});

	const withdraw = () =>
		run('withdraw', async () => {
			member = await post<Membership>('withdraw');
			withdrawOpen = false;
			await invalidateAll();
			toast(m.member_withdrawn());
		});
</script>

<svelte:head><title>{m.member_title()} · Zencial</title></svelte:head>

<div class="membership">
	<PageHeader title={m.member_title()} />

	{#if member.status}
		<Card>
			<div class="stack">
				<div>
					<p class="on"><Supporter size={20} /> {m.member_active()}</p>
					<p class="muted">
						{#if member.interval}
							{cost(member.interval)}
						{/if}
						{#if member.period_end && member.status === 'active'}
							·
							{member.cancels
								? m.member_ends({ date: dateShort(member.period_end) })
								: m.member_renews({ date: dateShort(member.period_end) })}
						{/if}
					</p>
				</div>
				{#if member.status !== 'active'}
					<Notice tone="error">{m.member_payment_failed()}</Notice>
				{/if}
				<Switch
					label={m.member_show_badge()}
					hint={m.member_show_badge_hint()}
					checked={data.me.show_supporter}
					disabled={busy === 'badge'}
					onchange={showBadge}
				/>
				<div class="acts">
					<Button loading={busy === 'portal'} onclick={() => leave('portal')}>{m.member_manage()}</Button>
					{#if member.withdrawable}
						<Button variant="ghost" onclick={() => (withdrawOpen = true)}>{m.member_withdraw()}</Button>
					{/if}
				</div>
			</div>
		</Card>
		{#if club && busy !== 'sync' && (club.my_role || club.can_join)}
			<Card
				title={club.my_role ? m.member_community_in({ name: club.name }) : m.member_community_out({ name: club.name })}
			>
				<div class="stack">
					<p class="muted">{club.my_role ? m.member_community_in_hint() : m.member_community_out_hint()}</p>
					<div class="acts">
						{#if club.my_role}
							<Button variant="primary" href="/c/{club.slug}">{m.member_community_open({ name: club.name })}</Button>
						{:else}
							<Button variant="primary" loading={busy === 'join'} onclick={() => joinCommunity(club.slug)}
								>{m.member_community_join({ name: club.name })}</Button
							>
						{/if}
					</div>
				</div>
			</Card>
		{/if}
	{:else}
		{#if waiting && !busy}
			<Notice>
				{m.member_waiting()}
				{#snippet action()}
					<Button size="sm" onclick={sync}>{m.member_check()}</Button>
				{/snippet}
			</Notice>
		{/if}
		<Card>
			<form
				class="stack"
				onsubmit={(e) => {
					e.preventDefault();
					leave('checkout', { interval });
				}}
			>
				<p>{m.member_lead()}</p>
				<ul>
					{#each perks as perk (perk)}
						<li><Check size={18} /> {perk}</li>
					{/each}
				</ul>
				<fieldset>
					<legend>{m.member_choose()}</legend>
					{#each [
						['year', m.member_year()],
						['month', m.member_month()]
					] as const as [key, label] (key)}
						<label class="option">
							<input type="radio" name="interval" value={key} bind:group={interval}>
							<span>{label}</span>
							<span>{cost(key)}</span>
						</label>
					{/each}
				</fieldset>
				<p class="muted">{m.member_terms_hint()} <a href="/terms">{m.terms_title()}</a></p>
				<Button variant="primary" full loading={busy === 'checkout' || busy === 'sync'}>{m.checkout_pay()}</Button>
			</form>
		</Card>
	{/if}
</div>

<Dialog bind:open={withdrawOpen} title={m.member_withdraw()}>
	<p>{m.member_withdraw_hint()}</p>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (withdrawOpen = false)}>{m.cancel()}</Button>
		<Button variant="danger" loading={busy === 'withdraw'} onclick={withdraw}>{m.member_withdraw_confirm()}</Button>
	{/snippet}
</Dialog>

<style>
	.membership,
	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
	}
	.on {
		display: flex;
		align-items: center;
		gap: var(--s2);
		font-size: var(--fs-lg);
		font-weight: 650;
	}
	.muted {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
	ul {
		display: grid;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		gap: var(--s3);
	}
	li > :global(svg) {
		flex: none;
		margin-top: 3px;
		color: var(--brand);
	}
	fieldset {
		display: grid;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: var(--s2);
		padding: 0;
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.option {
		display: flex;
		align-items: center;
		gap: var(--s3);
		min-height: 48px;
		padding: 0 var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-sm);
		cursor: pointer;
	}
	.option:has(:checked) {
		border-color: var(--brand);
		background: var(--brand-soft);
	}
	.option span:last-child {
		margin-left: auto;
	}
</style>
