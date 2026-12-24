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
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { flip, fly, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Comment, UserRef } from '#lib/types.ts';
	import { Avatar, Button, Skeleton } from '#lib/ui/index.ts';
	import ReactButton from './ReactButton.svelte';
	import ReportDialog from './ReportDialog.svelte';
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

	// @mentions: friends are loaded the first time the user types "@"
	let friends = $state<UserRef[] | null>(null);
	let query = $state<string | null>(null); // the text after "@" at the caret
	let active = $state(0);
	const matches = $derived.by(() => {
		if (query === null || !friends) return [];
		const q = query.toLowerCase();
		return friends.filter((f) => `${f.handle} ${f.display_name}`.toLowerCase().includes(q)).slice(0, 6);
	});
	const listId = $derived(`mentions-${postId}`);

	function findQuery() {
		const hit = /(?:^|\s)@(\w{0,30})$/.exec(body.slice(0, input.selectionStart ?? body.length));
		query = hit ? hit[1] : null;
		active = 0;
		if (query !== null && !friends) {
			friends = [];
			api<UserRef[]>(`/users/${me}/friends`).then(
				(fs) => (friends = fs),
				() => (friends = null) // try again on the next "@"
			);
		}
	}

	async function pick(f: UserRef) {
		const caret = input.selectionStart ?? body.length;
		const start = caret - (query?.length ?? 0) - 1;
		body = `${body.slice(0, start)}@${f.handle} ${body.slice(caret)}`;
		query = null;
		await tick();
		const at = start + f.handle.length + 2;
		input.setSelectionRange(at, at);
		input.focus();
	}

	function keydown(e: KeyboardEvent) {
		if (matches.length) {
			if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
				e.preventDefault();
				active = (active + (e.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length;
				return;
			}
			if (e.key === 'Enter' || e.key === 'Tab') {
				e.preventDefault();
				pick(matches[active]);
				return;
			}
			if (e.key === 'Escape') {
				query = null;
				return;
			}
		}
		if (e.key === 'Escape') replyTo = null;
	}

	/** Splits a comment into text and @handles: odd indices are handles. */
	const segments = (s: string) => s.split(/(?<![\w@])@(\w{3,30})\b/);

	let reported = $state('');
	let reporting = $state(false);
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
				role="combobox"
				aria-autocomplete="list"
				aria-expanded={matches.length > 0}
				aria-controls={listId}
				aria-activedescendant={matches.length ? `${listId}-${active}` : undefined}
				oninput={findQuery}
				onclick={findQuery}
				onblur={() => (query = null)}
				onkeydown={keydown}
			>
			{#if matches.length}
				<ul class="mentions" id={listId} role="listbox" aria-label={m.mention_friends()}>
					{#each matches as f, i (f.id)}
						<li
							id="{listId}-{i}"
							role="option"
							aria-selected={i === active}
							onmousedown={(e) => {
								e.preventDefault(); // keep focus in the input
								pick(f);
							}}
						>
							<Avatar user={f} size={24} />
							<span class="who">{f.display_name}</span>
							<span class="handle">@{f.handle}</span>
						</li>
					{/each}
				</ul>
			{/if}
			<Button variant="ghost" icon round size="sm" loading={sending} disabled={!body.trim()} aria-label={m.send()}>
				<SendHorizontal size={18} />
			</Button>
		</div>
	</form>
</div>

<ReportDialog bind:open={reporting} subjectType="comment" subjectId={reported} />

{#snippet item(c: Comment)}
	<article class="c">
		<a href="/u/{c.author.handle}" tabindex="-1" aria-hidden="true"><Avatar user={c.author} size={32} /></a>
		<div class="main">
			<div class="bubble">
				<a class="name" href="/u/{c.author.handle}">{c.author.display_name}</a>
				<p>
					{#each segments(c.body) as t, i}
						{#if i % 2}
							<a class="mention" href="/u/{t}">@{t}</a>
						{:else}
							{t}
						{/if}
					{/each}
				</p>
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
				{#if c.author.id !== me}
					<button
						class="link"
						onclick={() => {
							reported = c.id;
							reporting = true;
						}}
					>
						{m.report()}
					</button>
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
		border-bottom-left-radius: 0;
	}
	.main {
		min-width: 0;
	}
	.bubble {
		width: fit-content;
		max-width: 100%;
		padding: var(--s2) 14px;
		border-radius: 0;
		background: var(--surface-2);
		font-size: var(--fs-sm);
		overflow-wrap: anywhere;
	}
	.bubble p {
		white-space: pre-wrap; /* only the body: on .bubble the gap before <p> became a blank line */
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
		position: relative;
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
	.mentions {
		position: absolute;
		bottom: calc(100% + 4px);
		left: 40px;
		z-index: 1;
		min-width: 220px;
		margin: 0;
		padding: 4px;
		list-style: none;
		border: 1px solid var(--border);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
	}
	.mentions li {
		display: flex;
		align-items: center;
		gap: var(--s2);
		padding: 6px var(--s2);
		font-size: var(--fs-sm);
		cursor: pointer;
	}
	.mentions li[aria-selected="true"] {
		background: var(--surface-2);
	}
	.who {
		font-weight: 600;
	}
	.handle {
		color: var(--text-3);
	}
	.mention {
		color: var(--brand);
		font-weight: 600;
		text-decoration: none;
	}
	.mention:hover {
		text-decoration: underline;
	}
</style>
