<script lang="ts">
	import { goto } from '$app/navigation';
	import CommunityCard from '#lib/components/CommunityCard.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let q = $derived(data.q);
</script>

<svelte:head><title>{m.communities_title()} · Zencial</title></svelte:head>

<div class="page-head">
	<h1>{m.communities_title()}</h1>
	<a class="btn primary" href="/c/new">{m.new_community()}</a>
</div>

<div class="stack">
	{#if data.mine.length && !data.q}
		<section class="stack">
			<h2>{m.my_communities()}</h2>
			<div class="list card list-divided">
				{#each data.mine as c (c.id)}
					<CommunityCard {c} />
				{/each}
			</div>
		</section>
	{/if}

	<section class="stack">
		<h2>{m.discover()}</h2>
		<form
			role="search"
			onsubmit={(e) => {
				e.preventDefault();
				goto(`/c?q=${encodeURIComponent(q)}`);
			}}
		>
			<input type="search" bind:value={q} placeholder={m.find_communities()} aria-label={m.find_communities()}>
		</form>
		<div class="list card list-divided">
			{#each data.discover as c (c.id)}
				<CommunityCard {c} />
			{:else}
				<p class="pad muted">{m.nothing_here()}</p>
			{/each}
		</div>
	</section>
</div>
