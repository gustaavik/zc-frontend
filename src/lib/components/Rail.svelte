<script lang="ts">
	import { SquarePen } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import { monthDay } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { live } from '#lib/realtime.svelte.ts';
	import type { Conversation, Event, UserRef } from '#lib/types.ts';
	import { Badge, Button, Card, UserRow } from '#lib/ui/index.ts';

	let events = $state<Event[]>([]);
	let requests = $state<UserRef[]>([]);
	let convos = $state<Conversation[]>([]);

	onMount(async () => {
		const [ev, rq] = await Promise.all([
			api<Event[]>('/events?limit=4'),
			api<{ incoming: UserRef[] }>('/friends/requests')
		]);
		events = ev;
		requests = rq.incoming;
	});

	// Loads on mount, and again when the unread total changes so the per-conversation counts follow
	$effect(() => {
		void live.messages;
		api<Conversation[]>('/conversations').then((cv) => (convos = cv.slice(0, 6)));
	});

	async function accept(u: UserRef) {
		await api(`/friends/${u.id}`, { method: 'POST' });
		requests = requests.filter((r) => r.id !== u.id);
	}
</script>

{#if requests.length}
	<Card title={m.requests_rail()} href="/friends">
		<ul>
			{#each requests as u (u.id)}
				<li>
					<UserRow user={u}>
						{#snippet trailing()}
							<Button size="sm" variant="primary" onclick={() => accept(u)}>{m.accept()}</Button>
						{/snippet}
					</UserRow>
				</li>
			{/each}
		</ul>
	</Card>
{/if}

<Card title={m.messages_title()} href="/messages">
	{#snippet action()}
		<Button variant="ghost" icon size="sm" href="/messages" aria-label={m.messages_title()}>
			<SquarePen size={16} />
		</Button>
	{/snippet}
	{#if convos.length}
		<ul>
			{#each convos as c (c.id)}
				<li>
					<UserRow
						user={c.members[0] ?? { display_name: '?', avatar_id: null }}
						href="/messages/{c.id}"
						bold={c.unread > 0}
					>
						{#snippet trailing()}
							<Badge count={c.unread} tone="soft" />
						{/snippet}
					</UserRow>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="small muted">{m.no_conversations()}</p>
	{/if}
</Card>

<Card title={m.upcoming_rail()} href="/events">
	{#if events.length}
		<ul>
			{#each events as e (e.id)}
				<li>
					<a class="event" href="/events/{e.id}">
						<span class="date"><b>{monthDay(e.starts_at).day}</b>{monthDay(e.starts_at).month}</span>
						<span class="info"
							><strong>{e.title}</strong><span class="small muted">{e.location || e.host.display_name}</span></span
						>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="small muted">{m.nothing_here()}</p>
	{/if}
</Card>

<style>
	ul {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.event {
		display: flex;
		align-items: center;
		gap: var(--s3);
		text-decoration: none;
	}
	.date {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 42px;
		border-radius: var(--r-sm);
		background: var(--accent-soft);
		color: var(--accent);
		font-size: 10px;
		text-transform: lowercase;
		line-height: 1.1;
	}
	.date b {
		font-size: 16px;
		font-weight: 700;
	}
	.info {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: 14px;
		line-height: 1.3;
	}
	.info strong {
		font-weight: 600;
	}
</style>
