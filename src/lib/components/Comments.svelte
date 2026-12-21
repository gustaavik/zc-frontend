<!-- Comments under a post, one level of replies. Deleting offers Undo for a few seconds before it's final. -->
<script module lang="ts">
	// Deletes waiting out their Undo window, by comment id. Leaving the page sends them at once,
	// or a comment the UI showed as deleted would stay up.
	const pending = new Map<string, ReturnType<typeof setTimeout>>();
	if (typeof window !== 'undefined')
		addEventListener('pagehide', () => {
			for (const [id, t] of pending) {
				clearTimeout(t);
				fetch(`/api/comments/${id}`, { method: 'DELETE', keepalive: true });
			}
			pending.clear();
		});
</script>

<script lang="ts">
	import { SendHorizontal, X } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { flip, fly, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Comment } from '#lib/types.ts';
	import { Avatar, Button, Skeleton } from '#lib/ui/index.ts';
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
	let failed = $state(false);
	let body = $state('');
	let replyTo = $state<Comment | null>(null);
	let sending = $state(false);
	let input: HTMLInputElement;

	const top = $derived(comments.filter((c) => !c.parent_id));
	const replies = (id: string) => comments.filter((c) => c.parent_id === id);

	async function load() {
		failed = false;
		try {
			comments = await api<Comment[]>(`/posts/${postId}/comments`);
			loaded = true;
		} catch {
			failed = true;
		}
	}
	onMount(load);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!body.trim()) return;
		sending = true;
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
			toast(errorText(err), { tone: 'error' });
		} finally {
			sending = false;
		}
	}

	function reply(c: Comment) {
		replyTo = c;
		input.focus();
	}

	function remove(c: Comment) {
		const before = comments;
		comments = comments.filter((x) => x.id !== c.id && x.parent_id !== c.id);
		oncount(comments.length);
		const t = setTimeout(async () => {
			pending.delete(c.id);
			try {
				await api(`/comments/${c.id}`, { method: 'DELETE' });
			} catch (err) {
				comments = before;
				oncount(comments.length);
				toast(errorText(err), { tone: 'error' });
			}
		}, 6000);
		pending.set(c.id, t);
		toast(m.deleted(), {
			action: {
				label: m.undo(),
				run: () => {
					if (!pending.delete(c.id)) return; // already sent
					clearTimeout(t);
					comments = before;
					oncount(comments.length);
				}
			}
		});
	}
</script>

<div class="comments">
	{#if failed}
		<p class="fail">{m.load_failed()} <button class="link" onclick={load}>{m.try_again()}</button></p>
	{:else if !loaded}
		{#each Array(2) as _}
			<div class="sk"><Skeleton circle h="32px" /><Skeleton w="55%" h="44px" r="var(--r-md)" /></div>
		{/each}
	{/if}

	{#each top as c (c.id)}
		<div class="thread" animate:flip in:fly out:slide>
			{@render item(c)}
			{#each replies(c.id) as r (r.id)}
				<div class="reply" animate:flip in:fly out:slide>{@render item(r)}</div>
			{/each}
		</div>
	{/each}

	<form onsubmit={submit} class="new">
		{#if replyTo}
			<p class="replying" transition:slide>
				{m.reply()} → <strong>{replyTo.author.display_name}</strong>
				<button type="button" class="x" aria-label={m.cancel()} onclick={() => (replyTo = null)}>
					<X size={14} />
				</button>
			</p>
		{/if}
		<div class="field">
			{#if page.data.me}
				<Avatar user={page.data.me} size={32} />
			{/if}
			<input
				bind:this={input}
				bind:value={body}
				placeholder={m.comment_placeholder()}
				aria-label={m.comment_placeholder()}
				maxlength="5000"
				onkeydown={(e) => e.key === 'Escape' && (replyTo = null)}
			>
			<Button variant="ghost" icon round size="sm" loading={sending} disabled={!body.trim()} aria-label={m.send()}>
				<SendHorizontal size={18} />
			</Button>
		</div>
	</form>
</div>

{#snippet item(c: Comment)}
	<article class="c">
		<a href="/u/{c.author.handle}" tabindex="-1" aria-hidden="true"><Avatar user={c.author} size={32} /></a>
		<div class="main">
			<div class="bubble">
				<a class="name" href="/u/{c.author.handle}">{c.author.display_name}</a>
				<p>{c.body}</p>
			</div>
			<div class="meta">
				<Time iso={c.created_at} />
				<ReactButton subject="comment" id={c.id} bind:mine={c.my_reaction} bind:counts={c.reactions} small />
				{#if !c.parent_id}
					<button class="link" onclick={() => reply(c)}>{m.reply()}</button>
				{/if}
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
		margin: 0 var(--s3);
		padding: var(--s3) var(--s2) var(--s4);
		border-top: 1px solid var(--border);
	}
	.thread {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
	}
	.sk {
		display: flex;
		gap: var(--s2);
	}
	.c {
		display: flex;
		gap: var(--s2);
	}
	.reply {
		position: relative;
		padding-left: 40px;
	}
	.reply::before {
		content: "";
		position: absolute;
		top: -8px;
		left: 15px;
		width: 16px;
		height: 24px;
		border-bottom: 2px solid var(--border);
		border-left: 2px solid var(--border);
		border-bottom-left-radius: 10px;
	}
	.main {
		min-width: 0;
	}
	.bubble {
		width: fit-content;
		max-width: 100%;
		padding: var(--s2) 14px;
		border-radius: 4px var(--r-md) var(--r-md) var(--r-md);
		background: var(--surface-2);
		font-size: var(--fs-sm);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.name {
		display: block;
		font-weight: 680;
		text-decoration: none;
	}
	.name:hover {
		text-decoration: underline;
	}
	.meta {
		display: flex;
		align-items: center;
		gap: var(--s1);
		padding-left: var(--s2);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.link {
		padding: 4px 6px;
		border: 0;
		border-radius: var(--r-xs);
		background: none;
		color: var(--text-3);
		font: 600 var(--fs-xs) var(--font);
		cursor: pointer;
	}
	.link:hover {
		color: var(--text);
		background: var(--surface-2);
	}
	.fail {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.replying {
		display: flex;
		align-items: center;
		gap: var(--s2);
		padding: 0 0 6px 40px;
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.x {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 0;
		border-radius: 50%;
		background: var(--surface-2);
		color: var(--text-2);
		cursor: pointer;
	}
	.field {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.field input {
		min-height: 40px;
		padding: 8px 14px;
		border-radius: var(--r-pill);
		font-size: var(--fs-sm);
	}
</style>
