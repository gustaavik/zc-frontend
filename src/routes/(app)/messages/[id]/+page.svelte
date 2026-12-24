<script lang="ts">
	import {
		ArrowDown,
		ArrowLeft,
		Flag,
		ImagePlus,
		LockKeyhole,
		LockKeyholeOpen,
		SendHorizontal,
		SmilePlus
	} from '@lucide/svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { api, errorText, upload } from '#lib/api.ts';
	import EmojiPicker from '#lib/components/EmojiPicker.svelte';
	import MediaGrid from '#lib/components/MediaGrid.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import {
		decrypt,
		encrypt,
		fileUrl,
		openReaction,
		type Payload,
		publicKeys,
		sealReaction,
		uploadFile
	} from '#lib/e2e.svelte.ts';
	import { quickEmojis } from '#lib/emoji.ts';
	import { clock, dateTime, dayLabel, sameDay } from '#lib/format.ts';
	import { fade, fly, reduced, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { live, onMessage, onReaction, onReconnect, type ReactionEvent, syncCounts } from '#lib/realtime.svelte.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Message } from '#lib/types.ts';
	import { Avatar, Button } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	type Shown = Message & { pending?: boolean };
	let { data }: PageProps = $props();
	let messages = $state<Shown[]>(untrack(() => data.messages));
	let body = $state(
		untrack(() =>
			page.url.searchParams.get('about') ? `${page.url.origin}/marketplace/${page.url.searchParams.get('about')}\n` : ''
		)
	);
	let more = $state(untrack(() => data.messages.length >= 50));
	let loadingOlder = $state(false);
	let scroller: HTMLElement;
	let area: HTMLTextAreaElement;
	let atBottom = $state(true);
	let unseen = $state(0);
	let tmp = 0;
	// Fixed for this page's life (the layout keys it by conversation): a derived one would point a message
	// still being sent at whichever conversation the reader opens next.
	const c = untrack(() => data.conversation);

	// Decrypted payloads by message id: undefined while working, null when unreadable.
	let plain = $state<Record<string, Payload | null>>({});
	let keys = $state<Record<string, string> | null>(null);
	// Members who haven't set up encryption; while there are any, messages go unencrypted.
	const missing = $derived(keys ? [...c.members, data.me].filter((u) => !keys?.[u.id]) : []);
	const sealed = $derived(keys !== null && missing.length === 0);

	// Decrypted reactions by their ciphertext (which changes with every new reaction): null while working or unreadable.
	let faces = $state<Record<string, string | null>>({});

	function reveal(list: Message[]) {
		for (const x of list) {
			if (x.ciphertext && !(x.id in plain))
				decrypt(c.id, x.sender.id, x.ciphertext, x.key).then((p) => (plain[x.id] = p));
			for (const r of x.reactions ?? []) {
				const ct = r.ciphertext;
				if (!ct || ct in faces) continue;
				faces[ct] = null;
				openReaction(c.id, x.id, r.user_id, x.key, ct).then((e) => (faces[ct] = e));
			}
		}
	}

	const emojiOf = (r: Message['reactions'][number]) => r.emoji ?? (r.ciphertext ? faces[r.ciphertext] : null);
	const myEmoji = (x: Message) => {
		const r = x.reactions?.find((r) => r.user_id === data.me.id);
		return r ? emojiOf(r) : null;
	};
	/** Readable reactions grouped by emoji, in the order they were first given. */
	function groups(x: Message) {
		const g = new Map<string, string[]>();
		for (const r of x.reactions ?? []) {
			const e = emojiOf(r);
			if (e) g.set(e, [...(g.get(e) ?? []), r.user_id]);
		}
		return [...g];
	}
	const names = (ids: string[]) =>
		ids.map((id) => (id === data.me.id ? m.you() : c.members.find((u) => u.id === id)?.display_name)).join(', ');

	function applyReaction(e: Pick<ReactionEvent, 'message_id' | 'reaction' | 'removed'>) {
		const x = messages.find((y) => y.id === e.message_id);
		if (!x) return;
		x.reactions = (x.reactions ?? []).filter((r) => r.user_id !== e.reaction.user_id);
		if (!e.removed) {
			x.reactions.push(e.reaction);
			reveal([x]);
		}
	}

	/** Sets our reaction to emoji, or removes it when it's already ours. */
	async function react(x: Message, emoji: string) {
		const removed = myEmoji(x) === emoji;
		const reaction: Message['reactions'][number] = { user_id: data.me.id };
		try {
			if (removed) await api(`/messages/${x.id}/reaction`, { method: 'DELETE' });
			else {
				if (x.ciphertext) {
					const ct = await sealReaction(c.id, x.id, x.key, emoji);
					if (!ct) return toast(m.e2e_unreadable(), { tone: 'error' });
					faces[ct] = emoji;
					reaction.ciphertext = ct;
				} else reaction.emoji = emoji;
				await api(`/messages/${x.id}/reaction`, { method: 'PUT', body: reaction });
			}
			applyReaction({ message_id: x.id, reaction, removed });
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		}
	}

	// The full emoji picker, open under the message whose tools are showing.
	let picking = $state(false);
	const refreshKeys = async () => (keys = await publicKeys(c.id));

	async function toBottom(smooth = false) {
		await tick();
		scroller?.scrollTo({ top: scroller.scrollHeight, behavior: smooth && !reduced() ? 'smooth' : 'auto' });
		unseen = 0;
	}
	function onscroll() {
		atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
		if (atBottom) unseen = 0;
	}

	async function markRead() {
		if (!c.unread) return;
		await api(`/conversations/${c.id}/read`, { method: 'POST' });
		live.messages = Math.max(0, live.messages - c.unread);
		c.unread = 0;
		invalidate((u) => u.pathname === '/api/conversations');
	}

	// Reset only when this page's own data loads (another conversation). The inbox layout reloads on
	// every new message, which hands us the same data.messages array; resetting then would drop live messages.
	let loaded: Message[] | null = null;
	$effect.pre(() => {
		const fresh = data.messages;
		untrack(() => {
			if (fresh === loaded) return;
			loaded = fresh;
			messages = fresh;
			keys = null;
			refreshKeys().catch(() => {});
			reveal(messages);
			toBottom();
			markRead();
		});
	});

	/** Fetches what arrived while the socket was down. */
	async function catchUp() {
		const fresh = (await api<Message[]>(`/conversations/${c.id}/messages?limit=50`)).reverse();
		const missed = fresh.filter((x) => !messages.some((y) => y.id === x.id));
		if (!missed.length) return;
		if (missed.length < fresh.length) messages.push(...missed);
		else {
			// More was missed than one page holds: start over from the newest, older ones load on demand
			messages = fresh;
			more = fresh.length >= 50;
		}
		reveal(missed);
		await api(`/conversations/${c.id}/read`, { method: 'POST' });
		syncCounts();
		invalidate((u) => u.pathname === '/api/conversations');
		if (atBottom) toBottom(true);
		else unseen += missed.length;
	}

	onMount(() => {
		const offReconnect = onReconnect(() => catchUp().catch(() => {}));
		const offReaction = onReaction((e) => e.conversation_id === c.id && applyReaction(e));
		const offMessage = onMessage((msg) => {
			if (msg.conversation_id !== c.id || messages.some((x) => x.id === msg.id)) return;
			messages.push(msg);
			reveal([msg]);
			if (msg.sender.id !== data.me.id) {
				live.messages = Math.max(0, live.messages - 1);
				// Refresh the inbox once the read is saved, or it shows this open thread as unread
				api(`/conversations/${c.id}/read`, { method: 'POST' }).then(() =>
					invalidate((u) => u.pathname === '/api/conversations')
				);
			}
			// Follow the conversation unless the reader has scrolled up to read older messages
			if (atBottom) toBottom(true);
			else unseen++;
		});
		return () => {
			offReconnect();
			offReaction();
			offMessage();
		};
	});

	/** Shows the message at once, then swaps in the server's copy (or takes it back if sending fails). */
	async function send(file?: { id: string; key?: string; type?: string }) {
		const text = body.trim();
		if (!text && !file) return;
		const draft = body;
		const temp: Shown = {
			id: `tmp-${tmp++}`,
			conversation_id: c.id,
			body: text,
			created_at: new Date().toISOString(),
			sender: data.me,
			media: null,
			reactions: [],
			ciphertext: null,
			key: null,
			pending: true
		};
		messages.push(temp);
		body = '';
		toBottom(true);
		try {
			let req: object = { body: text, media_id: file?.id };
			let payload: Payload | undefined;
			// Fresh keys for every send, so a member who just set up or replaced theirs can read it.
			await refreshKeys();
			if (sealed) {
				payload = { body: text, file: file?.key ? (file as Payload['file']) : undefined };
				req = { ...(await encrypt(c.id, keys ?? {}, payload)), media_id: file?.id };
			}
			const msg = await api<Message>(`/conversations/${c.id}/messages`, { method: 'POST', body: req });
			if (payload) plain[msg.id] = payload;
			const i = messages.findIndex((x) => x.id === temp.id);
			// The socket may have delivered it already; then just drop the placeholder
			if (messages.some((x) => x.id === msg.id)) {
				if (i >= 0) messages.splice(i, 1);
			} else if (i >= 0) messages[i] = msg;
			else messages.push(msg);
		} catch (err) {
			messages = messages.filter((x) => x.id !== temp.id);
			body = draft;
			toast(`${m.not_sent()}: ${errorText(err)}`, { tone: 'error' });
		}
	}

	let attaching = $state(false);
	async function attach(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		attaching = true;
		try {
			await refreshKeys();
			await send(sealed ? await uploadFile(file) : await upload(file));
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			attaching = false;
		}
	}

	async function older() {
		loadingOlder = true;
		const before = scroller.scrollHeight;
		try {
			const prev = await api<Message[]>(`/conversations/${c.id}/messages?limit=50&before=${messages[0].id}`);
			messages.unshift(...prev.reverse());
			reveal(prev);
			more = prev.length >= 50;
			await tick();
			scroller.scrollTop += scroller.scrollHeight - before; // keep the reader's place
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			loadingOlder = false;
		}
	}

	// The sent time shows under one message at a time, after tapping it
	let timeFor = $state<string | null>(null);
	function toggleTime(e: Event, id: string) {
		if ((e.target as Element).closest('a, button, video')) return; // media keeps its own click
		timeFor = timeFor === id ? null : id;
		picking = false;
	}

	let reported = $state('');
	let reporting = $state(false);
	const mine = (x: Message) => x.sender.id === data.me.id;
	const newDay = (i: number) => i === 0 || !sameDay(messages[i - 1].created_at, messages[i].created_at);
	// Group runs of messages from the same sender within 5 minutes, never across days.
	const startsRun = (i: number) =>
		newDay(i) ||
		messages[i - 1].sender.id !== messages[i].sender.id ||
		Date.parse(messages[i].created_at) - Date.parse(messages[i - 1].created_at) > 300000;
	const endsRun = (i: number) => i === messages.length - 1 || startsRun(i + 1);
</script>

<svelte:head><title>{c.members.map((u) => u.display_name).join(', ')} · Zencial</title></svelte:head>

<ReportDialog bind:open={reporting} subjectType="message" subjectId={reported} hint={m.report_message_hint()} />

<div class="thread">
	<header>
		<Button variant="ghost" icon round href="/messages" class="back" aria-label={m.back()}
			><ArrowLeft size={20} /></Button
		>
		<a href="/u/{c.members[0]?.handle}" class="who">
			{#if c.members[0]}
				<Avatar user={c.members[0]} size={40} />
			{/if}
			<span>
				<strong>{c.members.map((x) => x.display_name).join(', ')}</strong>
				{#if keys !== null}
					<span class={['seal', !sealed && 'open']} transition:fade>
						{#if sealed}
							<LockKeyhole size={12} /> {m.e2e_badge()}
						{:else}
							<LockKeyholeOpen size={12} />
						{/if}
					</span>
				{/if}
			</span>
		</a>
	</header>

	<div class="scroll" bind:this={scroller} {onscroll} aria-live="polite">
		{#if more}
			<div class="older"><Button size="sm" loading={loadingOlder} onclick={older}>{m.load_more()}</Button></div>
		{/if}
		{#each messages as msg, i (msg.id)}
			{#if newDay(i)}
				<div class="day" role="separator"><span>{dayLabel(msg.created_at)}</span></div>
			{/if}
			<div
				class={['msg', mine(msg) && 'mine', startsRun(i) && 'first', endsRun(i) && 'last', msg.pending && 'pending']}
				in:fly={{ y: 12, x: mine(msg) ? 12 : -12, duration: 260 }}
			>
				<div
					class="bubble"
					role="button"
					tabindex="0"
					aria-expanded={timeFor === msg.id}
					onclick={(e) => toggleTime(e, msg.id)}
					onkeydown={(e) => {
						if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
							e.preventDefault();
							toggleTime(e, msg.id);
						}
					}}
				>
					{#if !msg.ciphertext}
						{#if msg.media}
							<div class="media"><MediaGrid media={[msg.media]} /></div>
						{/if}
						{#if msg.body}
							<p>{msg.body}</p>
						{/if}
					{:else if plain[msg.id] === null}
						<p class="unreadable"><em>{m.e2e_unreadable()}</em></p>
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
						<p class="dots" aria-busy="true"><span></span><span></span><span></span></p>
					{/if}
				</div>
				{#if groups(msg).length}
					<div class="reactions">
						{#each groups(msg) as [e, users] (e)}
							<button
								type="button"
								class={['chip', users.includes(data.me.id) && 'on']}
								aria-pressed={users.includes(data.me.id)}
								aria-label="{e} {names(users)}"
								title={names(users)}
								onclick={() => react(msg, e)}
							>
								{e}{#if users.length > 1}
									<span>{users.length}</span>
								{/if}
							</button>
						{/each}
					</div>
				{/if}
				{#if timeFor === msg.id}
					<div class="tools" transition:slide={{ duration: 160 }}>
						<time class="at" datetime={msg.created_at} title={dateTime(msg.created_at)}>{clock(msg.created_at)}</time>
						{#if !msg.pending && (!msg.ciphertext || plain[msg.id])}
							<div class="react" role="group" aria-label={m.react()}>
								{#each quickEmojis as e}
									<button
										type="button"
										class={['pick', myEmoji(msg) === e && 'on']}
										aria-pressed={myEmoji(msg) === e}
										onclick={() => react(msg, e)}
									>
										{e}
									</button>
								{/each}
								<button
									type="button"
									class={['pick', 'more', picking && 'on']}
									aria-label={m.other_emoji()}
									title={m.other_emoji()}
									aria-expanded={picking}
									onclick={() => (picking = !picking)}
								>
									<SmilePlus size={18} />
								</button>
							</div>
						{/if}
						{#if !mine(msg)}
							<Button
								size="sm"
								variant="ghost"
								onclick={() => {
									reported = msg.id;
									reporting = true;
								}}
							>
								<Flag size={14} /> {m.report()}
							</Button>
						{/if}
					</div>
					{#if picking}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<div class="emoji" onkeydown={(e) => e.key === 'Escape' && (picking = false)}>
							<EmojiPicker
								onpick={(e) => {
									picking = false;
									react(msg, e);
								}}
							/>
						</div>
					{/if}
				{/if}
			</div>
		{/each}
	</div>

	{#if unseen}
		<button class="jump" transition:fly={{ y: 12 }} onclick={() => toBottom(true)}>
			<ArrowDown size={16} /> {m.new_messages()} ({unseen})
		</button>
	{/if}

	{#if missing.length}
		<p class="plain">
			<LockKeyholeOpen size={14} /> {m.e2e_not_encrypted({ names: missing.map((u) => u.display_name).join(', ') })}
		</p>
	{/if}
	<form
		class="composer"
		onsubmit={(e) => {
			e.preventDefault();
			send();
			area.focus();
		}}
	>
		<label class={['attach', attaching && 'busy']} aria-label={m.add_media()}>
			<ImagePlus size={20} />
			<input type="file" accept="image/*,video/*" onchange={attach} class="visually-hidden" disabled={attaching}>
		</label>
		<textarea
			bind:this={area}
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
		<button class={['send', body.trim() && 'ready']} disabled={!body.trim()} aria-label={m.send()}>
			<SendHorizontal size={18} />
		</button>
	</form>
</div>

{#snippet file(f: NonNullable<Payload['file']>)}
	{#await fileUrl(f)}
		<p class="dots" aria-busy="true"><span></span><span></span><span></span></p>
	{:then url}
		{#if f.type.startsWith('video/')}
			<!-- svelte-ignore a11y_media_has_caption -->
			<video src={url} controls playsinline class="single"></video>
		{:else}
			<a href={url} target="_blank" rel="noopener"><img src={url} alt="" class="single"></a>
		{/if}
	{:catch}
		<p class="unreadable"><em>{m.e2e_unreadable()}</em></p>
	{/await}
{/snippet}

<style>
	.thread {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
	header {
		display: flex;
		align-items: center;
		gap: var(--s2);
		min-height: 68px;
		padding: var(--s2) var(--s4);
		border-bottom: 1px solid var(--border);
	}
	.who {
		display: flex;
		align-items: center;
		gap: var(--s3);
		min-width: 0;
		text-decoration: none;
	}
	.who > span {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.3;
	}
	.who strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.seal {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--success);
		font-size: 12px;
		font-weight: 600;
	}
	.seal.open {
		color: var(--text-3);
	}

	.scroll {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		padding: var(--s4) var(--s5);
		overflow-y: auto;
		overscroll-behavior: contain;
		background:
			radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--brand-soft) 60%, transparent), transparent 40%),
			var(--surface);
	}
	.older {
		display: flex;
		justify-content: center;
		margin-bottom: var(--s3);
	}
	.msg {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.msg.mine {
		align-items: flex-end;
	}
	.first {
		margin-top: var(--s3);
	}
	.day {
		position: sticky;
		top: 0;
		z-index: 1;
		display: flex;
		justify-content: center;
		margin: var(--s5) 0 var(--s1);
		pointer-events: none;
	}
	.day span {
		padding: 4px var(--s3);
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		background: var(--surface);
		color: var(--text-2);
		font-size: 12px;
		font-weight: 600;
	}
	.bubble {
		cursor: pointer;
	}
	.at {
		color: var(--text-3);
		font-size: 11px;
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2);
		margin: 4px 6px var(--s1);
	}
	.mine .tools {
		flex-direction: row-reverse;
	}
	.react {
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 2px;
		border: 1px solid var(--border);
		background: var(--surface);
	}
	.pick,
	.chip {
		border: 0;
		background: none;
		font: inherit;
		line-height: 1;
		cursor: pointer;
	}
	.pick {
		width: 32px;
		height: 32px;
		font-size: 18px;
		transition: transform var(--t-fast) var(--ease-spring);
	}
	.pick:hover {
		transform: scale(1.2);
	}
	.pick.on {
		background: var(--brand-soft);
	}
	.more {
		display: grid;
		place-items: center;
		color: var(--text-2);
	}
	.emoji {
		margin: 0 6px var(--s2);
	}
	.reactions {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin: -6px 8px 2px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		height: 24px;
		padding: 0 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 14px;
	}
	.chip span {
		color: var(--text-2);
		font-size: 11px;
		font-weight: 600;
	}
	.chip.on {
		border-color: var(--brand);
		background: var(--brand-soft);
	}
	.bubble {
		max-width: min(78%, 460px);
		overflow: hidden;
		border-radius: 0;
		background: var(--surface-2);
		transition: opacity var(--t-base) var(--ease-out);
	}
	.first .bubble {
		border-top-left-radius: 0;
	}
	.last .bubble {
		border-bottom-left-radius: 0;
	}
	.mine .bubble {
		border-radius: 0;
		background: var(--brand);
		color: var(--on-brand);
	}
	.mine.first .bubble {
		border-top-right-radius: 0;
	}
	.mine.last .bubble {
		border-bottom-right-radius: 0;
	}
	.pending .bubble {
		opacity: 0.6;
	}
	.bubble:has(.media) {
		max-width: min(78%, 320px);
	}
	.bubble p {
		padding: 9px 14px;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.unreadable {
		opacity: 0.7;
	}
	.media {
		min-width: 200px;
	}
	.media :global(.single),
	.media video,
	.media img {
		display: block;
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 320px;
		border-radius: 0;
		background: none;
	}
	/* Three dots while a message is being decrypted */
	.dots {
		display: flex;
		gap: 4px;
		padding: 14px 16px !important;
	}
	.dots span {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
		opacity: 0.4;
		animation: dot 1s var(--ease-in-out) infinite;
	}
	.dots span:nth-child(2) {
		animation-delay: 0.15s;
	}
	.dots span:nth-child(3) {
		animation-delay: 0.3s;
	}
	@keyframes dot {
		50% {
			opacity: 1;
			transform: translateY(-3px);
		}
	}

	.jump {
		position: absolute;
		bottom: 84px;
		left: 50%;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 36px;
		padding: 0 var(--s4);
		border: 0;
		border-radius: var(--r-pill);
		background: var(--text);
		color: var(--surface);
		box-shadow: var(--shadow-pop);
		font: 600 var(--fs-xs) var(--font);
		cursor: pointer;
		translate: -50% 0;
	}
	.plain {
		display: flex;
		align-items: center;
		gap: var(--s1);
		padding: var(--s2) var(--s5) 0;
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.composer {
		display: flex;
		align-items: flex-end;
		gap: var(--s2);
		padding: var(--s3) var(--s4);
		border-top: 1px solid var(--border);
	}
	.attach,
	.send {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		cursor: pointer;
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out),
			transform var(--t-base) var(--ease-spring);
	}
	.attach {
		color: var(--text-2);
	}
	.attach:hover {
		background: var(--surface-2);
		color: var(--brand);
	}
	.attach:focus-within {
		outline: 2px solid var(--brand);
	}
	.attach.busy {
		opacity: 0.5;
		cursor: progress;
	}
	.send {
		background: var(--surface-2);
		color: var(--text-3);
		transform: scale(0.9);
	}
	.send.ready {
		background: var(--brand);
		color: var(--on-brand);
		transform: none;
	}
	.send.ready:active {
		transform: scale(0.9);
	}
	textarea {
		min-height: 44px;
		max-height: 160px;
		padding: 10px 18px;
		border-radius: 0;
		resize: none;
		field-sizing: content;
	}
	@media (min-width: 900px) {
		.thread :global(.back) {
			display: none;
		}
	}
</style>
