<script lang="ts">
	import { Lock } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Composer from '#lib/components/Composer.svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import ImageField from '#lib/components/ImageField.svelte';
	import PostList from '#lib/components/PostList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let posts = $state(untrack(() => data.posts));
	$effect.pre(() => {
		posts = data.posts;
	});
	const c = $derived(data.c);
	let error = $state('');

	async function act(path: string, method = 'POST', body?: unknown) {
		error = '';
		try {
			await api(path, { method, body });
			await invalidateAll();
		} catch (err) {
			error = errorText(err);
		}
	}

	let edit = $state(
		untrack(() => ({
			name: data.c.name,
			description: data.c.description,
			visibility: data.c.visibility,
			avatar_id: data.c.avatar_id,
			cover_id: data.c.cover_id
		}))
	);
	let saved = $state(false);
	async function save(e: SubmitEvent) {
		e.preventDefault();
		await act(`/communities/${c.slug}`, 'PATCH', edit);
		saved = !error;
	}

	const roleLabel = (r: string) => ({ owner: m.role_owner(), moderator: m.role_moderator() })[r] ?? '';
	const tabs = $derived([
		['posts', m.posts()],
		['members', m.members()],
		['about', m.about()]
	]);
</script>

<svelte:head><title>{c.name} · Zencial</title></svelte:head>

<section class="head card">
	{#if c.cover_id}
		<div class="cover" style:background-image={`url(${mediaUrl(c.cover_id as string)})`}></div>
	{/if}
	<div class="info stack">
		<div class="spread">
			<div>
				<h1>{c.name}</h1>
				<p class="muted small row">
					{#if c.visibility === 'private'}
						<Lock size={13} /> {m.private()}
					{:else}
						{m.public()}
					{/if}
					· {m.members_count({ count: c.member_count })}
				</p>
			</div>
			{#if !c.my_role}
				<button class="btn primary" onclick={() => act(`/communities/${c.slug}/join`)}>
					{c.visibility === 'public' ? m.join() : m.request_join()}
				</button>
			{:else if c.my_role === 'pending'}
				<button class="btn" onclick={() => act(`/communities/${c.slug}/leave`)}>{m.pending()}</button>
			{:else if c.my_role !== 'owner'}
				<button class="btn" onclick={() => act(`/communities/${c.slug}/leave`)}>{m.leave()}</button>
			{/if}
		</div>
		{#if c.description}
			<p class="desc">{c.description}</p>
		{/if}
		{#if error}
			<p class="error">{error}</p>
		{/if}
	</div>
	<nav class="tabs">
		{#each tabs as [key, label] (key)}
			<a href="?tab={key}" aria-current={data.tab === key ? 'page' : undefined} data-sveltekit-noscroll>{label}</a>
		{/each}
	</nav>
</section>

{#if !data.canSee}
	<p class="card pad muted locked">{m.private_locked()}</p>
{:else if data.tab === 'posts'}
	<div class="stack">
		{#if data.member}
			<Composer
				targetType="community"
				targetId={c.id}
				placeholder={m.composer_placeholder_in({ name: c.name })}
				onposted={(p) => posts.unshift(p)}
			/>
		{/if}
		<PostList bind:posts path="/posts?target_type=community&target_id={c.id}" me={data.me.id} />
	</div>
{:else if data.tab === 'members'}
	<div class="stack">
		{#if data.pending.length}
			<section class="card pad stack">
				<h2>{m.pending_members()}</h2>
				{#each data.pending as p (p.user.id)}
					<div class="member">
						<a href="/u/{p.user.handle}" class="who"><Avatar user={p.user} size={36} /> {p.user.display_name}</a>
						<button
							class="btn sm primary"
							onclick={() => act(`/communities/${c.slug}/members/${p.user.id}`, 'PUT', {})}
						>
							{m.approve()}
						</button>
						<button class="btn sm" onclick={() => act(`/communities/${c.slug}/members/${p.user.id}`, 'DELETE')}>
							{m.decline()}
						</button>
					</div>
				{/each}
			</section>
		{/if}
		<section class="card pad stack">
			{#each data.members as mem (mem.user.id)}
				<div class="member">
					<a href="/u/{mem.user.handle}" class="who"><Avatar user={mem.user} size={36} /> {mem.user.display_name}</a>
					<span class="small muted">{roleLabel(mem.role)}</span>
					{#if data.isMod && mem.role !== 'owner' && mem.user.id !== data.me.id}
						{#if c.my_role === 'owner'}
							<button
								class="btn sm ghost"
								onclick={() =>
									act(`/communities/${c.slug}/members/${mem.user.id}`, 'PUT', {
										role: mem.role === 'moderator' ? 'member' : 'moderator'
									})}
							>
								{mem.role === 'moderator' ? m.remove_mod() : m.make_mod()}
							</button>
						{/if}
						{#if mem.role === 'member' || c.my_role === 'owner'}
							<button
								class="btn sm ghost danger"
								onclick={() =>
									confirm(m.kick() + '?') && act(`/communities/${c.slug}/members/${mem.user.id}`, 'DELETE')}
							>
								{m.kick()}
							</button>
						{/if}
					{/if}
				</div>
			{/each}
		</section>
	</div>
{:else}
	<div class="stack">
		<section class="card pad stack">
			<div class="spread">
				<h2>{m.events_title()}</h2>
				{#if data.member}
					<a class="btn sm" href="/events/new?community={c.id}">{m.new_event()}</a>
				{/if}
			</div>
			{#each data.events as e (e.id)}
				<EventRow {e} />
			{:else}
				<p class="muted">{m.nothing_here()}</p>
			{/each}
		</section>
		{#if data.isMod}
			<form class="card pad stack" onsubmit={save}>
				<h2>{m.settings_community()}</h2>
				<label>{m.community_name()}<input bind:value={edit.name} required maxlength="80"></label>
				<label>{m.description()}<textarea bind:value={edit.description} maxlength="2000"></textarea></label>
				<label
					>{m.visibility()}
					<select bind:value={edit.visibility}>
						<option value="public">{m.public()}</option>
						<option value="private">{m.private()}</option>
					</select>
				</label>
				<ImageField bind:value={edit.avatar_id} label={m.avatar()} />
				<ImageField bind:value={edit.cover_id} label={m.cover()} wide />
				<div class="row">
					<button class="btn primary">{m.save()}</button>{#if saved}
						<span class="muted small">{m.saved()}</span>
					{/if}
				</div>
			</form>
		{/if}
	</div>
{/if}

<style>
	.head {
		margin-bottom: var(--s5);
		overflow: hidden;
	}
	.cover {
		height: 140px;
		background: var(--sunk) center / cover;
	}
	.info {
		padding: var(--s4) var(--s5) var(--s3);
		gap: var(--s3);
	}
	.desc {
		white-space: pre-wrap;
	}
	.tabs {
		padding: 0 var(--s5);
		border-bottom: 0;
		border-top: 1px solid var(--line);
	}
	.locked {
		text-align: center;
		padding: var(--s6);
	}
	.member {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.who {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--s3);
		min-width: 0;
		font-weight: 500;
		text-decoration: none;
	}
</style>
