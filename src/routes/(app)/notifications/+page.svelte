<script lang="ts">
	import { AtSign, Bell, Heart, MessageCircle, MessageSquare, Package, Repeat2, UserPlus } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import Time from '#lib/components/Time.svelte';
	import { rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { live } from '#lib/realtime.svelte.ts';
	import type { Notification } from '#lib/types.ts';
	import { Avatar, Card, EmptyState, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let seen = $state(false);

	// Marked read on arrival; the unread tint fades a moment later so the reader still sees what's new
	onMount(() => {
		api('/notifications/read', { method: 'POST' }).then(
			() => (live.notifications = 0),
			() => {}
		);
		const t = setTimeout(() => (seen = true), 2500);
		return () => clearTimeout(t);
	});

	function text(n: Notification) {
		const name = n.actor?.display_name ?? 'Zencial';
		const fn = (m as unknown as Record<string, (p: { name: string }) => string>)['notif_' + n.kind];
		return fn ? fn({ name }) : n.kind;
	}
	function href(n: Notification) {
		if (n.subject_type === 'post') return `/p/${n.subject_id}`;
		if (n.subject_type === 'order') return `/marketplace/orders/${n.subject_id}`;
		return n.actor ? `/u/${n.actor.handle}` : '/';
	}
	const icons = {
		comment: MessageCircle,
		reply: AtSign,
		reaction: Heart,
		share: Repeat2,
		friend_request: UserPlus,
		friend_accept: UserPlus,
		message: MessageSquare,
		order: Package
	} as Record<string, typeof Bell>;

	// Group by calendar day, newest first (the API already sorts)
	const day = (iso: string) => new Date(iso).toDateString();
	const groups = $derived(
		data.notifications.reduce<{ key: string; label: string; items: Notification[] }[]>((acc, n) => {
			const k = day(n.created_at);
			if (acc.at(-1)?.key !== k) acc.push({ key: k, label: n.created_at, items: [] });
			acc.at(-1)!.items.push(n);
			return acc;
		}, [])
	);
</script>

{#snippet kindIcon(Icon: typeof Bell)}
	<Icon size={12} strokeWidth={2.5} />
{/snippet}

<svelte:head><title>{m.notifications_title()} · Zencial</title></svelte:head>

<PageHeader title={m.notifications_title()} />

{#if data.notifications.length}
	<div class="groups">
		{#each groups as g, gi (g.key)}
			<Card flush>
				<h2 class="day"><Time iso={g.label} /></h2>
				<ul>
					{#each g.items as n, i (n.id)}
						<li {@attach (el) => rise(el, gi * 3 + i)}>
							<a class={['n', !n.read && !seen && 'new']} href={href(n)}>
								<span class="av">
									{#if n.actor}
										<Avatar user={n.actor} size={44} />
									{:else}
										<span class="sys"><Bell size={20} /></span>
									{/if}
									<span class={['kind', n.kind]}>{@render kindIcon(icons[n.kind] ?? Bell)}</span>
								</span>
								<span class="txt">
									<span>{text(n)}</span>
									<span class="when"><Time iso={n.created_at} /></span>
								</span>
								{#if !n.read}
									<span class={['dot', seen && 'gone']} aria-hidden="true"></span>
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</Card>
		{/each}
	</div>
{:else}
	<Card><EmptyState icon={Bell} text={m.nothing_here()} /></Card>
{/if}

<style>
	.groups {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.day {
		padding: var(--s4) var(--s5) var(--s2);
		color: var(--text-3);
		font-size: var(--fs-xs);
		font-weight: 650;
	}
	ul {
		padding-bottom: var(--s2);
	}
	.n {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin: 0 var(--s2);
		padding: var(--s3);
		border-radius: var(--r-md);
		text-decoration: none;
		transition: background-color var(--t-slow) var(--ease-out);
	}
	.n:hover {
		background: var(--surface-2);
	}
	.new {
		background: color-mix(in srgb, var(--brand-soft) 60%, transparent);
	}
	.av {
		position: relative;
		flex: none;
	}
	.sys {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--brand-soft);
		color: var(--brand);
	}
	.kind {
		position: absolute;
		right: -2px;
		bottom: -2px;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border: 2px solid var(--surface);
		border-radius: 50%;
		background: var(--brand);
		color: var(--on-brand);
	}
	.kind.reaction {
		background: var(--signal);
		color: var(--on-signal);
	}
	.kind.friend_request,
	.kind.friend_accept {
		background: var(--heather);
		color: #fff;
	}
	.kind.order {
		background: var(--success);
		color: #fff;
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		font-size: var(--fs-sm);
		line-height: 1.4;
	}
	.when {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.new .when {
		color: var(--brand);
		font-weight: 600;
	}
	.dot {
		flex: none;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--brand);
		transition:
			opacity var(--t-slow) var(--ease-out),
			transform var(--t-slow) var(--ease-out);
	}
	.dot.gone {
		opacity: 0;
		transform: scale(0);
	}
</style>
