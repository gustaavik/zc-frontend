<script lang="ts">
	import { CalendarDays, CalendarPlus } from '@lucide/svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import { fade, rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Card, EmptyState, PageHeader, Tabs } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tabs = $derived([
		['upcoming', m.upcoming()],
		['mine', m.my_events()],
		['past', m.past()]
	]);
</script>

<svelte:head><title>{m.events_title()} · Zencial</title></svelte:head>

<PageHeader title={m.events_title()}>
	{#snippet actions()}
		<Button variant="primary" href="/events/new"><CalendarPlus size={16} /> {m.new_event()}</Button>
	{/snippet}
</PageHeader>

<div class="tabs">
	<Tabs
		variant="pill"
		noscroll
		items={tabs.map(([key, label]) => ({ href: `?tab=${key}`, label, current: data.tab === key }))}
	/>
</div>

{#key data.tab}
	<div in:fade={{ duration: 180 }}>
		<Card flush>
			<ul class="list">
				{#each data.events as e, i (e.id)}
					<li {@attach (n) => rise(n, i)}><EventRow {e} /></li>
				{:else}
					<li>
						<EmptyState icon={CalendarDays} text={m.nothing_here()}>
							{#snippet action()}
								<Button variant="primary" href="/events/new">{m.new_event()}</Button>
							{/snippet}
						</EmptyState>
					</li>
				{/each}
			</ul>
		</Card>
	</div>
{/key}

<style>
	.tabs {
		margin-bottom: var(--s4);
	}
	.list {
		padding: var(--s2) 0;
	}
	.list li + li {
		border-top: 1px solid var(--border);
	}
</style>
