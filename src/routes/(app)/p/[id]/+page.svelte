<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import PostCard from '#lib/components/PostCard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let post = $state(untrack(() => data.post));
	$effect.pre(() => {
		post = data.post;
	});
</script>

<svelte:head><title>{post.author.display_name} · Zencial</title></svelte:head>

<PostCard bind:post me={data.me.id} openComments ondelete={() => goto('/')} />
