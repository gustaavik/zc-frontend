<script lang="ts">
	import { CalendarPlus, Flag, Globe, Lock, LockKeyhole, Plus, UserPlus, Users } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import Composer from '#lib/components/Composer.svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import ImageField from '#lib/components/ImageField.svelte';
	import InviteDialog from '#lib/components/InviteDialog.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import { fade } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { InviteCandidate, UserRef } from '#lib/types.ts';
	import { Badge, Button, Card, Dialog, EmptyState, Field, Menu, Tabs, UserRow } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	$effect.pre(() => {
		posts = data.posts;
	});
	const c = $derived(data.c);
	let busy = $state('');
	let reporting = $state(false);
	let inviting = $state(false);

	async function act(key: string, path: string, method = 'POST', body?: unknown) {
		busy = key;
		try {
			await api(path, { method, body });
			await invalidateAll();
			return true;
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			return false;
		} finally {
			busy = '';
		}
	}

	let edit = $state(
		untrack(() => ({
			name: data.c.name,
			description: data.c.description,
			visibility: data.c.visibility,
			avatar_id: data.c.avatar_id,
			cover_id: data.c.cover_id
		}))
	);
	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (await act('save', `/communities/${c.slug}`, 'PATCH', edit)) toast(m.saved());
	}

	let kicking = $state<UserRef | null>(null);
	let kickOpen = $state(false);
	async function kick() {
		kickOpen = false;
		if (kicking) await act('kick', `/communities/${c.slug}/members/${kicking.id}`, 'DELETE');
	}

	const roleLabel = (r: string) => ({ owner: m.role_owner(), moderator: m.role_moderator() })[r] ?? '';
	const tabs = $derived([
		['posts', m.posts()],
		['members', m.members()],
		['market', m.market_title()],
		['about', m.about()]
	]);
</script>

<svelte:head><title>{c.name} · Zencial</title></svelte:head>

