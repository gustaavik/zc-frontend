<script lang="ts">
	import { ArrowLeft, ImagePlus, LockKeyholeOpen, SendHorizontal } from '@lucide/svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText, upload } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import MediaGrid from '#lib/components/MediaGrid.svelte';
	import { decrypt, encrypt, fileUrl, type Payload, publicKeys, uploadFile } from '#lib/e2e.svelte.ts';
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

	// Decrypted payloads by message id: undefined while working, null when unreadable.
	let plain = $state<Record<string, Payload | null>>({});
	let keys = $state<Record<string, string> | null>(null);
	// Members who haven't set up encryption; while there are any, messages go unencrypted.
	const missing = $derived(keys ? [...c.members, data.me].filter((u) => !keys?.[u.id]) : []);
	const sealed = $derived(keys !== null && missing.length === 0);

	function reveal(list: Message[]) {
		for (const x of list)
			if (x.ciphertext && !(x.id in plain))
				decrypt(c.id, x.sender.id, x.ciphertext, x.key).then((p) => (plain[x.id] = p));
	}
	const refreshKeys = async () => (keys = await publicKeys(c.id));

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
			keys = null;
			refreshKeys().catch(() => {});
			reveal(messages);
			toBottom();
			markRead();
		});
	});

	onMount(() =>
		onMessage((msg) => {
			if (msg.conversation_id !== c.id || messages.some((x) => x.id === msg.id)) return;
			messages.push(msg);
			reveal([msg]);
			if (msg.sender.id !== data.me.id) {
				live.messages = Math.max(0, live.messages - 1);
				api(`/conversations/${c.id}/read`, { method: 'POST' });
			}
			toBottom();
		})
	);

	async function send(file?: { id: string; key?: string; type?: string }) {
		if (!body.trim() && !file) return;
		sending = true;
		error = '';
		try {
			let req: object = { body, media_id: file?.id };
			let payload: Payload | undefined;
			// Fresh keys for every send, so a member who just set up or replaced theirs can read it.
			await refreshKeys();
			if (sealed) {
				payload = { body: body.trim(), file: file?.key ? (file as Payload['file']) : undefined };
				req = { ...(await encrypt(c.id, keys ?? {}, payload)), media_id: file?.id };
			}
			const msg = await api<Message>(`/conversations/${c.id}/messages`, { method: 'POST', body: req });
			if (payload) plain[msg.id] = payload;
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
			await refreshKeys();
			await send(sealed ? await uploadFile(file) : await upload(file));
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
					{#if !msg.ciphertext}
						{#if msg.media}
							<div class="media"><MediaGrid media={[msg.media]} /></div>
						{/if}
						{#if msg.body}
							<p>{msg.body}</p>
						{/if}
					{:else if plain[msg.id] === null}
						<p class="muted"><em>{m.e2e_unreadable()}</em></p>
					{:else if plain[msg.id]}
						{#if plain[msg.id]?.file}
							<div class="media">{@render file(plain[msg.id]!.file!)}</div>
						{:else if msg.media}
							<div class="media"><MediaGrid media={[msg.media]} /></div>
						{/if}
						{#if plain[msg.id]?.body}
							<p>{plain[msg.id]?.body}</p>
						{/if}
					{:else}
						<p aria-busy="true">…</p>
					{/if}
				</div>
			</div>
		{/each}
	</div>

	{#if missing.length}
		<p class="plain small">
			<LockKeyholeOpen size={14} /> {m.e2e_not_encrypted({ names: missing.map((u) => u.display_name).join(', ') })}
		</p>
	{/if}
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
			maxlength={5000}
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

{#snippet file(f: NonNullable<Payload['file']>)}
	{#await fileUrl(f)}
		<p aria-busy="true">…</p>
	{:then url}
		{#if f.type.startsWith('video/')}
			<!-- svelte-ignore a11y_media_has_caption -->
			<video src={url} controls playsinline class="single"></video>
		{:else}
			<a href={url} target="_blank" rel="noopener"><img src={url} alt="" class="single"></a>
		{/if}
	{:catch}
		<p class="muted"><em>{m.e2e_unreadable()}</em></p>
	{/await}
{/snippet}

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
	.plain {
		display: flex;
		align-items: center;
		gap: var(--s1);
		padding: var(--s2) var(--s4) 0;
		color: var(--muted);
	}
	.media video,
	.media img {
		display: block;
		max-width: 100%;
		max-height: 320px;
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
