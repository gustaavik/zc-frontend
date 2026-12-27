<script lang="ts">
	import { ImageOff, Link, MessageCircle, Pencil, Flag, Repeat2, Trash2, Video } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import { statusLabel } from '#lib/categories.ts';
	import { price } from '#lib/format.ts';
	import { flip, reduced, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { reorder, sortable } from '#lib/reorder.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Media, Post, ReactionKind } from '#lib/types.ts';
	import { Avatar, Button, Dialog, Menu } from '#lib/ui/index.ts';
	import Comments from './Comments.svelte';
	import MediaGrid from './MediaGrid.svelte';
	import MoveButtons from './MoveButtons.svelte';
	import MusicChip from './MusicChip.svelte';
	import Poll from './Poll.svelte';
	import ReactButton from './ReactButton.svelte';
	import ReportDialog from './ReportDialog.svelte';
	import Time from './Time.svelte';
	import Supporter from './Supporter.svelte';
	import Verified from './Verified.svelte';
	import { glyph } from './reactions.ts';

	let {
		post = $bindable(),
		me,
		ondelete,
		openComments = false
	}: { post: Post; me: string; ondelete?: () => void; openComments?: boolean } = $props();

	let showComments = $state(untrack(() => openComments));
	let editing = $state(false);
	let draft = $state('');
	let order = $state.raw<Media[]>([]);
	const move = (from: number, to: number) => (order = reorder(order, from, to));
	let saving = $state(false);
	let sharing = $state(false);
	let shareNote = $state('');
	let sharingBusy = $state(false);
	let reporting = $state(false);
	let confirmDelete = $state(false);
	let deleting = $state(false);
	let react: ReturnType<typeof ReactButton>;

	const total = $derived(Object.values(post.reactions).reduce((a, b) => a + (b ?? 0), 0));
	const shownTotal = new Tween(
		untrack(() => total),
		{ duration: 400, easing: cubicOut }
	);
	$effect(() => {
		shownTotal.set(total, { duration: reduced() ? 0 : 400 });
	});
	const topKinds = $derived(
		(Object.entries(post.reactions) as [ReactionKind, number][])
			.filter(([, n]) => n > 0)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 3)
	);

	async function save() {
		saving = true;
		try {
			post = await api<Post>(`/posts/${post.id}`, {
				method: 'PATCH',
				body: { body: draft, media_ids: order.map((x) => x.id) }
			});
			editing = false;
			toast(m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			saving = false;
		}
	}

	async function remove() {
		deleting = true;
		try {
			await api(`/posts/${post.id}`, { method: 'DELETE' });
			confirmDelete = false;
			toast(m.deleted());
			ondelete?.();
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			deleting = false;
		}
	}

	async function share(e: SubmitEvent) {
		e.preventDefault();
		sharingBusy = true;
		try {
			await api('/posts', {
				method: 'POST',
				body: { target_type: 'profile', body: shareNote, shared_post_id: post.shared?.id ?? post.id }
			});
			post.share_count++;
			shareNote = '';
			sharing = false;
			toast(m.shared_done());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			sharingBusy = false;
		}
	}

	async function copyLink() {
		await navigator.clipboard.writeText(`${location.origin}/p/${post.id}`);
		toast(m.copied());
	}
</script>

<article class="post">
	<header>
		<a href="/u/{post.author.handle}" tabindex="-1" aria-hidden="true"><Avatar user={post.author} size={44} /></a>
		<div class="who">
			<p class="line">
				<a class="name" href="/u/{post.author.handle}">{post.author.display_name}</a>
				{#if post.author.verified}
					<Verified />
				{/if}
				{#if post.author.supporter}
					<Supporter />
				{/if}
				{#if post.target_type === 'community' && post.target}
					<span class="target">› <a href="/c/{post.target.slug}">{post.target.name}</a></span>
				{:else if post.target_type === 'event' && post.target}
					<span class="target">› <a href="/events/{post.target.id}">{post.target.title}</a></span>
				{/if}
			</p>
			<a class="time" href="/p/{post.id}"
				><Time iso={post.created_at} />{#if post.edited_at}
					&nbsp;· {m.edited()}
				{/if}</a
			>
		</div>
		<Menu label={m.nav_more()}>
			<button role="menuitem" onclick={copyLink}><Link size={18} /> {m.copy_link()}</button>
			{#if post.author.id === me}
				<button role="menuitem" onclick={() => ((draft = post.body), (order = post.media), (editing = true))}>
					<Pencil size={18} /> {m.edit()}
				</button>
				<hr>
				<button role="menuitem" class="danger" onclick={() => (confirmDelete = true)}>
					<Trash2 size={18} /> {m.delete()}
				</button>
			{:else}
				<button role="menuitem" onclick={() => (reporting = true)}><Flag size={18} /> {m.report()}</button>
			{/if}
		</Menu>
	</header>

	{#if editing}
		<form
			class="edit"
			transition:slide
			onsubmit={(e) => {
				e.preventDefault();
				save();
			}}
		>
			<!-- svelte-ignore a11y_autofocus -->
			<textarea
				bind:value={draft}
				aria-label={m.edit()}
				autofocus
				onkeydown={(e) => e.key === 'Escape' && (editing = false)}
			></textarea>
			{#if order.length > 1}
				<ul class="order">
					{#each order as x, i (x.id)}
						<li animate:flip {@attach sortable(i, move)}>
							{#if x.status === 'ready'}
								<img src={mediaUrl(x.id, x.kind === 'video' ? 'poster' : undefined)} alt="" draggable="false">
							{:else}
								<Video size={24} aria-hidden="true" />
							{/if}
							<MoveButtons {i} count={order.length} {move} />
						</li>
					{/each}
				</ul>
			{/if}
			<div class="acts">
				<Button variant="ghost" size="sm" type="button" onclick={() => (editing = false)}>{m.cancel()}</Button>
				<Button variant="primary" size="sm" loading={saving}>{m.save()}</Button>
			</div>
		</form>
	{:else if post.body}
		<p class={['text', post.body.length < 90 && !post.media.length && !post.shared && 'big']}>{post.body}</p>
	{/if}

	{#if post.poll}
		<Poll bind:post poll={post.poll} />
	{/if}

	{#if post.music}
		<div class="song"><MusicChip track={post.music} from={post.music.start} autoplay /></div>
	{/if}

	{#if post.media.length}
		<div class="media"><MediaGrid media={post.media} ondoubletap={() => !post.my_reaction && react.set('love')} /></div>
	{/if}

	{#if post.shared}
		<a class="shared" href="/p/{post.shared.id}">
			<span class="shared-who">
				<Avatar user={post.shared.author} size={24} />
				<strong>{post.shared.author.display_name}</strong>
				<span class="time"><Time iso={post.shared.created_at} /></span>
			</span>
			{#if post.shared.body}
				<p class="text">{post.shared.body}</p>
			{/if}
			{#if post.shared.media.length}
				<MediaGrid media={post.shared.media} />
			{/if}
		</a>
	{/if}

	{#if post.listing}
		<a class="listing" href="/marketplace/{post.listing.id}">
			<span class="cover">
				{#if post.listing.cover_id}
					<img src={mediaUrl(post.listing.cover_id)} alt="" loading="lazy">
				{:else}
					<ImageOff size={24} strokeWidth={1.5} aria-hidden="true" />
				{/if}
			</span>
			<span class="listing-body">
				<strong>{price(post.listing.price_minor, post.listing.currency)}</strong>
				<span>{post.listing.title}</span>
				{#if post.listing.status !== 'active'}
					<span class="listing-status">{statusLabel(post.listing.status)}</span>
				{/if}
			</span>
		</a>
	{/if}

	{#if total || post.comment_count || post.share_count}
		<div class="stats">
			<span class="rx">
				{#if total}
					<span class="glyphs">
						{#each topKinds as [k] (k)}
							<span>{glyph(k)}</span>
						{/each}
					</span>
					<span class="num">{Math.round(shownTotal.current)}</span>
				{/if}
			</span>
			<span class="counts">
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
		<ReactButton
			bind:this={react}
			subject="post"
			id={post.id}
			bind:mine={post.my_reaction}
			bind:counts={post.reactions}
		/>
		<button class="act" onclick={() => (showComments = !showComments)} aria-expanded={showComments}>
			<MessageCircle size={18} /> <span>{m.comment()}</span>
		</button>
		{#if post.shareable}
			<button class="act" onclick={() => (sharing = true)}><Repeat2 size={18} /> <span>{m.share()}</span></button>
		{/if}
	</footer>

	{#if showComments}
		<div transition:slide>
			<Comments postId={post.id} {me} postAuthor={post.author.id} oncount={(n) => (post.comment_count = n)} />
		</div>
	{/if}
</article>

<Dialog bind:open={sharing} title={m.share_title()}>
	<form id="share-{post.id}" onsubmit={share}>
		<textarea bind:value={shareNote} placeholder={m.share_note()} aria-label={m.share_note()}></textarea>
	</form>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (sharing = false)}>{m.cancel()}</Button>
		<Button variant="primary" type="submit" form="share-{post.id}" loading={sharingBusy}>{m.share()}</Button>
	{/snippet}
</Dialog>

<Dialog bind:open={confirmDelete} title={m.delete()}>
	<p>{m.confirm_delete()}</p>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (confirmDelete = false)}>{m.cancel()}</Button>
		<Button variant="danger" loading={deleting} onclick={remove}><Trash2 size={16} /> {m.delete()}</Button>
	{/snippet}
</Dialog>

<ReportDialog bind:open={reporting} subjectType="post" subjectId={post.id} />

<style>
	.post {
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
	}
	header {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s4) var(--s3) var(--s3) var(--s5);
	}
	.who {
		flex: 1;
		min-width: 0;
		line-height: 1.3;
	}
	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
	}
	.name {
		font-weight: 680;
		text-decoration: none;
	}
	.name:hover,
	.target a:hover {
		text-decoration: underline;
	}
	.target {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.target a {
		color: var(--text);
		font-weight: 600;
		text-decoration: none;
	}
	.time {
		color: var(--text-3);
		font-size: var(--fs-xs);
		text-decoration: none;
	}
	.time:hover {
		color: var(--text-2);
	}
	.text {
		padding: 0 var(--s5) var(--s3);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.big {
		font-size: var(--fs-xl);
		line-height: 1.35;
		letter-spacing: -0.015em;
	}
	.edit {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		padding: 0 var(--s5) var(--s3);
	}
	.order {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
	.order li {
		position: relative;
		display: grid;
		place-items: center;
		width: 96px;
		height: 96px;
		overflow: hidden;
		border-radius: var(--r-sm);
		background: var(--surface-2);
		color: var(--text-3);
	}
	.order img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.acts {
		display: flex;
		justify-content: flex-end;
		gap: var(--s2);
	}
	.media {
		padding: 0 var(--s3) var(--s3);
	}
	.song {
		padding: 0 var(--s5) var(--s3);
	}
	.shared {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		margin: 0 var(--s5) var(--s3);
		padding: var(--s3) var(--s4);
		border: 1px solid var(--border);
		border-left: 3px solid var(--brand);
		border-radius: var(--r-sm);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.shared:hover,
	.listing:hover {
		background: var(--surface-2);
	}
	.listing {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin: 0 var(--s5) var(--s3);
		padding: var(--s2);
		border: 1px solid var(--border);
		border-radius: var(--r-sm);
		color: inherit;
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.cover {
		display: grid;
		flex: none;
		place-items: center;
		width: 80px;
		height: 80px;
		overflow: hidden;
		border-radius: var(--r-sm);
		background: var(--surface-2);
		color: var(--text-3);
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.listing-body {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.listing-status {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.shared .text {
		padding: 0;
	}
	.shared-who {
		display: flex;
		align-items: center;
		gap: var(--s2);
		font-size: var(--fs-sm);
	}
	.stats {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
		padding: var(--s1) var(--s5) var(--s2);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.rx {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.glyphs {
		display: flex;
	}
	.glyphs span {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		margin-left: -5px;
		border: 2px solid var(--surface);
		border-radius: 50%;
		background: var(--surface-2);
		font-size: 12px;
	}
	.glyphs span:first-child {
		margin-left: 0;
	}
	.num {
		font-variant-numeric: tabular-nums;
	}
	.counts {
		display: flex;
		gap: var(--s3);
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
		color: var(--text);
		text-decoration: underline;
	}
	footer {
		display: grid;
		grid-auto-columns: 1fr;
		grid-auto-flow: column;
		gap: var(--s1);
		margin: 0 var(--s3);
		padding: var(--s1) 0;
		border-top: 1px solid var(--border);
	}
	footer > :global(.wrap) {
		display: grid;
	}
	.act {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--s2);
		height: 40px;
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--text-2);
		font: 600 var(--fs-sm) var(--font);
		cursor: pointer;
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.act:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	.act:active {
		transform: scale(0.95);
	}
	.act[aria-expanded="true"] {
		color: var(--brand);
	}
	@media (max-width: 420px) {
		header {
			padding-left: var(--s4);
		}
		.text,
		.stats {
			padding-inline: var(--s4);
		}
	}
</style>
