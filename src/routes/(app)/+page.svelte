<script lang="ts">
	import { Tabs } from '#lib/ui/index.ts';
	import { untrack } from 'svelte';
	import Composer from '#lib/components/Composer.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	$effect.pre(() => {
		posts = data.posts;
	});
</script>

<svelte:head><title>{m.nav_feed()} · Zencial</title></svelte:head>

<div class="stack">
	<Composer onposted={(p) => posts.unshift(p)} />
	<Tabs
		items={[
			{ href: '/', label: m.feed_newest(), current: data.tab === 'newest' },
			{ href: '/?tab=top', label: m.feed_top(), current: data.tab === 'top' }
		]}
	/>
	<PostList
		bind:posts
		path="/feed?tab={data.tab}"
		me={data.me.id}
		byOffset={data.tab === 'top'}
		empty={m.feed_empty()}
	/>
</div>
