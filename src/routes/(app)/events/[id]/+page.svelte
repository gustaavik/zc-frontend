<script lang="ts">
	import {
		ArrowLeft,
		Check,
		Clock,
		Flag,
		Lock,
		MapPin,
		Pencil,
		Star,
		Trash2,
		UserPlus,
		UsersRound
	} from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import Composer from '#lib/components/Composer.svelte';
	import InviteDialog from '#lib/components/InviteDialog.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import { dateTime, monthDay } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Event, InviteCandidate, UserRef } from '#lib/types.ts';
	import { Avatar, Button, Card, Dialog, Menu, PageHeader } from '#lib/ui/index.ts';
	import EventForm from '../EventForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	const e = $derived(data.event);
	// RSVP is shown optimistically; these follow the server's numbers whenever the page data changes
	let mine = $state(untrack(() => data.event.my_rsvp));
	let counts = $state(untrack(() => ({ going: data.event.going, interested: data.event.interested })));
	$effect.pre(() => {
		posts = data.posts;
		mine = data.event.my_rsvp;
		counts = { going: data.event.going, interested: data.event.interested };
	});
	const isHost = $derived(e.host.id === data.me.id);
	const d = $derived(monthDay(e.starts_at));
	let editing = $state(false);
	let confirmDelete = $state(false);
	let reporting = $state(false);
	let deleting = $state(false);

	async function rsvp(status: 'going' | 'interested' | null) {
		const prev = { mine, counts: { ...counts } };
		if (mine) counts[mine]--;
		if (status) counts[status]++;
		mine = status;
		try {
			await api(`/events/${e.id}/rsvp`, status ? { method: 'PUT', body: { status } } : { method: 'DELETE' });
			invalidateAll();
		} catch (err) {
			mine = prev.mine;
			counts = prev.counts;
			toast(errorText(err), { tone: 'error' });
		}
	}
	async function remove() {
		deleting = true;
		try {
			await api(`/events/${e.id}`, { method: 'DELETE' });
			toast(m.deleted());
			goto('/events');
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			deleting = false;
		}
	}
	const going = $derived(data.attendees.filter((a) => a.status === 'going'));

	let inviting = $state(false);
	/** The community's members (community events) or your friends, after those already invited. */
	async function loadInvites(): Promise<InviteCandidate[]> {
		const [people, invited] = await Promise.all([
			e.community
				? api<{ user: UserRef }[]>(`/communities/${e.community.slug}/members`).then((ms) => ms.map((x) => x.user))
				: api<UserRef[]>(`/users/${data.me.id}/friends`),
			api<UserRef[]>(`/events/${e.id}/invites`)
		]);
		const skip = new Set([data.me.id, e.host.id, ...invited.map((u) => u.id)]);
		return [
			...invited.map((user) => ({ user, invited: true })),
			...people.filter((u) => !skip.has(u.id)).map((user) => ({ user, invited: false }))
		];
	}
</script>

<svelte:head><title>{e.title} · Zencial</title></svelte:head>

