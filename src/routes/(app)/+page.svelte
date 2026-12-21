<script lang="ts">
	import { Users } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import Composer from '#lib/components/Composer.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Tabs } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	$effect.pre(() => {
		posts = data.posts;
	});
</script>

<svelte:head><title>{m.nav_feed()} · Zencial</title></svelte:head>

<div class="feed">
	<Composer onposted={(p) => posts.unshift(p)} />
	<div class="tabs">
		<Tabs
			variant="pill"
			noscroll
			items={[
				{ href: '/', label: m.feed_newest(), current: data.tab === 'newest' },
				{ href: '/?tab=top', label: m.feed_top(), current: data.tab === 'top' }
			]}
		/>
	</div>
	<PostList bind:posts path="/feed?tab={data.tab}" me={data.me.id} byOffset={data.tab === 'top'} empty={m.feed_empty()}>
		{#snippet emptyAction()}
			<Button variant="primary" href="/friends"><Users size={16} /> {m.find_people()}</Button>
		{/snippet}
	</PostList>
</div>

<style>
	.feed {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.tabs {
		display: flex;
		justify-content: flex-start;
	}
</style>
