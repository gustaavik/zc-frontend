<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidate } from '$app/navigation';
	import Avatar from '#lib/components/Avatar.svelte';
	import Time from '#lib/components/Time.svelte';
	import { decrypt } from '#lib/e2e.svelte.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { onMessage } from '#lib/realtime.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	onMount(() => onMessage(() => invalidate((u) => u.pathname === '/api/conversations')));
	type Convo = (typeof data.conversations)[number];
	const names = (c: Convo) => c.members.map((u) => u.display_name).join(', ');

	async function preview({ id, last_message: x }: Convo) {
		if (!x?.ciphertext) return x?.body || m.photo();
		const p = await decrypt(id, x.sender_id, x.ciphertext, x.key);
		return p ? p.body || m.photo() : m.e2e_unreadable();
	}
</script>

<svelte:head><title>{m.messages_title()} · Zencial</title></svelte:head>

<div class="page-head"><h1>{m.messages_title()}</h1></div>

<div class="card list-divided">
	{#each data.conversations as c (c.id)}
		<a class={['convo', c.unread > 0 && 'unread']} href="/messages/{c.id}">
			<Avatar user={c.members[0] ?? { display_name: '?', avatar_id: null }} size={48} />
			<span class="txt">
				<span class="spread"
					><strong>{names(c)}</strong>{#if c.last_message}
						<span class="small muted"><Time iso={c.last_message.created_at} /></span>
					{/if}</span
				>
				<span class="small preview">
					{#if c.last_message}
						{c.last_message.sender_id === data.me.id ? m.you() + ': ' : ''}{#await preview(c) then text}
							{text}
						{/await}
					{/if}
				</span>
			</span>
			{#if c.unread}
				<span class="badge">{c.unread}</span>
			{/if}
		</a>
	{:else}
		<p class="pad muted">{m.no_conversations()}</p>
	{/each}
</div>

<style>
	.convo {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3) var(--s4);
		text-decoration: none;
	}
	.convo:hover {
		background: var(--sunk);
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.preview {
		overflow: hidden;
		color: var(--muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.unread .preview {
		color: var(--ink);
		font-weight: 600;
	}
</style>
