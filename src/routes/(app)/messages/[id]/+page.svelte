<script lang="ts">
	import { ArrowLeft, ImagePlus, SendHorizontal } from '@lucide/svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText, upload } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import MediaGrid from '#lib/components/MediaGrid.svelte';
	import { dateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { live, onMessage } from '#lib/realtime.svelte.ts';
	import type { Message } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let messages = $state(untrack(() => data.messages));
	let body = $state(
		untrack(() =>
			page.url.searchParams.get('about') ? `${page.url.origin}/marketplace/${page.url.searchParams.get('about')}\n` : ''
		)
	);
	let error = $state('');
	let sending = $state(false);
	let more = $state(untrack(() => data.messages.length >= 50));
	let scroller: HTMLElement;
	const c = $derived(data.conversation);

	async function toBottom() {
		await tick();
		scroller?.scrollTo({ top: scroller.scrollHeight });
	}

	async function markRead() {
		await api(`/conversations/${c.id}/read`, { method: 'POST' });
		live.messages = Math.max(0, live.messages - c.unread);
		c.unread = 0;
	}

	$effect.pre(() => {
		messages = data.messages;
		untrack(() => {
			toBottom();
			markRead();
		});
	});

	onMount(() =>
		onMessage((msg) => {
			if (msg.conversation_id !== c.id || messages.some((x) => x.id === msg.id)) return;
			messages.push(msg);
			if (msg.sender.id !== data.me.id) {
				live.messages = Math.max(0, live.messages - 1);
				api(`/conversations/${c.id}/read`, { method: 'POST' });
			}
			toBottom();
		})
	);

	async function send(mediaId?: string) {
		if (!body.trim() && !mediaId) return;
		sending = true;
		error = '';
		try {
			const msg = await api<Message>(`/conversations/${c.id}/messages`, {
				method: 'POST',
				body: { body, media_id: mediaId }
			});
			if (!messages.some((x) => x.id === msg.id)) messages.push(msg);
			body = '';
			toBottom();
		} catch (err) {
			error = errorText(err);
		} finally {
			sending = false;
		}
	}

	async function attach(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		try {
			await send((await upload(file)).id);
		} catch (err) {
			error = errorText(err);
		}
	}

	async function older() {
		const prev = await api<Message[]>(`/conversations/${c.id}/messages?limit=50&before=${messages[0].id}`);
		messages.unshift(...prev.reverse());
		more = prev.length >= 50;
	}

	// Group runs of messages from the same sender within 5 minutes.
	const startsRun = (i: number) =>
		i === 0 ||
		messages[i - 1].sender.id !== messages[i].sender.id ||
		Date.parse(messages[i].created_at) - Date.parse(messages[i - 1].created_at) > 300000;
</script>

<svelte:head><title>{c.members.map((u) => u.display_name).join(', ')} · Zencial</title></svelte:head>

<div class="thread card">
	<header>
		<a class="btn ghost icon" href="/messages" aria-label={m.back()}><ArrowLeft size={18} /></a>
		{#each c.members.slice(0, 1) as u (u.id)}
			<a href="/u/{u.handle}" class="row who"
				><Avatar user={u} size={36} /> <strong>{c.members.map((x) => x.display_name).join(', ')}</strong></a
			>
		{/each}
	</header>

	<div class="scroll" bind:this={scroller}>
		{#if more}
			<button class="btn sm older" onclick={older}>{m.load_more()}</button>
		{/if}
		{#each messages as msg, i (msg.id)}
			<div class={['msg', msg.sender.id === data.me.id && 'mine', startsRun(i) && 'first']}>
				{#if startsRun(i)}
					<span class="stamp small muted">{dateTime(msg.created_at)}</span>
				{/if}
				<div class="bubble">
					{#if msg.media}
						<div class="media"><MediaGrid media={[msg.media]} /></div>
					{/if}
					{#if msg.body}
						<p>{msg.body}</p>
					{/if}
				</div>
			</div>
		{/each}
	</div>

	<form
		class="composer"
		onsubmit={(e) => {
			e.preventDefault();
			send();
		}}
	>
		<label class="btn ghost icon" aria-label={m.add_media()}
			><ImagePlus size={20} /><input
				type="file"
				accept="image/*,video/*"
				onchange={attach}
				class="visually-hidden"
			></label
		>
		<textarea
			bind:value={body}
			rows="1"
			placeholder={m.message_placeholder()}
			aria-label={m.message_placeholder()}
			onkeydown={(e) => {
				if (e.key === 'Enter' && !e.shiftKey) {
					e.preventDefault();
					send();
				}
			}}
		></textarea>
		<button class="btn primary icon" disabled={sending || !body.trim()} aria-label={m.send()}>
			<SendHorizontal size={18} />
		</button>
	</form>
	{#if error}
		<p class="error pad">{error}</p>
	{/if}
</div>

<style>
	.thread {
		display: flex;
		flex-direction: column;
		height: calc(100dvh - 180px);
		min-height: 400px;
		overflow: hidden;
	}
	@media (min-width: 900px) {
		.thread {
			height: calc(100dvh - 64px);
		}
	}
	header {
		display: flex;
		align-items: center;
		gap: var(--s2);
		padding: var(--s2) var(--s3);
		border-bottom: 1px solid var(--line);
	}
	.who {
		text-decoration: none;
	}
	.scroll {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--s1);
		padding: var(--s4);
		overflow-y: auto;
	}
	.older {
		align-self: center;
		margin-bottom: var(--s3);
	}
	.msg {
		display: flex;
		flex-direction: column;
		align-items: start;
	}
	.msg.mine {
		align-items: end;
	}
	.first {
		margin-top: var(--s3);
	}
	.stamp {
		align-self: center;
		margin-bottom: var(--s2);
	}
	.bubble {
		max-width: min(78%, 440px);
		border-radius: 16px;
		background: var(--sunk);
		overflow: hidden;
	}
	.mine .bubble {
		background: var(--ink);
		color: var(--paper);
	}
	.bubble:has(.media) {
		max-width: min(78%, 320px);
	}
	.bubble p {
		padding: var(--s2) var(--s4);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.media {
		min-width: 200px;
	}
	/* In a bubble the image sets the size: no letterbox around it */
	.media :global(.single) {
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 320px;
		background: none;
	}
	.composer {
		display: flex;
		align-items: end;
		gap: var(--s2);
		padding: var(--s2) var(--s3);
		border-top: 1px solid var(--line);
	}
	.composer textarea {
		min-height: 40px;
		max-height: 160px;
		padding: var(--s2) var(--s4);
		border-radius: 20px;
		resize: none;
		field-sizing: content;
	}
	.composer label {
		cursor: pointer;
	}
</style>
