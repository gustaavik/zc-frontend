<script lang="ts">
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
	<div class="tabs" role="tablist">
		<a href="/" role="tab" aria-selected={data.tab === 'newest'}>{m.feed_newest()}</a>
		<a href="/?tab=top" role="tab" aria-selected={data.tab === 'top'}>{m.feed_top()}</a>
	</div>
	<PostList
		bind:posts
		path="/feed?tab={data.tab}"
		me={data.me.id}
		byOffset={data.tab === 'top'}
		empty={m.feed_empty()}
	/>
</div>
