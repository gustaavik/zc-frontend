<!-- An event in a list: a calendar tile with the date, title, when and where, and the viewer's RSVP. -->
<script lang="ts">
	import { Check, MapPin, Star } from '@lucide/svelte';
	import { mediaUrl } from '#lib/api.ts';
	import { dateTime, monthDay } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Event } from '#lib/types.ts';

	let { e }: { e: Event } = $props();
	const d = $derived(monthDay(e.starts_at));
</script>

<a class="ev" href="/events/{e.id}">
	<span class="tile" style:background-image={e.cover_id ? `url(${mediaUrl(e.cover_id)})` : undefined}>
		<span class="date"><span class="mo">{d.month}</span><b>{d.day}</b></span>
	</span>
	<span class="txt">
		<strong>{e.title}</strong>
		<span class="when">{dateTime(e.starts_at)}</span>
		<span class="meta">
			{#if e.location}
				<span class="loc"><MapPin size={13} /> {e.location}</span>
			{/if}
			<span
				>{m.going_count({ count: e.going })}{#if e.community}
					&nbsp;· {e.community.name}
				{/if}</span
			>
		</span>
	</span>
	{#if e.my_rsvp}
		<span class="rsvp">
			{#if e.my_rsvp === 'going'}
				<Check size={14} /> {m.going()}
			{:else}
				<Star size={14} /> {m.interested()}
			{/if}
		</span>
	{/if}
</a>

<style>
	.ev {
		display: flex;
		align-items: center;
		gap: var(--s4);
		padding: var(--s3) var(--s5);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.ev:hover {
		background: var(--surface-2);
	}
	.tile {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: 88px;
		height: 72px;
		overflow: hidden;
		border-radius: var(--r-sm);
		background: var(--brand-soft) center / cover;
	}
	.date {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 48px;
		overflow: hidden;
		border-radius: 8px;
		background: var(--surface);
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
		line-height: 1;
		transition: transform var(--t-base) var(--ease-spring);
	}
	.ev:hover .date {
		transform: translateY(-2px) rotate(-3deg);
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
		padding: 4px 0 6px;
		font-size: var(--fs-lg);
		font-weight: 740;
		font-variant-numeric: tabular-nums;
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
		line-height: 1.35;
	}
	strong {
		font-weight: 680;
	}
	.when {
		color: var(--brand);
		font-size: var(--fs-xs);
		font-weight: 600;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--s3);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.loc {
		display: inline-flex;
		align-items: center;
		gap: 3px;
	}
	.rsvp {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 4px;
		padding: 4px 10px;
		border-radius: var(--r-pill);
		background: color-mix(in srgb, var(--success) 14%, transparent);
		color: var(--success);
		font-size: var(--fs-xs);
		font-weight: 650;
	}
	@media (max-width: 480px) {
		.ev {
			padding-inline: var(--s4);
		}
		.tile {
			width: 64px;
		}
		.rsvp {
			display: none;
		}
	}
</style>
