<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import { monthDay } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Event, UserRef } from '#lib/types.ts';
	import Avatar from './Avatar.svelte';

	let events = $state<Event[]>([]);
	let requests = $state<UserRef[]>([]);

	onMount(async () => {
		const [ev, rq] = await Promise.all([
			api<Event[]>('/events?limit=4'),
			api<{ incoming: UserRef[] }>('/friends/requests')
		]);
		events = ev;
		requests = rq.incoming;
	});

	async function accept(u: UserRef) {
		await api(`/friends/${u.id}`, { method: 'POST' });
		requests = requests.filter((r) => r.id !== u.id);
	}
</script>

{#if requests.length}
	<section>
		<h3>{m.requests_rail()}</h3>
		<ul>
			{#each requests as u (u.id)}
				<li class="row">
					<a class="row grow" href="/u/{u.handle}"><Avatar user={u} size={36} /> {u.display_name}</a>
					<button class="btn sm primary" onclick={() => accept(u)}>{m.accept()}</button>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section>
	<h3><a href="/events">{m.upcoming_rail()}</a></h3>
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
</section>

<style>
	h3 {
		margin-bottom: var(--s3);
		font-size: 17px;
	}
	h3 a {
		text-decoration: none;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.grow {
		flex: 1;
		min-width: 0;
		font-weight: 500;
		text-decoration: none;
	}
	.event {
		display: flex;
		gap: var(--s3);
		text-decoration: none;
	}
	.date {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 48px;
		border: 1px solid var(--line);
		border-radius: var(--r-sm);
		background: var(--surface);
		color: var(--accent);
		font-size: 11px;
		text-transform: lowercase;
		line-height: 1.1;
	}
	.date b {
		color: var(--ink);
		font: 600 19px var(--serif);
	}
	.info {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.3;
	}
	.info strong {
		font-weight: 600;
	}
</style>
