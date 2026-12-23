<!-- Messages: unlock gate, then the inbox beside the open thread (wide screens), or one of the two (phones). -->
<script lang="ts">
	import { errorText } from '#lib/api.ts';
	import Time from '#lib/components/Time.svelte';
	import { create, decrypt, e2e, init, unlock } from '#lib/e2e.svelte.ts';
	import { flip } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { onMessage, onReconnect } from '#lib/realtime.svelte.ts';
	import { Avatar, Badge, Button, EmptyState, Field } from '#lib/ui/index.ts';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { LockKeyhole, ShieldCheck } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let pass = $state('');
	let again = $state('');
	let error = $state('');
	let busy = $state(false);
	let starting_over = $state(false);

	$effect(() => {
		init(data.me.id).catch((err) => {
			console.error(err);
			error = errorText(err);
		});
	});
	onMount(() =>
		onMessage((msg) => {
			// The open thread refreshes the inbox itself, once it has marked the message read
			if (msg.conversation_id === page.params.id && msg.sender.id !== data.me.id) return;
			invalidate((u) => u.pathname === '/api/conversations');
		})
	);

	onMount(() => onReconnect(() => invalidate((u) => u.pathname === '/api/conversations')));

	const setup = $derived(e2e.status === 'none' || starting_over);
	const open = $derived(page.params.id);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		if (setup && pass !== again) return (error = m.e2e_mismatch());
		busy = true;
		try {
			if (setup) await create(pass);
			else if (!(await unlock(pass))) error = m.e2e_wrong();
			pass = again = '';
			starting_over = false;
		} catch (err) {
			console.error(err); // errorText hides non-API errors; keep the cause for debugging
			error = errorText(err);
		} finally {
			busy = false;
		}
	}

	type Convo = (typeof data.conversations)[number];
	const names = (c: Convo) => c.members.map((u) => u.display_name).join(', ');
	// By ciphertext: the inbox reloads on every message, and decrypting each preview again blocks the page.
	const previews = new Map<string, Promise<string>>();
	function preview({ id, last_message: x }: Convo) {
		if (!x?.ciphertext) return x?.body || m.photo();
		let text = previews.get(x.ciphertext);
		if (!text) {
			text = decrypt(id, x.sender_id, x.ciphertext, x.key).then((p) => (p ? p.body || m.photo() : m.e2e_unreadable()));
			previews.set(x.ciphertext, text);
		}
		return text;
	}
</script>

<svelte:head><title>{m.messages_title()} · Zencial</title></svelte:head>