{#if editing}
	<PageHeader title={m.edit()} />
	<EventForm
		initial={e}
		submitLabel={m.save()}
		oncancel={() => (editing = false)}
		onsubmit={async (v) => {
			await api<Event>(`/events/${e.id}`, { method: 'PATCH', body: { ...v, cover_id: v.cover_id ?? '' } });
			editing = false;
			await invalidateAll();
			toast(m.saved());
		}}
	/>
{:else}
	<div class="back">
		<Button variant="ghost" size="sm" href="/events"><ArrowLeft size={16} /> {m.events_title()}</Button>
	</div>
	<article class="event">
		<div class={['cover', !e.cover_id && 'spruce-field']}>
			{#if e.cover_id}
				<img src={mediaUrl(e.cover_id)} alt="">
			{/if}
			<span class="tile"><span class="mo">{d.month}</span><b>{d.day}</b></span>
		</div>
		<div class="body">
			<div class="top">
				<h1>{e.title}</h1>
				<div class="acts">
					{#if e.can_invite}
						<Button size="sm" onclick={() => (inviting = true)}><UserPlus size={16} /> {m.event_invite()}</Button>
					{/if}
					<Menu label={m.nav_more()}>
						{#if isHost}
							<button role="menuitem" onclick={() => (editing = true)}><Pencil size={18} /> {m.edit()}</button>
							<hr>
							<button role="menuitem" class="danger" onclick={() => (confirmDelete = true)}>
								<Trash2 size={18} /> {m.delete()}
							</button>
						{:else}
							<button role="menuitem" onclick={() => (reporting = true)}><Flag size={18} /> {m.report()}</button>
						{/if}
					</Menu>
				</div>
				<ReportDialog bind:open={reporting} subjectType="event" subjectId={e.id} />
			</div>
			<ul class="facts">
				<li>
					<Clock size={18} />
					<span
						>{dateTime(e.starts_at)}{#if e.ends_at}
							&nbsp;– {dateTime(e.ends_at)}
						{/if}</span
					>
				</li>
				{#if e.location}
					<li><MapPin size={18} /> <span>{e.location}</span></li>
				{/if}
				{#if e.visibility === 'invite_only'}
					<li><Lock size={18} /> <span>{m.event_invite_only()}</span></li>
				{/if}
				<li>
					<Avatar user={e.host} size={20} />
					<span>
						{m.hosted_by({ name: e.host.display_name })}{#if e.community}
							&nbsp;· <a href="/c/{e.community.slug}">{e.community.name}</a>
						{/if}
					</span>
				</li>
			</ul>

			<div class="rsvp" role="group" aria-label={m.going()}>
				<button
					class={['opt', mine === 'going' && 'on']}
					aria-pressed={mine === 'going'}
					onclick={() => rsvp(mine === 'going' ? null : 'going')}
				>
					<Check size={18} /> {m.going()}
					<span class="n">{counts.going}</span>
				</button>
				<button
					class={['opt', mine === 'interested' && 'on']}
					aria-pressed={mine === 'interested'}
					onclick={() => rsvp(mine === 'interested' ? null : 'interested')}
				>
					<Star size={18} /> {m.interested()}
					<span class="n">{counts.interested}</span>
				</button>
			</div>

			{#if e.description}
				<p class="desc">{e.description}</p>
			{/if}

			{#if going.length}
				<div class="faces">
					<span class="faces-label"><UsersRound size={16} /> {m.attendees()}</span>
					<div class="stack-av">
						{#each going.slice(0, 12) as a, i (a.user.id)}
							<a href="/u/{a.user.handle}" title={a.user.display_name} style:z-index={12 - i}
								><Avatar user={a.user} size={36} /></a
							>
						{/each}
						{#if going.length > 12}
							<span class="more">+{going.length - 12}</span>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</article>

	<section class="discussion">
		<h2>{m.discussion()}</h2>
		<Composer
			targetType="event"
			targetId={e.id}
			placeholder={m.composer_placeholder_in({ name: e.title })}
			onposted={(p) => posts.unshift(p)}
		/>
		<PostList bind:posts path="/posts?target_type=event&target_id={e.id}" me={data.me.id} />
	</section>

	<InviteDialog
		bind:open={inviting}
		path="/events/{e.id}/invites"
		load={loadInvites}
		canRemove={isHost}
		onremoved={invalidateAll}
	/>

	<Dialog bind:open={confirmDelete} title={m.delete()}>
		<p>{m.confirm_delete()}</p>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (confirmDelete = false)}>{m.cancel()}</Button>
			<Button variant="danger" loading={deleting} onclick={remove}><Trash2 size={16} /> {m.delete()}</Button>
		{/snippet}
	</Dialog>
{/if}

<style>
	.acts {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.back {
		margin-bottom: var(--s3);
	}
	.event {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
	}
	.cover {
		position: relative;
		aspect-ratio: 5 / 2;
		overflow: hidden;
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		animation: fade-in 700ms var(--ease-out);
	}
	@keyframes fade-in {
		from {
			opacity: 0;
			transform: scale(1.04);
		}
	}
	.tile {
		position: absolute;
		left: var(--s6);
		bottom: calc(var(--s4) * -1);
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 72px;
		overflow: hidden;
		border-radius: var(--r-md);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		line-height: 1;
		animation: tile-in 600ms var(--ease-spring) 200ms both;
	}
	@keyframes tile-in {
		from {
			opacity: 0;
			transform: translateY(16px) rotate(-6deg);
		}
	}
	.mo {
		width: 100%;
		padding: 6px 0;
		background: var(--signal);
		color: var(--on-signal);
		font-size: var(--fs-xs);
		font-weight: 700;
		text-align: center;
	}
	.tile b {
		padding: 8px 0 12px;
		color: var(--text);
		font-size: var(--fs-2xl);
		font-weight: 760;
		font-variant-numeric: tabular-nums;
	}
	.cover:has(.tile) {
		overflow: visible;
	}
	.cover img {
		border-radius: var(--r-lg) var(--r-lg) 0 0;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		padding: var(--s7) var(--s6) var(--s6);
	}
	.top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--s3);
	}
	.facts {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.facts li {
		display: flex;
		align-items: center;
		gap: var(--s3);
	}
	.facts :global(svg) {
		flex: none;
		color: var(--brand);
	}
	.facts a {
		font-weight: 600;
	}
	.rsvp {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--s2);
	}
	.opt {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--s2);
		height: 48px;
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
		color: var(--text);
		font: 650 var(--fs-sm) var(--font);
		cursor: pointer;
		transition:
			background-color var(--t-base) var(--ease-out),
			border-color var(--t-base) var(--ease-out),
			color var(--t-base) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.opt:hover {
		border-color: var(--border-strong);
	}
	.opt:active {
		transform: scale(0.97);
	}
	.opt.on {
		border-color: var(--brand);
		background: var(--brand);
		color: var(--on-brand);
	}
	.opt.on :global(svg) {
		animation: pop 360ms var(--ease-spring);
	}
	.n {
		min-width: 24px;
		padding: 2px 8px;
		border-radius: var(--r-pill);
		background: var(--surface-2);
		color: var(--text-2);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.on .n {
		background: rgb(255 255 255 / 0.2);
		color: inherit;
	}
	.desc {
		color: var(--text-2);
		white-space: pre-wrap;
	}
	.faces {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
		padding-top: var(--s4);
		border-top: 1px solid var(--border);
	}
	.faces-label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--text-3);
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.stack-av {
		display: flex;
		align-items: center;
	}
	.stack-av a {
		position: relative;
		margin-left: -8px;
		border-radius: 50%;
		box-shadow: 0 0 0 3px var(--surface);
		transition: transform var(--t-base) var(--ease-spring);
	}
	.stack-av a:hover {
		z-index: 20 !important;
		transform: translateY(-4px);
	}
	.more {
		margin-left: var(--s2);
		color: var(--text-3);
		font-size: var(--fs-xs);
		font-weight: 650;
	}
	.discussion {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		margin-top: var(--s6);
	}
	@media (max-width: 520px) {
		.body {
			padding: var(--s7) var(--s4) var(--s5);
		}
		.tile {
			left: var(--s4);
		}
	}
</style>
