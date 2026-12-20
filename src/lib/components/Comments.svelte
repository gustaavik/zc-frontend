<script lang="ts">
	import { onMount } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Comment } from '#lib/types.ts';
	import Avatar from './Avatar.svelte';
	import ReactButton from './ReactButton.svelte';
	import Time from './Time.svelte';

	let {
		postId,
		me,
		postAuthor,
		oncount
	}: { postId: string; me: string; postAuthor: string; oncount: (n: number) => void } = $props();

	let comments = $state<Comment[]>([]);
	let loaded = $state(false);
	let body = $state('');
	let replyTo = $state<Comment | null>(null);
	let error = $state('');

	const top = $derived(comments.filter((c) => !c.parent_id));
	const replies = (id: string) => comments.filter((c) => c.parent_id === id);

	onMount(async () => {
		comments = await api<Comment[]>(`/posts/${postId}/comments`);
		loaded = true;
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		try {
			const c = await api<Comment>(`/posts/${postId}/comments`, {
				method: 'POST',
				body: { body, parent_id: replyTo?.id }
			});
			comments.push(c);
			body = '';
			replyTo = null;
			oncount(comments.length);
		} catch (err) {
			error = errorText(err);
		}
	}

	async function remove(c: Comment) {
		if (!confirm(m.confirm_delete())) return;
		await api(`/comments/${c.id}`, { method: 'DELETE' });
		comments = comments.filter((x) => x.id !== c.id && x.parent_id !== c.id);
		oncount(comments.length);
	}
</script>

<div class="comments">
	{#if !loaded}
		<p class="muted small">{m.loading()}</p>
	{/if}
	{#each top as c (c.id)}
		{@render item(c)}
		{#each replies(c.id) as r (r.id)}
			<div class="reply">{@render item(r)}</div>
		{/each}
	{/each}

	<form onsubmit={submit} class="new">
		{#if replyTo}
			<p class="small muted">
				{m.reply()}: {replyTo.author.display_name}
				<button type="button" class="link" onclick={() => (replyTo = null)}>{m.cancel()}</button>
			</p>
		{/if}
		<div class="row">
			<input
				bind:value={body}
				placeholder={m.comment_placeholder()}
				aria-label={m.comment_placeholder()}
				maxlength="5000"
			>
			<button class="btn sm" disabled={!body.trim()}>{m.send()}</button>
		</div>
		{#if error}
			<p class="error">{error}</p>
		{/if}
	</form>
</div>

{#snippet item(c: Comment)}
	<article class="c">
		<a href="/u/{c.author.handle}"><Avatar user={c.author} size={32} /></a>
		<div class="main">
			<div class="bubble">
				<a class="name" href="/u/{c.author.handle}">{c.author.display_name}</a>
				<p>{c.body}</p>
			</div>
			<div class="meta row small">
				<Time iso={c.created_at} />
				<ReactButton subject="comment" id={c.id} bind:mine={c.my_reaction} bind:counts={c.reactions} small />
				<button class="link" onclick={() => (replyTo = c)}>{m.reply()}</button>
				{#if c.author.id === me || postAuthor === me}
					<button class="link" onclick={() => remove(c)}>{m.delete()}</button>
				{/if}
			</div>
		</div>
	</article>
{/snippet}

<style>
	.comments {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
		padding: var(--s3) var(--s4) var(--s4);
		border-top: 1px solid var(--line);
	}
	.c {
		display: flex;
		gap: var(--s2);
	}
	.reply {
		padding-left: 40px;
	}
	.main {
		min-width: 0;
	}
	.bubble {
		padding: var(--s2) var(--s3);
		border-radius: 14px;
		background: var(--sunk);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.name {
		font-weight: 600;
		font-size: 14px;
		text-decoration: none;
	}
	.meta {
		color: var(--muted);
		gap: var(--s1);
		padding-left: var(--s2);
	}
	.link {
		padding: 4px 6px;
		border: 0;
		background: none;
		color: var(--muted);
		font: 500 13px var(--sans);
		cursor: pointer;
	}
	.link:hover {
		color: var(--ink);
	}
	.new input {
		border-radius: 20px;
	}
</style>