<section class="hero">
	<div
		class={['cover', !c.cover_id && 'spruce-field']}
		style:background-image={c.cover_id ? `url(${mediaUrl(c.cover_id)})` : undefined}
	>
		<div class="shade"></div>
	</div>
	<div class="info">
		<span class="logo" style:background-image={c.avatar_id ? `url(${mediaUrl(c.avatar_id)})` : undefined}>
			{#if !c.avatar_id}
				{c.name[0]}
			{/if}
		</span>
		<div class="title">
			<h1>{c.name}</h1>
			<p class="meta">
				{#if c.supporters_only}
					<Lock size={14} /> {m.supporters_only()}
				{:else if c.visibility === 'private'}
					<Lock size={14} /> {m.private()}
				{:else}
					<Globe size={14} /> {m.public()}
				{/if}
				<span>·</span>
				<Users size={14} /> {m.members_count({ count: c.member_count })}
			</p>
		</div>
		<div class="join">
			{#if c.can_invite}
				<Button onclick={() => (inviting = true)}><UserPlus size={16} /> {m.event_invite()}</Button>
			{/if}
			{#if !c.my_role && !c.can_join}
				<Button variant="primary" href="/membership">{m.become_supporter()}</Button>
			{:else if !c.my_role}
				<Button variant="primary" loading={busy === 'join'} onclick={() => act('join', `/communities/${c.slug}/join`)}>
					{c.visibility === 'public' || c.supporters_only || c.invited ? m.join() : m.request_join()}
				</Button>
			{:else if c.my_role === 'pending'}
				<Button variant="soft" loading={busy === 'leave'} onclick={() => act('leave', `/communities/${c.slug}/leave`)}
					>{m.pending()}</Button
				>
			{:else if c.my_role !== 'owner'}
				<Button loading={busy === 'leave'} onclick={() => act('leave', `/communities/${c.slug}/leave`)}
					>{m.leave()}</Button
				>
			{:else}
				<Badge tone="soft">{m.role_owner()}</Badge>
			{/if}
			{#if c.my_role !== 'owner'}
				<Menu label={m.nav_more()}>
					<button role="menuitem" onclick={() => (reporting = true)}><Flag size={18} /> {m.report()}</button>
				</Menu>
			{/if}
		</div>
	</div>
	{#if c.description}
		<p class="desc">{c.description}</p>
	{/if}
	<div class="tabs">
		<Tabs noscroll items={tabs.map(([key, label]) => ({ href: `?tab=${key}`, label, current: data.tab === key }))} />
	</div>
</section>

{#key data.tab}
	<div class="body" in:fade={{ duration: 200 }}>
		{#if !data.canSee}
			<Card
				><EmptyState icon={LockKeyhole} text={c.supporters_only ? m.supporters_locked() : m.private_locked()} /></Card
			>
		{:else if data.tab === 'posts'}
			{#if data.member}
				<Composer
					targetType="community"
					targetId={c.id}
					placeholder={m.composer_placeholder_in({ name: c.name })}
					onposted={(p) => posts.unshift(p)}
				/>
			{/if}
			<PostList bind:posts path="/posts?target_type=community&target_id={c.id}" me={data.me.id} />
		{:else if data.tab === 'members'}
			{#if data.pending.length}
				<Card title={m.pending_members()}>
					<ul class="people">
						{#each data.pending as p (p.user.id)}
							<li>
								<UserRow user={p.user} size={40}>
									{#snippet trailing()}
										<Button
											size="sm"
											variant="primary"
											onclick={() => act('a' + p.user.id, `/communities/${c.slug}/members/${p.user.id}`, 'PUT', {})}
											loading={busy === 'a' + p.user.id}
											>{m.approve()}</Button
										>
										<Button
											size="sm"
											onclick={() => act('d' + p.user.id, `/communities/${c.slug}/members/${p.user.id}`, 'DELETE')}
											loading={busy === 'd' + p.user.id}
											>{m.decline()}</Button
										>
									{/snippet}
								</UserRow>
							</li>
						{/each}
					</ul>
				</Card>
			{/if}
			<Card title={m.members()}>
				{#snippet action()}
					<span class="count">{c.member_count}</span>
				{/snippet}
				<ul class="people">
					{#each data.members as mem (mem.user.id)}
						<li>
							<UserRow user={mem.user} sub={roleLabel(mem.role) || undefined} size={40}>
								{#snippet trailing()}
									{#if data.isMod && mem.role !== 'owner' && mem.user.id !== data.me.id}
										{#if c.my_role === 'owner'}
											<Button
												size="sm"
												variant="ghost"
												loading={busy === 'r' + mem.user.id}
												onclick={() =>
													act('r' + mem.user.id, `/communities/${c.slug}/members/${mem.user.id}`, 'PUT', {
														role: mem.role === 'moderator' ? 'member' : 'moderator'
													})}
											>
												{mem.role === 'moderator' ? m.remove_mod() : m.make_mod()}
											</Button>
										{/if}
										{#if mem.role === 'member' || c.my_role === 'owner'}
											<Button size="sm" variant="danger" onclick={() => ((kicking = mem.user), (kickOpen = true))}
												>{m.kick()}</Button
											>
										{/if}
									{/if}
								{/snippet}
							</UserRow>
						</li>
					{/each}
				</ul>
			</Card>
		{:else if data.tab === 'market'}
			<Card title={m.market_title()}>
				{#snippet action()}
					{#if data.member}
						<Button size="sm" href="/marketplace/new?community={c.id}"><Plus size={14} /> {m.new_listing()}</Button>
					{/if}
				{/snippet}
				{#if data.listings.length}
					<ul class="grid">
						{#each data.listings as l (l.id)}
							<li><ListingCard {l} /></li>
						{/each}
					</ul>
				{:else}
					<EmptyState compact text={m.nothing_here()} />
				{/if}
			</Card>
		{:else}
			<Card title={m.events_title()} flush>
				{#snippet action()}
					{#if data.member}
						<Button size="sm" href="/events/new?community={c.id}"><CalendarPlus size={14} /> {m.new_event()}</Button>
					{/if}
				{/snippet}
				<ul class="events">
					{#each data.events as e (e.id)}
						<li><EventRow {e} /></li>
					{:else}
						<li><EmptyState compact text={m.nothing_here()} /></li>
					{/each}
				</ul>
			</Card>
			{#if data.isMod}
				<Card title={m.settings_community()}>
					<form class="form" onsubmit={save}>
						<Field label={m.community_name()}>
							{#snippet children(a)}
								<input {...a} bind:value={edit.name} required maxlength="80">
							{/snippet}
						</Field>
						<Field label={m.description()}>
							{#snippet children(a)}
								<textarea {...a} bind:value={edit.description} maxlength="2000"></textarea>
							{/snippet}
						</Field>
						{#if !c.supporters_only}
							<Field label={m.visibility()}>
								{#snippet children(a)}
									<select {...a} bind:value={edit.visibility}>
										<option value="public">{m.public()}</option>
										<option value="private">{m.private()}</option>
									</select>
								{/snippet}
							</Field>
						{/if}
						<ImageField bind:value={edit.avatar_id} label={m.avatar()} square />
						<ImageField bind:value={edit.cover_id} label={m.cover()} wide />
						<div><Button variant="primary" loading={busy === 'save'}>{m.save()}</Button></div>
					</form>
				</Card>
			{/if}
		{/if}
	</div>
{/key}

<ReportDialog bind:open={reporting} subjectType="community" subjectId={c.id} />
<InviteDialog
	bind:open={inviting}
	path="/communities/{c.slug}/invites"
	load={() => api<InviteCandidate[]>(`/communities/${c.slug}/invites`)}
/>

<Dialog bind:open={kickOpen} title={m.kick()}>
	{#if kicking}
		<p>{kicking.display_name}</p>
	{/if}
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (kickOpen = false)}>{m.cancel()}</Button>
		<Button variant="danger" onclick={kick}>{m.kick()}</Button>
	{/snippet}
</Dialog>

<style>
	.hero {
		margin-bottom: var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
	}
	.cover {
		position: relative;
		aspect-ratio: 5 / 2;
		background-position: center;
		background-size: cover;
		animation: fade-in 700ms var(--ease-out);
	}
	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}
	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, transparent 50%, rgb(4 32 26 / 0.35));
	}
	.info {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--s4);
		padding: 0 var(--s5);
	}
	/* Fills its row, so on phones the menu opens from the right edge and stays on screen */
	.join {
		display: flex;
		flex: 1 0 auto;
		align-items: center;
		justify-content: flex-end;
		gap: var(--s2);
	}
	.logo {
		display: grid;
		flex: none;
		place-items: center;
		width: 88px;
		height: 88px;
		margin-top: -44px;
		border: 4px solid var(--surface);
		border-radius: var(--r-lg);
		background: var(--brand-soft) center / cover;
		color: var(--brand);
		font-size: var(--fs-2xl);
		font-weight: 760;
		animation: pop 500ms var(--ease-spring) 150ms both;
	}
	/* Takes the free width before .join does; .join only grows once it wraps to its own row */
	.title {
		flex: 999;
		min-width: 180px;
	}
	h1 {
		font-size: var(--fs-xl);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.desc {
		max-width: 68ch;
		padding: var(--s3) var(--s5) 0;
		color: var(--text-2);
	}
	.tabs {
		margin-top: var(--s2);
		padding: 0 var(--s5);
	}
	.tabs :global(.ui-tabs) {
		border-bottom: 0;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.people {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.people :global(.ui-row) {
		flex-wrap: wrap;
	}
	.count {
		color: var(--text-3);
		font-size: var(--fs-sm);
		font-variant-numeric: tabular-nums;
	}
	.events li + li {
		border-top: 1px solid var(--border);
	}
	.events {
		padding-bottom: var(--s2);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
		gap: var(--s3);
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
</style>
