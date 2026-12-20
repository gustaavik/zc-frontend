<script lang="ts">
	import { Tabs } from '#lib/ui/index.ts';
	import EventRow from '#lib/components/EventRow.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tabs = $derived([
		['upcoming', m.upcoming()],
		['mine', m.my_events()],
		['past', m.past()]
	]);
</script>

<svelte:head><title>{m.events_title()} · Zencial</title></svelte:head>

<div class="page-head">
	<h1>{m.events_title()}</h1>
	<a class="btn primary" href="/events/new">{m.new_event()}</a>
</div>

<Tabs items={tabs.map(([key, label]) => ({ href: `?tab=${key}`, label, current: data.tab === key }))} />

<div class="list stack">
	{#each data.events as e (e.id)}
		<EventRow {e} />
	{:else}
		<p class="muted">{m.nothing_here()}</p>
	{/each}
</div>

<style>
	.list {
		margin-top: var(--s5);
		gap: var(--s5);
	}
</style>
