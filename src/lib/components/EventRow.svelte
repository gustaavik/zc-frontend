<script lang="ts">
	import { dateTime, monthDay } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Event } from '#lib/types.ts';

	let { e }: { e: Event } = $props();
	const d = $derived(monthDay(e.starts_at));
</script>

<a class="ev" href="/events/{e.id}">
	<span class="date"><b>{d.day}</b>{d.month}</span>
	<span class="txt">
		<strong>{e.title}</strong>
		<span class="small muted"
			>{dateTime(e.starts_at)}{#if e.location}
				· {e.location}
			{/if}</span
		>
		<span class="small muted"
			>{m.going_count({ count: e.going })}{#if e.community}
				· {e.community.name}
			{/if}</span
		>
	</span>
	{#if e.my_rsvp}
		<span class="rsvp small">{e.my_rsvp === 'going' ? m.going() : m.interested()}</span>
	{/if}
</a>

<style>
	.ev {
		display: flex;
		align-items: center;
		gap: var(--s4);
		text-decoration: none;
	}
	.date {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 60px;
		border: 1px solid var(--line);
		border-radius: var(--r-sm);
		background: var(--surface);
		color: var(--accent);
		font-size: 12px;
		line-height: 1.1;
		text-transform: lowercase;
	}
	.date b {
		color: var(--ink);
		font: 500 24px var(--serif);
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		line-height: 1.35;
	}
	.rsvp {
		color: var(--ok);
		font-weight: 600;
	}
</style>
