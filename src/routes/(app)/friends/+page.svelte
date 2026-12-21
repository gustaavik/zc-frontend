<script lang="ts">
	import { Search, UserPlus, Users } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { api } from '#lib/api.ts';
	import FriendButton from '#lib/components/FriendButton.svelte';
	import { fade, rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Friendship, UserRef } from '#lib/types.ts';
	import { Avatar, Button, Card, EmptyState, PageHeader, Skeleton, Tabs, UserRow } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let q = $state('');
	let results = $state<{ user: UserRef; friendship: Friendship }[]>([]);
	let searching = $state(false);
	let timer: ReturnType<typeof setTimeout>;
	const incoming = untrack(() => data.requests?.incoming ?? []);
	let tab = $state(untrack(() => (incoming.length ? 'requests' : 'friends')));

	function search() {
		clearTimeout(timer);
		searching = q.trim().length >= 2;
		timer = setTimeout(async () => {
			const asked = q;
			const found =
				asked.trim().length < 2
					? []
					: await api<typeof results>(`/users?q=${encodeURIComponent(asked)}`).catch(() => []);
			if (asked !== q) return; // a newer search is on its way; don't let this slower reply overwrite it
			results = found;
			searching = false;
		}, 250);
	}
</script>

<svelte:head><title>{m.nav_friends()} · Zencial</title></svelte:head>

<PageHeader
	title={data.own ? m.nav_friends() : m.friends_label()}
	sub={m.friends_count({ count: data.friends.length })}
/>

{#if data.own}
	<div class="tabs">
		<Tabs
			variant="pill"
			onselect={(k) => (tab = k)}
			items={[
				{ key: 'friends', label: m.your_friends(), current: tab === 'friends' },
				{ key: 'requests', label: m.friend_requests(), current: tab === 'requests', count: incoming.length },
				{ key: 'find', label: m.find_people(), current: tab === 'find' }
			]}
		/>
	</div>
{/if}

{#key tab}
	<div class="panel" in:fade={{ duration: 180 }}>
		{#if tab === 'find'}
			<Card>
				<label class="q">
					<Search size={18} />
					<!-- svelte-ignore a11y_autofocus -->
					<input
						type="search"
						bind:value={q}
						oninput={search}
						placeholder={m.find_people_ph()}
						aria-label={m.find_people()}
						autofocus
					>
				</label>
				{#if searching}
					<ul class="people">
						{#each Array(3) as _}
							<li class="sk"><Skeleton circle h="44px" /><Skeleton w="40%" /></li>
						{/each}
					</ul>
				{:else if results.length}
					<ul class="people">
						{#each results as r, i (r.user.id)}
							<li {@attach (n) => rise(n, i)}>
								<UserRow user={r.user} sub="@{r.user.handle}" size={44}>
									{#snippet trailing()}
										{#if r.friendship !== 'self'}
											<FriendButton userId={r.user.id} state={r.friendship} size="sm" />
										{/if}
									{/snippet}
								</UserRow>
							</li>
						{/each}
					</ul>
				{:else if q.trim().length >= 2}
					<EmptyState compact text={m.no_results({ q })} />
				{/if}
			</Card>
		{:else if tab === 'requests'}
			<Card title={m.friend_requests()}>
				{#if incoming.length}
					<ul class="people">
						{#each incoming as u (u.id)}
							<li>
								<UserRow user={u} sub="@{u.handle}" size={44}>
									{#snippet trailing()}
										<FriendButton userId={u.id} state="incoming" size="sm" />
									{/snippet}
								</UserRow>
							</li>
						{/each}
					</ul>
				{:else}
					<EmptyState compact icon={UserPlus} text={m.no_requests()} />
				{/if}
			</Card>
			{#if data.requests?.outgoing.length}
				<Card title={m.sent_requests()}>
					<ul class="people">
						{#each data.requests.outgoing as u (u.id)}
							<li>
								<UserRow user={u} sub="@{u.handle}" size={44}>
									{#snippet trailing()}
										<FriendButton userId={u.id} state="outgoing" size="sm" />
									{/snippet}
								</UserRow>
							</li>
						{/each}
					</ul>
				</Card>
			{/if}
		{:else if data.friends.length}
			<ul class="grid">
				{#each data.friends as u, i (u.id)}
					<li {@attach (n) => rise(n, i)}>
						<a href="/u/{u.handle}">
							<Avatar user={u} size={72} />
							<strong>{u.display_name}</strong>
							<span>@{u.handle}</span>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<Card>
				<EmptyState icon={Users} text={m.nothing_here()}>
					{#snippet action()}
						{#if data.own}
							<Button variant="primary" onclick={() => (tab = 'find')}><Search size={16} /> {m.find_people()}</Button>
						{/if}
					{/snippet}
				</EmptyState>
			</Card>
		{/if}
	</div>
{/key}

<style>
	.tabs {
		margin-bottom: var(--s4);
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.q {
		display: flex;
		align-items: center;
		gap: var(--s2);
		padding-left: var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		background: var(--surface-2);
		color: var(--text-3);
	}
	.q:focus-within {
		border-color: var(--brand);
		background: var(--surface);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 18%, transparent);
	}
	.q input {
		border: 0 !important;
		background: none !important;
		box-shadow: none !important;
	}
	.people {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin-top: var(--s3);
	}
	.sk {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: 6px 0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--s3);
	}
	.grid a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: var(--s5) var(--s3) var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
		text-align: center;
		text-decoration: none;
		transition:
			border-color var(--t-base) var(--ease-out),
			transform var(--t-base) var(--ease-out);
	}
	.grid a:hover {
		border-color: var(--border-strong);
		transform: translateY(-2px);
	}
	.grid a :global(.ui-av) {
		margin-bottom: var(--s2);
	}
	.grid strong,
	.grid span {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.grid strong {
		font-size: var(--fs-sm);
	}
	.grid span {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
</style>
