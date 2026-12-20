<script lang="ts">
	import { goto } from '$app/navigation';
	import Avatar from '#lib/components/Avatar.svelte';
	import CommunityCard from '#lib/components/CommunityCard.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import PostCard from '#lib/components/PostCard.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import { dateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community, Listing } from '#lib/types.ts';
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
		goto(`/search?q=${encodeURIComponent(q)}`);
	}}
>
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
	<nav class="tabs">
		{#each types as [t, label] (t)}
			<a href={link(t)} aria-current={data.type === t ? 'page' : undefined}>{label}</a>
		{/each}
	</nav>

	<div class="stack results">
		{#if empty}
			<p class="muted">{m.no_results({ q: data.q })}</p>
		{/if}

		{#if show('people') && r.people.length}
			<section class="stack">
				{#if !data.type}
					<h2>{m.search_people()}</h2>
				{/if}
				<div class="card list-divided">
					{#each r.people as u (u.id)}
						<a class="person" href="/u/{u.handle}"
							><Avatar user={u} /><span
								><strong>{u.display_name}</strong>
								{#if u.verified}
									<Verified />
								{/if}<br><span class="small muted">@{u.handle}</span></span
							></a
						>
					{/each}
				</div>
			</section>
		{/if}

		{#if show('communities') && r.communities.length}
			<section class="stack">
				{#if !data.type}
					<h2>{m.search_communities()}</h2>
				{/if}
				<div class="card list-divided">
					{#each r.communities as c (c.id)}
						<CommunityCard c={c as unknown as Community} />
					{/each}
				</div>
			</section>
		{/if}

		{#if show('events') && r.events.length}
			<section class="stack">
				{#if !data.type}
					<h2>{m.search_events()}</h2>
				{/if}
				<div class="card list-divided">
					{#each r.events as e (e.id)}
						<a class="person" href="/events/{e.id}"
							><span
								><strong>{e.title}</strong><br><span class="small muted"
									>{dateTime(e.starts_at)}{#if e.location}
										· {e.location}
									{/if}</span
								></span
							></a
						>
					{/each}
				</div>
			</section>
		{/if}

		{#if show('listings') && r.listings.length}
			<section class="stack">
				{#if !data.type}
					<h2>{m.search_listings()}</h2>
				{/if}
				<div class="grid">
					{#each r.listings as l (l.id)}
						<ListingCard l={l as Listing} />
					{/each}
				</div>
			</section>
		{/if}

		{#if show('posts') && r.posts.length}
			<section class="stack">
				{#if !data.type}
					<h2>{m.search_posts()}</h2>
				{/if}
				{#each r.posts as post, i (post.id)}
					<PostCard bind:post={r.posts[i]} me={data.me.id} />
				{/each}
			</section>
		{/if}
	</div>
{/if}

<style>
	.bar {
		margin-bottom: var(--s4);
	}
	.bar input {
		padding: 12px 16px;
		border-radius: 24px;
		font-size: 17px;
	}
	.results {
		margin-top: var(--s5);
		gap: var(--s6);
	}
	.person {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3) var(--s4);
		text-decoration: none;
	}
	.person:hover {
		background: var(--sunk);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--s4);
	}
</style>
