<script lang="ts">
	import { CalendarDays, Search, SearchX } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import CommunityCard from '#lib/components/CommunityCard.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import PostCard from '#lib/components/PostCard.svelte';
	import { dateTime } from '#lib/format.ts';
	import { fade, rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community, Listing } from '#lib/types.ts';
	import { Card, Chip, EmptyState, UserRow } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let q = $derived(data.q);
	const r = $derived(data.results);
	const empty = $derived(
		r && !r.people.length && !r.posts.length && !r.communities.length && !r.events.length && !r.listings.length
	);
	const types = $derived([
		['', m.nav_search()],
		['people', m.search_people()],
		['posts', m.search_posts()],
		['communities', m.search_communities()],
		['events', m.search_events()],
		['listings', m.search_listings()]
	]);
	const show = (t: string) => !data.type || data.type === t;
	const link = (t: string) => `/search?q=${encodeURIComponent(data.q)}${t ? `&type=${t}` : ''}`;
</script>

<svelte:head><title>{m.search_title()} · Zencial</title></svelte:head>

<form
	role="search"
	class="bar"
	onsubmit={(e) => {
		e.preventDefault();
		if (q.trim()) goto(`/search?q=${encodeURIComponent(q)}`);
	}}
>
	<Search size={22} />
	<!-- svelte-ignore a11y_autofocus -->
	<input
		type="search"
		bind:value={q}
		placeholder={m.search_placeholder()}
		aria-label={m.nav_search()}
		autofocus={!data.q}
	>
</form>

{#if r}
	<nav class="chips" aria-label={m.nav_search()}>
		{#each types as [t, label] (t)}
			<Chip href={link(t)} selected={data.type === t}>{label}</Chip>
		{/each}
	</nav>

	{#key data.q + data.type}
		<div class="results" in:fade={{ duration: 180 }}>
			{#if empty}
				<Card><EmptyState icon={SearchX} text={m.no_results({ q: data.q })} /></Card>
			{/if}

			{#if show('people') && r.people.length}
				<Card title={data.type ? undefined : m.search_people()} href={data.type ? undefined : link('people')}>
					<ul class="rows">
						{#each r.people as u, i (u.id)}
							<li {@attach (n) => rise(n, i)}><UserRow user={u} sub="@{u.handle}" size={44} /></li>
						{/each}
					</ul>
				</Card>
			{/if}

			{#if show('communities') && r.communities.length}
				<Card
					title={data.type ? undefined : m.search_communities()}
					href={data.type ? undefined : link('communities')}
					flush
				>
					<ul class="divided">
						{#each r.communities as c (c.id)}
							<li><CommunityCard c={c as unknown as Community} /></li>
						{/each}
					</ul>
				</Card>
			{/if}

			{#if show('events') && r.events.length}
				<Card title={data.type ? undefined : m.search_events()} href={data.type ? undefined : link('events')} flush>
					<ul class="divided">
						{#each r.events as e (e.id)}
							<li>
								<a class="event" href="/events/{e.id}">
									<span class="ic"><CalendarDays size={20} /></span>
									<span>
										<strong>{e.title}</strong>
										<span class="sub"
											>{dateTime(e.starts_at)}{#if e.location}
												&nbsp;· {e.location}
											{/if}</span
										>
									</span>
								</a>
							</li>
						{/each}
					</ul>
				</Card>
			{/if}

			{#if show('listings') && r.listings.length}
				<section>
					{#if !data.type}
						<h2 class="h"><a href={link('listings')}>{m.search_listings()}</a></h2>
					{/if}
					<ul class="grid">
						{#each r.listings as l, i (l.id)}
							<li {@attach (n) => rise(n, i)}><ListingCard l={l as Listing} /></li>
						{/each}
					</ul>
				</section>
			{/if}

			{#if show('posts') && r.posts.length}
				<section class="posts">
					{#if !data.type}
						<h2 class="h"><a href={link('posts')}>{m.search_posts()}</a></h2>
					{/if}
					{#each r.posts as post, i (post.id)}
						<PostCard bind:post={r.posts[i]} me={data.me.id} />
					{/each}
				</section>
			{/if}
		</div>
	{/key}
{:else}
	<Card><EmptyState icon={Search} text={m.search_placeholder()} /></Card>
{/if}

<style>
	.bar {
		display: flex;
		align-items: center;
		gap: var(--s3);
		height: 56px;
		margin-bottom: var(--s4);
		padding-left: var(--s5);
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		background: var(--surface);
		color: var(--text-3);
		transition:
			border-color var(--t-fast) var(--ease-out),
			box-shadow var(--t-fast) var(--ease-out);
	}
	.bar:focus-within {
		border-color: var(--brand);
		box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand) 16%, transparent);
	}
	.bar input {
		height: 100%;
		border: 0 !important;
		background: none !important;
		box-shadow: none !important;
		font-size: var(--fs-lg);
	}
	.chips {
		display: flex;
		gap: var(--s2);
		margin: 0 calc(var(--s3) * -1) var(--s4);
		padding: 0 var(--s3);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.results {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.divided {
		padding-bottom: var(--s2);
	}
	.divided li + li {
		border-top: 1px solid var(--border);
	}
	.event {
		display: flex;
		align-items: center;
		gap: var(--s4);
		padding: var(--s3) var(--s5);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.event:hover {
		background: var(--surface-2);
	}
	.event > span:last-child {
		display: flex;
		flex-direction: column;
	}
	.ic {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: var(--r-sm);
		background: var(--brand-soft);
		color: var(--brand);
	}
	.sub {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.h {
		margin-bottom: var(--s3);
		font-size: var(--fs-md);
	}
	.h a {
		text-decoration: none;
	}
	.h a:hover {
		color: var(--brand);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: var(--s3);
	}
	.posts {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
</style>
