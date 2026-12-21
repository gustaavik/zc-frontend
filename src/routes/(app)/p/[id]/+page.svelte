<script lang="ts">
	import { ArrowLeft } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import PostCard from '#lib/components/PostCard.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let post = $state(untrack(() => data.post));
	$effect.pre(() => {
		post = data.post;
	});
</script>

<svelte:head><title>{post.author.display_name} · Zencial</title></svelte:head>

<div class="page">
	<Button variant="ghost" size="sm" onclick={() => (history.length > 1 ? history.back() : goto('/'))}>
		<ArrowLeft size={16} /> {m.back()}
	</Button>
	<PostCard bind:post me={data.me.id} openComments ondelete={() => goto('/')} />
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s3);
	}
	.page > :global(.post) {
		width: 100%;
	}
</style>
