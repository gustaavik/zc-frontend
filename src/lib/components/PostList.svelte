<!-- A feed of posts. New posts slide in at the top, removed ones fold away, the rest reflow smoothly.
     More load by themselves when the end comes into view (the button stays as a fallback). -->
<script lang="ts">
	import { Newspaper, WifiOff } from '@lucide/svelte';
	import { onMount, type Snippet, untrack } from 'svelte';
	import { api } from '#lib/api.ts';
	import { flip, fly, rise, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Post } from '#lib/types.ts';
	import { Button, EmptyState, Skeleton } from '#lib/ui/index.ts';
	import PostCard from './PostCard.svelte';

	// path: API path returning Post[] (may already have a query string). byOffset for ranked lists.
	let {
		posts = $bindable(),
		path,
		me,
		byOffset = false,
		empty = m.nothing_here(),
		emptyAction
	}: { posts: Post[]; path: string; me: string; byOffset?: boolean; empty?: string; emptyAction?: Snippet } = $props();

	let entered = false; // the staggered entrance plays once, on first paint only
	onMount(() => void requestAnimationFrame(() => (entered = true)));
	let more = $state(true);
	let busy = $state(false);
	let failed = $state(false);
	$effect(() => {
		void path; // only a new list resets it; deleting or loading posts must not
		more = untrack(() => posts.length) >= 20;
	});

	async function loadMore() {
		if (busy) return;
		busy = true;
		failed = false;
		try {
			const sep = path.includes('?') ? '&' : '?';
			const cursor = byOffset ? `offset=${posts.length}` : `before=${posts[posts.length - 1].id}`;
			const next = await api<Post[]>(`${path}${sep}${cursor}`);
			posts.push(...next);
			more = next.length >= 20;
		} catch {
			failed = true;
		} finally {
			busy = false;
		}
	}

	function sentinel(node: HTMLElement) {
		const io = new IntersectionObserver((e) => e[0].isIntersecting && !failed && loadMore(), { rootMargin: '600px' });
		io.observe(node);
		return () => io.disconnect();
	}
</script>

<div class="list">
	{#each posts as post, i (post.id)}
		<div
			animate:flip
			in:fly={{ y: -16 }}
			out:slide
			{@attach (n) => {
				if (!entered) rise(n, i);
			}}
		>
			<PostCard bind:post={posts[i]} {me} ondelete={() => posts.splice(i, 1)} />
		</div>
	{:else}
		<div class="empty">
			<EmptyState icon={Newspaper} text={empty} action={emptyAction} />
		</div>
	{/each}

	{#if more && posts.length}
		{#if failed}
			<EmptyState compact icon={WifiOff} text={m.load_failed()}>
				{#snippet action()}
					<Button size="sm" onclick={loadMore}>{m.try_again()}</Button>
				{/snippet}
			</EmptyState>
		{:else}
			<div class="sk" {@attach sentinel} aria-busy={busy}>
				<div class="sk-head">
					<Skeleton circle h="44px" />
					<div class="sk-lines"><Skeleton w="40%" /><Skeleton w="20%" h="10px" /></div>
				</div>
				<Skeleton h="14px" w="90%" />
				<Skeleton h="14px" w="70%" />
				<button class="visually-hidden" onclick={loadMore}>{m.load_more()}</button>
			</div>
		{/if}
	{/if}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.empty {
		border: 1px dashed var(--border-strong);
		border-radius: var(--r-md);
	}
	.sk {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
		padding: var(--s5);
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
	}
	.sk-head {
		display: flex;
		align-items: center;
		gap: var(--s3);
	}
	.sk-lines {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 6px;
	}
</style>
