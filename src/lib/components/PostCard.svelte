<script lang="ts">
	import { Ellipsis, MessageCircle, Repeat2 } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Post, ReactionKind } from '#lib/types.ts';
	import Avatar from './Avatar.svelte';
	import Comments from './Comments.svelte';
	import Dialog from './Dialog.svelte';
	import MediaGrid from './MediaGrid.svelte';
	import ReactButton from './ReactButton.svelte';
	import ReportDialog from './ReportDialog.svelte';
	import Time from './Time.svelte';
	import Verified from './Verified.svelte';
	import { glyph } from './reactions.ts';

	let {
		post = $bindable(),
		me,
		ondelete,
		openComments = false
	}: { post: Post; me: string; ondelete?: () => void; openComments?: boolean } = $props();

	let showComments = $state(untrack(() => openComments));
	let menu = $state(false);
	let editing = $state(false);
	let draft = $state('');
	let sharing = $state(false);
	let shareNote = $state('');
	let shared = $state(false);
	let reporting = $state(false);
	let error = $state('');

	const total = $derived(Object.values(post.reactions).reduce((a, b) => a + (b ?? 0), 0));
	const topKinds = $derived(
		(Object.entries(post.reactions) as [ReactionKind, number][])
			.filter(([, n]) => n > 0)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 3)
	);

	async function save() {
		try {
			post = await api<Post>(`/posts/${post.id}`, { method: 'PATCH', body: { body: draft } });
			editing = false;
		} catch (err) {
			error = errorText(err);
		}
	}

	async function remove() {
		menu = false;
		if (!confirm(m.confirm_delete())) return;
		await api(`/posts/${post.id}`, { method: 'DELETE' });
		ondelete?.();
	}

	async function share(e: SubmitEvent) {
		e.preventDefault();
		try {
			await api('/posts', {
				method: 'POST',
				body: { target_type: 'profile', body: shareNote, shared_post_id: post.shared?.id ?? post.id }
			});
			post.share_count++;
			shared = true;
			shareNote = '';
			setTimeout(() => ((sharing = false), (shared = false)), 1200);
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<article class="post card">
	<header>
		<a href="/u/{post.author.handle}"><Avatar user={post.author} /></a>
		<div class="who">
			<p>
				<a class="name" href="/u/{post.author.handle}">{post.author.display_name}</a>{#if post.author.verified}
					&nbsp;<Verified />
				{/if}
				{#if post.target_type === 'community' && post.target}
					<span class="muted">› <a href="/c/{post.target.slug}">{post.target.name}</a></span>
				{:else if post.target_type === 'event' && post.target}
					<span class="muted">› <a href="/events/{post.target.id}">{post.target.title}</a></span>
				{/if}
			</p>
			<a class="muted small time" href="/p/{post.id}"
				><Time iso={post.created_at} />{#if post.edited_at}
					· {m.edited()}
				{/if}</a
			>
		</div>
		<div class="menu-wrap">
			<button class="btn ghost icon" aria-label={m.nav_more()} aria-expanded={menu} onclick={() => (menu = !menu)}>
				<Ellipsis size={18} />
			</button>
			{#if menu}
				<div class="menu card" role="menu">
					{#if post.author.id === me}
						<button role="menuitem" onclick={() => ((draft = post.body), (editing = true), (menu = false))}>
							{m.edit()}
						</button>
						<button role="menuitem" class="danger" onclick={remove}>{m.delete()}</button>
					{:else}
						<button role="menuitem" onclick={() => ((reporting = true), (menu = false))}>{m.report()}</button>
					{/if}
				</div>
			{/if}
		</div>
	</header>

	{#if editing}
		<div class="body stack">
			<textarea bind:value={draft}></textarea>
			<div class="row">
				<button class="btn primary sm" onclick={save}>{m.save()}</button>
				<button class="btn ghost sm" onclick={() => (editing = false)}>{m.cancel()}</button>
			</div>
		</div>
	{:else if post.body}
		<p class={['body text', post.body.length < 90 && !post.media.length && !post.shared && 'big']}>{post.body}</p>
	{/if}

	{#if post.media.length}
		<div class="media"><MediaGrid media={post.media} /></div>
	{/if}

	{#if post.shared}
		<a class="shared" href="/p/{post.shared.id}">
			<div class="row small">
				<Avatar user={post.shared.author} size={24} />
				<strong>{post.shared.author.display_name}</strong>
				<span class="muted"><Time iso={post.shared.created_at} /></span>
			</div>
			{#if post.shared.body}
				<p class="text">{post.shared.body}</p>
			{/if}
			{#if post.shared.media.length}
				<MediaGrid media={post.shared.media} />
			{/if}
		</a>
	{/if}

	{#if total || post.comment_count || post.share_count}
		<div class="stats spread small muted">
			<span
				>{#if total}
					{#each topKinds as [k] (k)}
						{glyph(k)}
					{/each} {total}
				{/if}</span
			>
			<span class="row">
				{#if post.comment_count}
					<button class="plain" onclick={() => (showComments = !showComments)}>
						{m.comment_count({ count: post.comment_count })}
					</button>
				{/if}
				{#if post.share_count}
					<span>{m.share_count({ count: post.share_count })}</span>
				{/if}
			</span>
		</div>
	{/if}

	<footer>
		<ReactButton subject="post" id={post.id} bind:mine={post.my_reaction} bind:counts={post.reactions} />
		<button class="btn ghost" onclick={() => (showComments = !showComments)} aria-expanded={showComments}>
			<MessageCircle size={18} /> {m.comment()}
		</button>
		{#if post.shareable}
			<button class="btn ghost" onclick={() => (sharing = true)}><Repeat2 size={18} /> {m.share()}</button>
		{/if}
	</footer>

	{#if showComments}
		<Comments postId={post.id} {me} postAuthor={post.author.id} oncount={(n) => (post.comment_count = n)} />
	{/if}
	{#if error}
		<p class="error pad">{error}</p>
	{/if}
</article>

<Dialog bind:open={sharing} title={m.share_title()}>
	{#if shared}
		<p>{m.shared_done()}</p>
	{:else}
		<form class="stack" onsubmit={share}>
			<textarea bind:value={shareNote} placeholder={m.share_note()} aria-label={m.share_note()}></textarea>
			<div class="row" style="justify-content: flex-end;">
				<button type="button" class="btn ghost" onclick={() => (sharing = false)}>{m.cancel()}</button>
				<button class="btn primary">{m.share()}</button>
			</div>
		</form>
	{/if}
</Dialog>
<ReportDialog bind:open={reporting} subjectType="post" subjectId={post.id} />

<style>
	.post {
		overflow: visible;
	}
	header {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s4) var(--s4) var(--s3);
	}
	.who {
		flex: 1;
		min-width: 0;
		line-height: 1.3;
	}
	.name {
		font-weight: 600;
		text-decoration: none;
	}
	.who a:hover {
		text-decoration: underline;
	}
	.time {
		text-decoration: none;
	}
	.body {
		padding: 0 var(--s4) var(--s3);
	}
	.text {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.big {
		font-family: var(--serif);
		font-size: 22px;
		line-height: 1.3;
		font-variation-settings: "opsz" 36;
	}
	.media {
		margin-bottom: var(--s2);
	}
	.shared {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		margin: 0 var(--s4) var(--s3);
		padding: var(--s3);
		border: 1px solid var(--line);
		border-radius: var(--r-sm);
		text-decoration: none;
		overflow: hidden;
	}
	.stats {
		padding: var(--s1) var(--s4) var(--s2);
	}
	.plain {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.plain:hover {
		text-decoration: underline;
	}
	footer {
		display: flex;
		gap: var(--s1);
		padding: var(--s1) var(--s2);
		border-top: 1px solid var(--line);
	}
	footer > :global(*) {
		flex: 1;
	}
	footer :global(.btn) {
		width: 100%;
	}
	.menu-wrap {
		position: relative;
	}
	.menu {
		position: absolute;
		right: 0;
		top: 100%;
		z-index: 10;
		min-width: 160px;
		padding: var(--s1);
		box-shadow: 0 6px 20px rgb(0 0 0 / 0.1);
	}
	.menu button {
		display: block;
		width: 100%;
		padding: var(--s2) var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--ink);
		font: 15px var(--sans);
		text-align: left;
		cursor: pointer;
	}
	.menu button:hover {
		background: var(--sunk);
	}
	.menu .danger {
		color: var(--danger);
	}
</style>
