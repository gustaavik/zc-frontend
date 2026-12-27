<script lang="ts">
	import { Ban, CalendarDays, Flag, Lock, MapPin, MessageSquare, Pencil, Users } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import Composer from '#lib/components/Composer.svelte';
	import FriendButton from '#lib/components/FriendButton.svelte';
	import ModTools from '#lib/components/ModTools.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import Supporter from '#lib/components/Supporter.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import { dateShort } from '#lib/format.ts';
	import { reduced } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Conversation, UserRef } from '#lib/types.ts';
	import { Avatar, Button, Card, Dialog, Menu, Skeleton } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	let friends = $state<UserRef[] | null>(null);
	let messaging = $state(false);
	$effect.pre(() => {
		posts = data.posts;
	});
	const p = $derived(data.profile);
	// Arriving by a morph from a clicked avatar: skip the entrance animations, the morph is the entrance
	const arrived = typeof document !== 'undefined' && !!document.documentElement.dataset.morph;

	$effect(() => {
		friends = null;
		if (!p.can_see_friends) return;
		api<UserRef[]>(`/users/${p.id}/friends`).then(
			(f) => (friends = f.slice(0, 9)),
			() => (friends = [])
		);
	});

	async function message() {
		messaging = true;
		try {
			const c = await api<Conversation>('/conversations', { method: 'POST', body: { user_ids: [p.id] } });
			goto(`/messages/${c.id}`);
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			messaging = false;
		}
	}

	let reporting = $state(false);
	let blockOpen = $state(false);
	let blocking = $state(false);
	async function block() {
		blocking = true;
		try {
			await api(`/blocks/${p.id}`, { method: 'PUT' });
			toast(m.blocked_done());
			goto('/'); // this profile is gone for both now
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			blocking = false;
		}
	}

	// The cover drifts at a third of the scroll speed while it's on screen
	function parallax(node: HTMLElement) {
		if (reduced()) return;
		let frame = 0;
		let visible = true;
		const io = new IntersectionObserver((e) => (visible = e[0].isIntersecting));
		io.observe(node.parentElement!);
		const onscroll = () => {
			if (!visible || frame) return;
			frame = requestAnimationFrame(() => {
				// Only once its top has left the screen, or the gap above it would show
				const gone = Math.max(0, -node.parentElement!.getBoundingClientRect().top);
				node.style.transform = `translate3d(0, ${gone * 0.3}px, 0)`;
				frame = 0;
			});
		};
		addEventListener('scroll', onscroll, { passive: true });
		return () => {
			io.disconnect();
			removeEventListener('scroll', onscroll);
			cancelAnimationFrame(frame);
		};
	}
</script>

<svelte:head><title>{p.display_name} · Zencial</title></svelte:head>

