<script lang="ts">
	import {
		Ban,
		ChartColumn,
		Copy,
		ExternalLink,
		Flag,
		Plus,
		RotateCcw,
		ShieldCheck,
		Trash2,
		UserX,
		X
	} from '@lucide/svelte';
	import { invalidateAll } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import SanctionDialog from '#lib/components/SanctionDialog.svelte';
	import Time from '#lib/components/Time.svelte';
	import { dateShort } from '#lib/format.ts';
	import { reasonLabel } from '#lib/moderation.ts';
	import { flip, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import { Badge, Button, Card, Dialog, EmptyState, Field, PageHeader, UserRow } from '#lib/ui/index.ts';
	import type { Invite } from './+page.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let busy = $state('');
	let invite = $state({ note: '', max_uses: 1, days: 30 });

	async function createInvite(e: SubmitEvent) {
		e.preventDefault();
		busy = 'invite';
		try {
			const x = await api<{ code: string }>('/admin/invites', { method: 'POST', body: invite });
			invite.note = '';
			await invalidateAll();
			await copyLink(x.code);
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}

	async function copyLink(code: string) {
		try {
			await navigator.clipboard.writeText(`${location.origin}/signup?invite=${code}`);
			toast(m.invite_copied());
		} catch {
			// no clipboard permission: the code is on screen to copy by hand
		}
	}

	async function revoke(id: string) {
		busy = id + 'revoke';
		try {
			await api(`/admin/invites/${id}`, { method: 'DELETE' });
			await invalidateAll();
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}

	let target = $state({ id: '', handle: '' });
	let confirming = $state(false);

	async function restore(id: string) {
		busy = id + 'access';
		try {
			await api(`/admin/users/${id}/revoke`, { method: 'DELETE' });
			await invalidateAll();
			toast(m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}

	let erasing = $state({ id: '', handle: '', email: '' });
	let eraseOpen = $state(false);
	let typed = $state('');

	async function eraseNow() {
		busy = 'erase';
		try {
			await api(`/admin/users/${erasing.id}`, { method: 'DELETE', body: { handle: typed } });
			eraseOpen = false;
			await invalidateAll();
			toast(m.deleted());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}

	const pretty = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;
	const expired = (x: Invite) => x.expires_at !== null && new Date(x.expires_at) < new Date();
	const dead = (x: Invite) => x.revoked_at !== null || expired(x) || x.uses >= x.max_uses;

	async function resolve(id: string, action: 'remove' | 'dismiss') {
		busy = id + action;
		try {
			await api(`/admin/reports/${id}`, { method: 'POST', body: { action } });
			await invalidateAll();
			toast(action === 'remove' ? m.deleted() : m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}
</script>

<svelte:head><title>{m.admin_title()} · Zencial</title></svelte:head>

{#snippet access(id: string, handle: string, revoked: boolean)}
	{#if revoked}
		<Button variant="ghost" loading={busy === id + 'access'} onclick={() => restore(id)}>
			<RotateCcw size={16} /> {m.access_restore()}
		</Button>
	{:else}
		<Button
			variant="danger"
			onclick={() => {
				target = { id, handle };
				confirming = true;
			}}
		>
			<UserX size={16} /> {m.access_revoke()}
		</Button>
	{/if}
{/snippet}

<PageHeader title={m.admin_title()} sub="{m.admin_reports()}: {data.reports.length}">
	{#snippet actions()}
		<Button href="/admin/analytics"><ChartColumn size={16} /> {m.analytics_title()}</Button>
	{/snippet}
</PageHeader>

<div class="list">
	{#each data.reports as r (r.id)}
		<div animate:flip out:slide>
			<Card tag="article">
				<div class="meta">
					<Badge tone="neutral">{r.subject_type}</Badge>
					<span><Flag size={13} /> {m.admin_reported_by({ name: r.reporter.display_name })}</span>
					<span><Time iso={r.created_at} /></span>
				</div>
				<p class="reason">“{r.reason}”</p>
				{#if r.subject}
					<blockquote>
						<p class="who"><a href="/u/{r.subject.author}">@{r.subject.author}</a></p>
						<p class="text">{r.subject.text}</p>
						{#if r.subject.link}
							<a href={r.subject.link}><ExternalLink size={14} /> {m.open()}</a>
						{/if}
					</blockquote>
				{:else}
					<p class="gone">{m.err_not_found()}</p>
				{/if}
				<div class="acts">
					{#if r.subject_type !== 'user'}
						<Button variant="danger" loading={busy === r.id + 'remove'} onclick={() => resolve(r.id, 'remove')}>
							<Trash2 size={16} /> {m.admin_remove()}
						</Button>
					{/if}
					<Button variant="ghost" loading={busy === r.id + 'dismiss'} onclick={() => resolve(r.id, 'dismiss')}>
						<X size={16} /> {m.admin_dismiss()}
					</Button>
					{#if r.subject}
						{@render access(r.subject.author_id, r.subject.author, r.subject.revoked)}
					{/if}
				</div>
			</Card>
		</div>
	{:else}
		<Card><EmptyState icon={ShieldCheck} text={m.nothing_here()} /></Card>
	{/each}
</div>

{#if data.suspended.length}
	<h2 class="section">{m.mod_suspended()}</h2>
	<Card>
		{#each data.suspended as u (u.id)}
			<UserRow user={u}>
				{#snippet trailing()}
					{@render access(u.id, u.handle, true)}
				{/snippet}
			</UserRow>
			<p class="gone">
				{u.until ? m.mod_until({ date: dateShort(u.until) }) : m.access_revoked()} · {reasonLabel(u.reason)}
			</p>
		{/each}
	</Card>
{/if}

{#if data.deletions.length}
	<h2 class="section">{m.admin_deletions()}</h2>
	<Card>
		{#each data.deletions as u (u.id)}
			<UserRow user={u}>
				{#snippet trailing()}
					<Button
						variant="danger"
						onclick={() => {
							erasing = u;
							typed = '';
							eraseOpen = true;
						}}
					>
						<Trash2 size={16} /> {m.admin_delete_now()}
					</Button>
				{/snippet}
			</UserRow>
			<p class="gone">{u.email} · {m.admin_deletes({ date: dateShort(u.deletes_at) })}</p>
		{/each}
	</Card>
{/if}

<h2 class="section">{m.admin_invites()}</h2>
<Card>
	<form class="new" onsubmit={createInvite}>
		<Field label={m.invite_note()}>
			{#snippet children(a)}
				<input {...a} bind:value={invite.note} maxlength="200">
			{/snippet}
		</Field>
		<div class="nums">
			<Field label={m.invite_uses()}>
				{#snippet children(a)}
					<input {...a} type="number" min="1" max="1000" bind:value={invite.max_uses}>
				{/snippet}
			</Field>
			<Field label={m.invite_days()}>
				{#snippet children(a)}
					<input {...a} type="number" min="0" max="365" bind:value={invite.days}>
				{/snippet}
			</Field>
		</div>
		<Button variant="primary" loading={busy === 'invite'}><Plus size={16} /> {m.invite_create()}</Button>
	</form>
</Card>

<ul class="invites">
	{#each data.invites as x (x.id)}
		<li class={{ dead: dead(x) }} animate:flip>
			<div class="what">
				<code>{pretty(x.code)}</code>
				{#if x.note}
					<span class="note">{x.note}</span>
				{/if}
				<span class="meta">
					{m.invite_used({ uses: x.uses, max: x.max_uses })}
					{#if x.revoked_at}
						· <Badge tone="neutral">{m.invite_revoked()}</Badge>
					{:else if expired(x)}
						· <Badge tone="neutral">{m.invite_expired()}</Badge>
					{:else if x.expires_at}
						· {m.invite_expires()} <Time iso={x.expires_at} />
					{/if}
				</span>
			</div>
			{#if !dead(x)}
				<div class="acts">
					<Button variant="ghost" onclick={() => copyLink(x.code)}><Copy size={16} /> {m.invite_copy()}</Button>
					<Button variant="ghost" loading={busy === x.id + 'revoke'} onclick={() => revoke(x.id)}>
						<Ban size={16} /> {m.invite_revoke()}
					</Button>
				</div>
			{/if}
			{#if x.signups.length}
				<details>
					<summary>{m.invite_signups({ count: x.signups.length })}</summary>
					{#each x.signups as u (u.id)}
						<UserRow user={u} sub="@{u.handle}{u.revoked ? ` · ${m.access_revoked()}` : ''}">
							{#snippet trailing()}
								{@render access(u.id, u.handle, u.revoked)}
							{/snippet}
						</UserRow>
					{/each}
				</details>
			{/if}
		</li>
	{/each}
</ul>

<SanctionDialog bind:open={confirming} kind="suspend" user={target} ondone={invalidateAll} />

<Dialog bind:open={eraseOpen} title={m.admin_delete_now()}>
	<p>{m.admin_delete_now_text({ email: erasing.email })}</p>
	<Field label={m.mod_remove_all_confirm({ name: erasing.handle })}>
		{#snippet children(a)}
			<input {...a} bind:value={typed} autocomplete="off" autocapitalize="none">
		{/snippet}
	</Field>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (eraseOpen = false)}>{m.cancel()}</Button>
		<Button variant="danger" loading={busy === 'erase'} disabled={typed !== erasing.handle} onclick={eraseNow}>
			<Trash2 size={16} /> {m.admin_delete_now()}
		</Button>
	{/snippet}
</Dialog>

<style>
	.section {
		margin: var(--s6) 0 var(--s3);
		font-size: var(--fs-lg);
	}
	.new {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
	}
	.nums {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--s3);
	}
	.invites {
		display: flex;
		flex-direction: column;
		margin: var(--s3) 0 0;
		padding: 0;
		list-style: none;
	}
	.invites li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s2);
		padding: var(--s3) 0;
		border-bottom: 1px solid var(--border);
	}
	.invites .dead .what {
		opacity: 0.55;
	}
	details {
		flex-basis: 100%;
		min-width: 0;
	}
	summary {
		width: fit-content;
		color: var(--text-2);
		font-size: var(--fs-sm);
		cursor: pointer;
	}
	.what {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--s2) var(--s3);
	}
	code {
		font-size: var(--fs-lg);
		font-weight: 600;
		letter-spacing: 0.05em;
	}
	.note {
		font-weight: 600;
	}
	.invites .meta {
		font-size: var(--fs-xs);
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s3);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.meta span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.reason {
		margin: var(--s3) 0;
		font-size: var(--fs-lg);
		font-weight: 600;
	}
	blockquote {
		margin: 0;
		padding: var(--s3) var(--s4);
		border-left: 3px solid var(--signal);
		border-radius: var(--r-sm);
		background: var(--surface-2);
	}
	.who {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.text {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	blockquote > a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: var(--s2);
		color: var(--brand);
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.gone {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		margin-top: var(--s4);
	}
</style>
