<!-- The right column: friend requests, recent conversations (contacts) and upcoming events. -->
<script lang="ts">
	import { SquarePen, UserPlus } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import { monthDay } from '#lib/format.ts';
	import { flip, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { live } from '#lib/realtime.svelte.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Conversation, Event, UserRef } from '#lib/types.ts';
	import { Badge, Button, Card, Skeleton, UserRow } from '#lib/ui/index.ts';

	let events = $state<Event[] | null>(null);
	let requests = $state<UserRef[]>([]);
	let convos = $state<Conversation[] | null>(null);

	onMount(async () => {
		const [ev, rq] = await Promise.allSettled([
			api<Event[]>('/events?limit=4'),
			api<{ incoming: UserRef[] }>('/friends/requests')
		]);
		events = ev.status === 'fulfilled' ? ev.value : [];
		requests = rq.status === 'fulfilled' ? rq.value.incoming : [];
	});

	// Loads on mount, and again when the unread total changes so the per-conversation counts follow
	$effect(() => {
		void live.messages;
		api<Conversation[]>('/conversations').then(
			(cv) => (convos = cv.slice(0, 8)),
			() => (convos ??= [])
		);
	});

	async function accept(u: UserRef) {
		requests = requests.filter((r) => r.id !== u.id); // optimistic
		try {
			await api(`/friends/${u.id}`, { method: 'POST' });
			toast(m.friend_accepted());
		} catch (err) {
			requests = [u, ...requests];
			toast(errorText(err), { tone: 'error' });
		}
	}
</script>

{#if requests.length}
	<div transition:slide>
		<Card title={m.requests_rail()} href="/friends">
			<ul class="list">
				{#each requests as u (u.id)}
					<li animate:flip out:slide>
						<UserRow user={u} size={36}>
							{#snippet trailing()}
								<Button
									size="sm"
									variant="primary"
									icon
									round
									onclick={() => accept(u)}
									aria-label="{m.accept()} {u.display_name}"
								>
									<UserPlus size={16} />
								</Button>
							{/snippet}
						</UserRow>
					</li>
				{/each}
			</ul>
		</Card>
	</div>
{/if}

<Card title={m.messages_title()} href="/messages">
	{#snippet action()}
		<Button variant="ghost" icon size="sm" href="/messages" aria-label={m.messages_title()}>
			<SquarePen size={16} />
		</Button>
	{/snippet}
	{#if convos === null}
		<ul class="list">
			{#each Array(4) as _}
				<li class="sk"><Skeleton circle h="36px" /><Skeleton w="60%" /></li>
			{/each}
		</ul>
	{:else if convos.length}
		<ul class="list">
			{#each convos as c (c.id)}
				<li animate:flip>
					<UserRow
						user={c.members[0] ?? { display_name: '?', avatar_id: null }}
						href="/messages/{c.id}"
						size={36}
						bold={c.unread > 0}
					>
						{#snippet trailing()}
							<Badge count={c.unread} />
						{/snippet}
					</UserRow>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">{m.no_conversations()}</p>
	{/if}
</Card>

<Card title={m.upcoming_rail()} href="/events">
	{#if events === null}
		<ul class="list">
			{#each Array(2) as _}
				<li class="sk"><Skeleton w="44px" h="48px" r="var(--r-sm)" /><Skeleton w="70%" /></li>
			{/each}
		</ul>
	{:else if events.length}
		<ul class="list">
			{#each events as e (e.id)}
				<li>
					<a class="event" href="/events/{e.id}">
						<span class="date"
							><span class="mo">{monthDay(e.starts_at).month}</span><b>{monthDay(e.starts_at).day}</b></span
						>
						<span class="info"><strong>{e.title}</strong><span>{e.location || e.host.display_name}</span></span>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">{m.nothing_here()}</p>
	{/if}
</Card>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.sk {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: 6px 0;
	}
	.empty {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.event {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin: 0 calc(var(--s2) * -1);
		padding: 6px var(--s2);
		border-radius: var(--r-sm);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.event:hover {
		background: var(--surface-2);
	}
	.date {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		width: 44px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--r-sm);
		background: var(--surface);
		line-height: 1;
	}
	.mo {
		width: 100%;
		padding: 3px 0;
		background: var(--brand);
		color: var(--on-brand);
		font-size: 10px;
		font-weight: 650;
		text-align: center;
	}
	.date b {
		padding: 5px 0 6px;
		font-size: var(--fs-lg);
		font-weight: 720;
		font-variant-numeric: tabular-nums;
	}
	.info {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: var(--fs-sm);
		line-height: 1.3;
	}
	.info span {
		overflow: hidden;
		color: var(--text-3);
		font-size: var(--fs-xs);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