<div class="profile wide-page">
	<section class={['hero', arrived && 'arrived']}>
		<div class={['cover', !p.cover_id && 'spruce-field']}>
			{#if p.cover_id}
				<img src={mediaUrl(p.cover_id)} alt="" {@attach parallax}>
			{/if}
			<div class="shade"></div>
			<div class="id">
				<span class="av"><Avatar user={p} size={120} ring /></span>
				<div class="names">
					<h1>
						{p.display_name}{#if p.verified}
							<Verified size={24} />
						{/if}{#if p.supporter}
							<Supporter size={24} />
						{/if}
					</h1>
					<p class="handle">@{p.handle}</p>
				</div>
			</div>
		</div>
		<div class="bar">
			<p class="facts">
				{#if p.can_see_friends}
					<a href="/friends?user={p.id}"><strong>{p.friend_count}</strong> {m.friends_label().toLowerCase()}</a>
				{/if}
				{#if p.location}
					<span><MapPin size={14} /> {p.location}</span>
				{/if}
				<span><CalendarDays size={14} /> {m.joined({ date: dateShort(p.created_at) })}</span>
			</p>
			<div class="actions">
				{#if p.friendship === 'self'}
					<Button href="/settings"><Pencil size={16} /> {m.edit_profile()}</Button>
				{:else}
					{#if p.accepts_requests || p.friendship !== 'none'}
						{#key p.id}
							<FriendButton userId={p.id} state={p.friendship} />
						{/key}
					{/if}
					<Button loading={messaging} onclick={message}><MessageSquare size={16} /> {m.message()}</Button>
					<Menu label={m.nav_more()}>
						<button role="menuitem" onclick={() => (reporting = true)}><Flag size={18} /> {m.report()}</button>
						<button role="menuitem" class="danger" onclick={() => (blockOpen = true)}>
							<Ban size={18} /> {m.block()}
						</button>
					</Menu>
				{/if}
			</div>
		</div>
	</section>

	{#if data.me.is_admin && p.friendship !== 'self'}
		{#key p.id}
			<ModTools
				user={p}
				onremoved={invalidateAll}
				onrenamed={(handle) => goto(`/u/${handle}`, { replaceState: true, invalidateAll: true })}
			/>
		{/key}
	{/if}

	<div class="body">
		<aside class="intro">
			{#if p.bio}
				<Card title={m.about()}><p class="bio">{p.bio}</p></Card>
			{/if}
			<Card title={m.friends_label()} href={p.can_see_friends ? `/friends?user=${p.id}` : undefined}>
				{#snippet action()}
					{#if p.can_see_friends}
						<span class="count">{p.friend_count}</span>
					{/if}
				{/snippet}
				{#if !p.can_see_friends}
					<p class="muted"><Lock size={16} /> {m.profile_friends_hidden()}</p>
				{:else if friends === null}
					<div class="fgrid">
						{#each Array(6) as _}
							<Skeleton h="72px" r="var(--r-sm)" />
						{/each}
					</div>
				{:else if friends.length}
					<ul class="fgrid">
						{#each friends as f (f.id)}
							<li>
								<a href="/u/{f.handle}">
									<Avatar user={f} size={56} />
									<span>{f.display_name.split(' ')[0]}</span>
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="muted"><Users size={16} /> {m.nothing_here()}</p>
				{/if}
			</Card>
		</aside>

		<div class="posts">
			{#if p.friendship === 'self'}
				<Composer onposted={(x) => posts.unshift(x)} />
			{/if}
			{#if p.can_see_posts}
				{#key p.id}
					<PostList bind:posts path="/posts?target_type=profile&target_id={p.id}" me={data.me.id} />
				{/key}
			{:else}
				<Card
					><p class="muted"><Lock size={16} /> {m.profile_posts_hidden()}</p></Card
				>
			{/if}
		</div>
	</div>
</div>

{#if p.friendship !== 'self'}
	<ReportDialog bind:open={reporting} subjectType="user" subjectId={p.id} />
	<Dialog bind:open={blockOpen} title={m.block_title({ name: p.display_name })}>
		<p>{m.block_text()}</p>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (blockOpen = false)}>{m.cancel()}</Button>
			<Button variant="danger" loading={blocking} onclick={block}><Ban size={16} /> {m.block()}</Button>
		{/snippet}
	</Dialog>
{/if}

<style>
	.profile {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
	}

	/* ── Cover hero ── */
	.hero {
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
	}
	.cover {
		position: relative;
		aspect-ratio: 5 / 2;
		border-radius: var(--r-lg) var(--r-lg) 0 0;
		overflow: hidden;
		isolation: isolate;
	}
	:global(:root[data-morph]) .av {
		view-transition-name: profile-av;
	}
	:global(:root[data-morph~="cover"]) .cover {
		view-transition-name: profile-cover;
	}
	.arrived .av,
	.arrived .cover img {
		animation: none;
	}
	.cover img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		will-change: transform;
		animation: cover-in 900ms var(--ease-out);
	}
	@keyframes cover-in {
		from {
			opacity: 0;
			transform: scale(1.08);
		}
	}
	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, transparent 35%, rgb(4 32 26 / 0.25) 60%, rgb(4 32 26 / 0.85) 100%);
	}
	.id {
		position: absolute;
		inset: auto var(--s7) var(--s5);
		display: flex;
		align-items: flex-end;
		gap: var(--s5);
		color: #fff;
	}
	.av {
		flex: none;
		border-radius: 50%;
		animation: av-in 600ms var(--ease-spring) 120ms both;
	}
	.av :global(.ring) {
		box-shadow: 0 0 0 4px rgb(255 255 255 / 0.9);
	}
	@keyframes av-in {
		from {
			opacity: 0;
			transform: scale(0.7);
		}
	}
	/* the cover is dark in both themes */
	.names :global(.s) {
		color: var(--heather-300);
	}
	.names {
		min-width: 0;
		padding-bottom: var(--s2);
		animation: rise var(--t-slow) var(--ease-out) 220ms both;
	}
	h1 {
		display: flex;
		align-items: center;
		gap: var(--s2);
		font-size: var(--fs-3xl);
		font-weight: 760;
		letter-spacing: -0.035em;
		text-shadow: 0 2px 16px rgb(0 0 0 / 0.3);
	}
	h1 :global(.v) {
		color: #fff;
	}
	.handle {
		color: rgb(255 255 255 / 0.85);
		font-size: var(--fs-sm);
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3) var(--s5);
		padding: var(--s4) var(--s7);
	}
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2) var(--s5);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.facts span,
	.facts a {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		text-decoration: none;
	}
	.facts a:hover {
		color: var(--brand);
	}
	.facts strong {
		color: var(--text);
		font-variant-numeric: tabular-nums;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}

	/* ── Body ── */
	.body {
		display: grid;
		gap: var(--s5);
	}
	.intro,
	.posts {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		min-width: 0;
	}
	.bio {
		white-space: pre-wrap;
		color: var(--text-2);
	}
	.muted {
		display: flex;
		align-items: center;
		gap: 6px;
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.count {
		color: var(--text-3);
		font-size: var(--fs-sm);
		font-variant-numeric: tabular-nums;
	}
	.fgrid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: var(--s2);
	}
	.fgrid a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: var(--s2) 0;
		border-radius: var(--r-sm);
		font-size: var(--fs-xs);
		font-weight: 550;
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.fgrid a:hover {
		background: var(--surface-2);
	}
	.fgrid span {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* The intro stays a single card row on small screens: bio first, friends after the posts would be lost */
	@media (min-width: 1180px) {
		.body {
			grid-template-columns: 320px minmax(0, 1fr);
			align-items: start;
		}
		.intro {
			position: sticky;
			top: calc(var(--topbar) + var(--s6));
		}
	}
	@media (max-width: 640px) {
		.hero {
			margin: calc(var(--s4) * -1) calc(var(--s3) * -1) 0;
			border-width: 0 0 1px;
			border-radius: 0;
		}
		.cover {
			border-radius: 0;
		}
		.id {
			inset: auto var(--s4) var(--s4);
			gap: var(--s3);
		}
		.av :global(.ui-av) {
			--size: 84px !important;
		}
		h1 {
			font-size: var(--fs-2xl);
		}
		.bar {
			padding: var(--s4);
		}
	}
</style>
