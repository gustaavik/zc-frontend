<script lang="ts">
	import { MapPin, MessageSquare } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { api, mediaUrl } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Composer from '#lib/components/Composer.svelte';
	import FriendButton from '#lib/components/FriendButton.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import { dateShort } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Conversation } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	$effect.pre(() => {
		posts = data.posts;
	});
	const p = $derived(data.profile);

	async function message() {
		const c = await api<Conversation>('/conversations', { method: 'POST', body: { user_ids: [p.id] } });
		goto(`/messages/${c.id}`);
	}
</script>

<svelte:head><title>{p.display_name} · Zencial</title></svelte:head>

<section class="head card">
	{#if p.cover_id}
		<div class="cover" style:background-image={`url(${mediaUrl(p.cover_id)})`}></div>
	{/if}
	<div class={['info', !p.cover_id && 'bare']}>
		<div class="av"><Avatar user={p} size={96} /></div>
		<div class="actions row">
			{#if p.friendship === 'self'}
				<a class="btn" href="/settings">{m.edit_profile()}</a>
			{:else}
				<FriendButton userId={p.id} state={p.friendship} />
				<button class="btn" onclick={message}><MessageSquare size={16} /> {m.message()}</button>
			{/if}
		</div>
		<h1>
			{p.display_name}
			{#if p.verified}
				<Verified size={22} />
			{/if}
		</h1>
		<p class="muted">@{p.handle}</p>
		{#if p.bio}
			<p class="bio">{p.bio}</p>
		{/if}
		<p class="meta row small muted">
			{#if p.location}
				<span class="row"><MapPin size={14} /> {p.location}</span> ·
			{/if}
			<a href="/friends?user={p.id}">{m.friends_count({ count: p.friend_count })}</a> ·
			<span>{m.joined({ date: dateShort(p.created_at) })}</span>
		</p>
	</div>
</section>

<div class="stack">
	{#if p.friendship === 'self'}
		<Composer onposted={(x) => posts.unshift(x)} />
	{/if}
	<PostList bind:posts path="/posts?target_type=profile&target_id={p.id}" me={data.me.id} />
</div>

<style>
	.head {
		margin-bottom: var(--s5);
		overflow: hidden;
	}
	.cover {
		height: 180px;
		background: var(--sunk) center / cover;
	}
	.info {
		position: relative;
		display: flow-root; /* keeps the avatar's negative margin inside, so the actions sit below the cover */
		padding: 0 var(--s5) var(--s5);
	}
	.bare {
		padding-top: var(--s5);
	}
	.bare .av {
		margin-top: 0;
	}
	.av {
		margin-top: -48px;
		width: fit-content;
		border: 4px solid var(--surface);
		border-radius: 50%;
	}
	.actions {
		position: absolute;
		top: var(--s4);
		right: var(--s5);
	}
	h1 {
		margin-top: var(--s3);
	}
	.bio {
		margin-top: var(--s3);
		white-space: pre-wrap;
	}
	.meta {
		flex-wrap: wrap;
		margin-top: var(--s3);
	}
	.meta a {
		color: inherit;
	}
	@media (max-width: 520px) {
		.actions {
			position: static;
			margin-top: var(--s3);
		}
	}
</style>
