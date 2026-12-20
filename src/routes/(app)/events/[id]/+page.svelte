<script lang="ts">
	import { MapPin } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { api, mediaUrl } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Composer from '#lib/components/Composer.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import { dateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Event } from '#lib/types.ts';
	import EventForm from '../EventForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	$effect.pre(() => {
		posts = data.posts;
	});
	const e = $derived(data.event);
	const isHost = $derived(e.host.id === data.me.id);
	let editing = $state(false);

	async function rsvp(status: 'going' | 'interested' | null) {
		await api(`/events/${e.id}/rsvp`, status ? { method: 'PUT', body: { status } } : { method: 'DELETE' });
		invalidateAll();
	}
	async function remove() {
		if (!confirm(m.confirm_delete())) return;
		await api(`/events/${e.id}`, { method: 'DELETE' });
		goto('/events');
	}
	const going = $derived(data.attendees.filter((a) => a.status === 'going'));
</script>

<svelte:head><title>{e.title} · Zencial</title></svelte:head>

{#if editing}
	<div class="page-head">
		<h1>{m.edit()}</h1>
		<button class="btn ghost" onclick={() => (editing = false)}>{m.cancel()}</button>
	</div>
	<EventForm
		initial={e}
		submitLabel={m.save()}
		onsubmit={async (v) => {
			await api<Event>(`/events/${e.id}`, { method: 'PATCH', body: { ...v, cover_id: v.cover_id ?? '' } });
			editing = false;
			invalidateAll();
		}}
	/>
{:else}
	<article class="card head">
		{#if e.cover_id}
			<img class="cover" src={mediaUrl(e.cover_id)} alt="">
		{/if}
		<div class="pad stack">
			<p class="when">
				{dateTime(e.starts_at)}{#if e.ends_at}
					– {dateTime(e.ends_at)}
				{/if}
			</p>
			<h1>{e.title}</h1>
			<ul class="facts small">
				{#if e.location}
					<li><MapPin size={16} /> {e.location}</li>
				{/if}
				<li>
					<Avatar user={e.host} size={20} /> {m.hosted_by({ name: e.host.display_name })}{#if e.community}
						· <a href="/c/{e.community.slug}">{e.community.name}</a>
					{/if}
				</li>
			</ul>
			<div class="row rsvp">
				<button
					class={['btn', e.my_rsvp === 'going' && 'primary']}
					onclick={() => rsvp(e.my_rsvp === 'going' ? null : 'going')}
				>
					{m.going()}
				</button>
				<button
					class={['btn', e.my_rsvp === 'interested' && 'primary']}
					onclick={() => rsvp(e.my_rsvp === 'interested' ? null : 'interested')}
				>
					{m.interested()}
				</button>
				{#if isHost}
					<span class="grow"></span>
					<button class="btn ghost" onclick={() => (editing = true)}>{m.edit()}</button>
					<button class="btn ghost danger" onclick={remove}>{m.delete()}</button>
				{/if}
			</div>
			{#if e.description}
				<p class="desc">{e.description}</p>
			{/if}
			<div class="small muted">{m.going_count({ count: e.going })} · {m.interested_count({ count: e.interested })}</div>
			{#if going.length}
				<div class="faces">
					{#each going.slice(0, 12) as a (a.user.id)}
						<a href="/u/{a.user.handle}" title={a.user.display_name}><Avatar user={a.user} size={32} /></a>
					{/each}
				</div>
			{/if}
		</div>
	</article>

	<h2 class="sec">{m.discussion()}</h2>
	<div class="stack">
		<Composer
			targetType="event"
			targetId={e.id}
			placeholder={m.composer_placeholder_in({ name: e.title })}
			onposted={(p) => posts.unshift(p)}
		/>
		<PostList bind:posts path="/posts?target_type=event&target_id={e.id}" me={data.me.id} />
	</div>
{/if}

<style>
	.head {
		overflow: hidden;
	}
	.cover {
		width: 100%;
		max-height: 320px;
		object-fit: cover;
	}
	.when {
		color: var(--accent);
		font-weight: 600;
		font-size: 14px;
	}
	.facts {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--ink-2);
	}
	.facts li {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.rsvp {
		flex-wrap: wrap;
	}
	.grow {
		flex: 1;
	}
	.desc {
		white-space: pre-wrap;
	}
	.faces {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.sec {
		margin: var(--s6) 0 var(--s4);
	}
</style>
