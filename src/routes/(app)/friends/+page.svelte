<script lang="ts">
	import { UserRow } from '#lib/ui/index.ts';
	import { untrack } from 'svelte';
	import { api } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import FriendButton from '#lib/components/FriendButton.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Friendship, UserRef } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let q = $state('');
	let results = $state<{ user: UserRef; friendship: Friendship }[]>([]);
	let timer: ReturnType<typeof setTimeout>;

	function search() {
		clearTimeout(timer);
		timer = setTimeout(async () => {
			results = q.trim().length < 2 ? [] : await api(`/users?q=${encodeURIComponent(q)}`);
		}, 250);
	}
	const requests = $derived(data.requests);
	let incoming = $state(untrack(() => data.requests?.incoming ?? []));
</script>

<svelte:head><title>{m.nav_friends()} · Zencial</title></svelte:head>

<div class="page-head"><h1>{m.nav_friends()}</h1></div>

<div class="stack">
	{#if data.own}
		<section class="card pad stack">
			<h2>{m.find_people()}</h2>
			<input
				type="search"
				bind:value={q}
				oninput={search}
				placeholder={m.find_people_ph()}
				aria-label={m.find_people()}
			>
			{#if results.length}
				<ul class="people">
					{#each results as r (r.user.id)}
						<li>
							<UserRow user={r.user} sub="@{r.user.handle}" size={40} bold>
								{#snippet trailing()}
									{#if r.friendship !== 'self'}
										<FriendButton userId={r.user.id} state={r.friendship} />
									{/if}
								{/snippet}
							</UserRow>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="card pad stack">
			<h2>{m.friend_requests()}</h2>
			{#if incoming.length}
				<ul class="people">
					{#each incoming as u (u.id)}
						<li>
							<UserRow user={u} size={40} bold>
								{#snippet trailing()}
									<FriendButton userId={u.id} state="incoming" />
								{/snippet}
							</UserRow>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="muted">{m.no_requests()}</p>
			{/if}
			{#if requests?.outgoing.length}
				<h3>{m.sent_requests()}</h3>
				<ul class="people">
					{#each requests.outgoing as u (u.id)}
						<li>
							<UserRow user={u} size={40} bold>
								{#snippet trailing()}
									<FriendButton userId={u.id} state="outgoing" />
								{/snippet}
							</UserRow>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}

	<section class="card pad stack">
		<h2>{data.own ? m.your_friends() : m.friends_label()}</h2>
		{#if data.friends.length}
			<ul class="grid">
				{#each data.friends as u (u.id)}
					<li>
						<a href="/u/{u.handle}"><Avatar user={u} size={56} /><span>{u.display_name}</span></a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">{m.nothing_here()}</p>
		{/if}
	</section>
</div>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.people {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
		gap: var(--s4);
	}
	.grid a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--s2);
		text-align: center;
		text-decoration: none;
		font-size: 14px;
		font-weight: 500;
	}
</style>
