<script lang="ts">
	import { Compass, Plus, Search } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import CommunityCard from '#lib/components/CommunityCard.svelte';
	import { rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Card, EmptyState, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let q = $derived(data.q);
</script>

<svelte:head><title>{m.communities_title()} · Zencial</title></svelte:head>

<PageHeader title={m.communities_title()}>
	{#snippet actions()}
		<Button variant="primary" href="/c/new"><Plus size={16} /> {m.new_community()}</Button>
	{/snippet}
</PageHeader>

<div class="page">
	{#if data.mine.length && !data.q}
		<Card title={m.my_communities()} flush>
			<ul class="list">
				{#each data.mine as c, i (c.id)}
					<li {@attach (n) => rise(n, i)}><CommunityCard {c} /></li>
				{/each}
			</ul>
		</Card>
	{/if}

	<Card title={m.discover()} flush>
		<form
			class="search"
			role="search"
			onsubmit={(e) => {
				e.preventDefault();
				goto(`/c?q=${encodeURIComponent(q)}`, { reset: false });
			}}
		>
			<label class="q">
				<Search size={18} />
				<input type="search" bind:value={q} placeholder={m.find_communities()} aria-label={m.find_communities()}>
			</label>
		</form>
		<ul class="list">
			{#each data.discover as c, i (c.id)}
				<li {@attach (n) => rise(n, i)}><CommunityCard {c} /></li>
			{:else}
				<li><EmptyState icon={Compass} text={data.q ? m.no_results({ q: data.q }) : m.nothing_here()} /></li>
			{/each}
		</ul>
	</Card>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.list {
		padding-bottom: var(--s2);
	}
	.list li + li {
		border-top: 1px solid var(--border);
	}
	.search {
		padding: var(--s2) var(--s5) var(--s3);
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
</style>
