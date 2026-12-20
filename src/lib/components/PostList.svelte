<script lang="ts">
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Post } from '#lib/types.ts';
	import PostCard from './PostCard.svelte';

	// path: API path returning Post[] (may already have a query string). byOffset for ranked lists.
	let {
		posts = $bindable(),
		path,
		me,
		byOffset = false,
		empty = m.nothing_here()
	}: { posts: Post[]; path: string; me: string; byOffset?: boolean; empty?: string } = $props();

	let more = $state(true);
	let busy = $state(false);
	$effect(() => {
		path;
		more = posts.length >= 20;
	});

	async function loadMore() {
		busy = true;
		const sep = path.includes('?') ? '&' : '?';
		const cursor = byOffset ? `offset=${posts.length}` : `before=${posts[posts.length - 1].id}`;
		const next = await api<Post[]>(`${path}${sep}${cursor}`);
		posts.push(...next);
		more = next.length >= 20;
		busy = false;
	}
</script>

<div class="stack">
	{#each posts as post, i (post.id)}
		<PostCard bind:post={posts[i]} {me} ondelete={() => posts.splice(i, 1)} />
	{:else}
		<p class="empty muted">{empty}</p>
	{/each}
	{#if more && posts.length}
		<button class="btn" onclick={loadMore} disabled={busy}>{busy ? m.loading() : m.load_more()}</button>
	{/if}
</div>

<style>
	.empty {
		padding: var(--s6) var(--s4);
		text-align: center;
	}
</style>