{#if e2e.status === 'ready'}
	<div class={['inbox', 'wide-page', 'fill-screen', open && 'has-open']}>
		<section class="list" aria-label={m.messages_title()}>
			<header>
				<h1>{m.messages_title()}</h1>
				<span class="lock" title={m.e2e_badge()}><ShieldCheck size={16} /> {m.e2e_badge()}</span>
			</header>
			<ul>
				{#each data.conversations as c (c.id)}
					<li animate:flip>
						<a
							class={['convo', c.unread > 0 && 'unread']}
							href="/messages/{c.id}"
							aria-current={open === c.id ? 'page' : undefined}
						>
							<Avatar user={c.members[0] ?? { display_name: '?', avatar_id: null }} size={48} />
							<span class="txt">
								<span class="top">
									<strong>{names(c)}</strong>
									{#if c.last_message}
										<span class="when"><Time iso={c.last_message.created_at} /></span>
									{/if}
								</span>
								<span class="preview">
									{#if c.last_message}
										{c.last_message.sender_id === data.me.id ? m.you() + ': ' : ''}{#await preview(c) then text}
											{text}
										{/await}
									{/if}
								</span>
							</span>
							<Badge count={c.unread} />
						</a>
					</li>
				{:else}
					<li><EmptyState compact text={m.no_conversations()} /></li>
				{/each}
			</ul>
		</section>
		<section class="pane">
			<!-- A thread per conversation: an unsent draft or a running upload must not follow into the next one -->
			{#key open}
				{@render children()}
			{/key}
		</section>
	</div>
{:else if e2e.status !== 'loading' || error}
	<div class="gate-wrap wide-page fill-screen">
		<form class="gate" onsubmit={submit}>
			<span class="gate-ic"><LockKeyhole size={28} /></span>
			<h1>{setup ? m.e2e_setup_title() : m.e2e_unlock_title()}</h1>
			<p class="hint">{setup ? m.e2e_setup_hint() : m.e2e_unlock_hint()}</p>
			{#if starting_over}
				<p class="warn" role="alert">{m.e2e_reset_warning()}</p>
			{/if}
			<Field label={m.e2e_passphrase()} error={!setup ? error : undefined}>
				{#snippet children(a)}
					<input
						{...a}
						type="password"
						bind:value={pass}
						required
						minlength={setup ? 10 : undefined}
						autocomplete={setup ? 'new-password' : 'current-password'}
					>
				{/snippet}
			</Field>
			{#if setup}
				<Field label={m.e2e_passphrase_again()} {error}>
					{#snippet children(a)}
						<input {...a} type="password" bind:value={again} required autocomplete="new-password">
					{/snippet}
				</Field>
			{/if}
			<Button variant="primary" full loading={busy}>{setup ? m.e2e_create() : m.e2e_unlock()}</Button>
			{#if e2e.status === 'locked' && !starting_over}
				<Button variant="ghost" size="sm" type="button" onclick={() => (starting_over = true)}>{m.e2e_forgot()}</Button>
			{/if}
		</form>
	</div>
{/if}

<style>
	/* One screen tall and never scrolls as a page, so the composer is always visible */
	.inbox {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr);
		min-height: 0;
	}
	.list,
	.pane {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--surface);
	}
	.has-open .list,
	.inbox:not(.has-open) .pane {
		display: none;
	}
	.list header {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--s5) var(--s5) var(--s3);
	}
	.list h1 {
		font-size: var(--fs-xl);
	}
	.lock {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--success);
		font-size: var(--fs-xs);
		font-weight: 600;
	}
	.list ul {
		flex: 1;
		padding: 0 var(--s2) var(--s2);
		overflow-y: auto;
	}
	.convo {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3);
		border-radius: var(--r-md);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.convo:hover {
		background: var(--surface-2);
	}
	.convo[aria-current="page"] {
		background: var(--brand-soft);
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--s2);
	}
	.top strong {
		overflow: hidden;
		font-weight: 620;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.when {
		flex: none;
		color: var(--text-3);
		font-size: 12px;
	}
	.preview {
		overflow: hidden;
		color: var(--text-3);
		font-size: var(--fs-sm);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.unread strong,
	.unread .preview {
		color: var(--text);
		font-weight: 700;
	}

	.gate-wrap {
		display: grid;
		flex: 1;
		place-items: center;
		min-height: 0;
		padding: var(--s4);
		overflow-y: auto;
	}
	.gate {
		display: flex;
		width: 100%;
		flex-direction: column;
		gap: var(--s4);
		max-width: 440px;
		padding: var(--s7) var(--s6);
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
		animation: rise var(--t-slow) var(--ease-out);
	}
	.gate-ic {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: var(--r-md);
		background: var(--brand-soft);
		color: var(--brand);
	}
	.gate h1 {
		font-size: var(--fs-xl);
	}
	.hint {
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.warn {
		padding: var(--s3) var(--s4);
		border-radius: var(--r-sm);
		background: var(--danger-soft);
		color: var(--danger);
		font-size: var(--fs-sm);
	}

	@media (min-width: 900px) {
		.inbox {
			grid-template-columns: 360px minmax(0, 1fr);
			overflow: hidden;
		}
		.has-open .list,
		.inbox:not(.has-open) .pane {
			display: flex;
		}
		.list {
			border-right: 1px solid var(--border);
		}
	}
</style>
