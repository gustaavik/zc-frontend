<script lang="ts">
	import { count, dateShort } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Card, PageHeader } from '#lib/ui/index.ts';
	import type { Day } from './+page.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let s = $derived(data.stats);

	let tiles = $derived([
		{
			label: m.analytics_users(),
			value: count(s.users),
			sub: m.analytics_users_sub({ week: count(s.users_7d), month: count(s.users_30d) })
		},
		{
			label: m.analytics_active(),
			value: count(s.active_30d),
			sub: m.analytics_active_sub({ day: count(s.active_1d), week: count(s.active_7d) })
		},
		{ label: m.analytics_online(), value: count(s.online_now) },
		{
			label: m.analytics_avg_time(),
			value: m.analytics_minutes({ n: count(Math.round(s.avg_minutes)) }),
			sub: m.analytics_avg_time_sub()
		},
		{
			label: m.analytics_messages(),
			value: count(s.messages),
			sub: m.analytics_recent({ week: count(s.messages_7d), month: count(s.messages_30d) })
		},
		{ label: m.analytics_posts(), value: count(s.posts), sub: m.analytics_month({ month: count(s.posts_30d) }) },
		{
			label: m.analytics_comments(),
			value: count(s.comments),
			sub: m.analytics_month({ month: count(s.comments_30d) })
		}
	]);

	const series = (label: string, key: keyof Omit<Day, 'day'>) => {
		const values = s.days.map((d) => d[key]);
		return { label, key, values, max: Math.max(1, ...values) };
	};
	let charts = $derived([
		series(m.analytics_signups(), 'signups'),
		series(m.analytics_active_daily(), 'active'),
		series(m.analytics_messages(), 'messages')
	]);
</script>

<svelte:head><title>{m.analytics_title()} · Zencial</title></svelte:head>

<PageHeader title={m.analytics_title()} />

<div class="tiles">
	{#each tiles as t (t.label)}
		<Card>
			<p class="label">{t.label}</p>
			<p class="value">{t.value}</p>
			{#if t.sub}
				<p class="sub">{t.sub}</p>
			{/if}
		</Card>
	{/each}
</div>

<h2 class="section">{m.analytics_daily()}</h2>
<div class="charts">
	{#each charts as c (c.key)}
		<Card>
			<p class="label">{c.label}</p>
			<svg
				viewBox="0 0 {s.days.length * 10} 60"
				preserveAspectRatio="none"
				role="img"
				aria-label="{c.label}, {m.analytics_daily()}: {c.values.join(', ')}"
			>
				{#each s.days as d, i (d.day)}
					<rect x={i * 10 + 1} y={60 - (c.values[i] / c.max) * 58} width="8" height={(c.values[i] / c.max) * 58}>
						<title>{dateShort(`${d.day}T12:00`)}: {count(c.values[i])}</title>
					</rect>
				{/each}
			</svg>
			<div class="axis">
				<span>{dateShort(`${s.days[0].day}T12:00`)}</span>
				<span>{m.analytics_max({ n: count(c.max) })}</span>
			</div>
		</Card>
	{/each}
</div>

<style>
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: var(--s3);
	}
	.charts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--s3);
	}
	.section {
		margin: var(--s6) 0 var(--s3);
		font-size: var(--fs-lg);
	}
	.label {
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.value {
		margin-top: var(--s1);
		font-size: var(--fs-2xl);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.sub {
		margin-top: var(--s1);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	svg {
		display: block;
		width: 100%;
		height: 4rem;
		margin-top: var(--s3);
	}
	rect {
		fill: var(--brand);
	}
	.axis {
		display: flex;
		justify-content: space-between;
		margin-top: var(--s1);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
</style>
