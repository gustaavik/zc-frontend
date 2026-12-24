<!-- Notifications as rich rows: bold name, action text, time, unread bar, and Accept/Decline on pending friend requests.
     Used by the bell panel (compact) and the full page (grouped by day). -->
<script lang="ts">
	import {
		AtSign,
		Bell,
		CalendarDays,
		ChartBar,
		Check,
		Heart,
		MessageCircle,
		MessageSquare,
		Package,
		Repeat2,
		UserPlus,
		UsersRound
	} from '@lucide/svelte';
	import { api, errorText } from '#lib/api.ts';
	import { dayLabel, sameDay } from '#lib/format.ts';
	import { flip, fly, rise } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Notification } from '#lib/types.ts';
	import { Avatar, Button, EmptyState, Tabs } from '#lib/ui/index.ts';
	import Time from './Time.svelte';

	let {
		items,
		pending,
		seen = false,
		grouped = false,
		onpick
	}: {
		items: Notification[];
		/** Ids of people whose friend request is still waiting */
		pending: Set<string>;
		/** Once true, the unread bar and dot fade out */
		seen?: boolean;
		grouped?: boolean;
		onpick?: () => void;
	} = $props();

	let filter = $state<'all' | 'unread' | 'requests'>('all');
	const shown = $derived(
		items.filter((n) => (filter === 'unread' ? !n.read : filter === 'requests' ? n.kind === 'friend_request' : true))
	);
	const unreadCount = $derived(items.filter((n) => !n.read).length);
	const requestCount = $derived(
		items.filter((n) => n.kind === 'friend_request' && n.actor && pending.has(n.actor.id)).length
	);

	// What happened to a request answered here; the buttons give way to this
	let answered = $state<Record<string, 'accepted' | 'declined' | 'busy'>>({});
	async function answer(n: Notification, accept: boolean) {
		const id = n.actor!.id;
		answered[id] = 'busy';
		try {
			await api(`/friends/${id}`, { method: accept ? 'POST' : 'DELETE' });
			answered[id] = accept ? 'accepted' : 'declined';
			if (accept) toast(m.friend_accepted());
		} catch (err) {
			delete answered[id];
			toast(errorText(err), { tone: 'error' });
		}
	}

	/** The sentence split around the actor's name, so the name can be bold wherever the language puts it. */
	function parts(n: Notification): [string, string | null, string] {
		const fn = (m as unknown as Record<string, (p: { name: string }) => string>)['notif_' + n.kind];
		if (!fn) return [n.kind, null, ''];
		const [before, after = ''] = fn({ name: '\u0000' }).split('\u0000');
		return [before, n.kind === 'poll_result' ? (n.winner ?? '–') : (n.actor?.display_name ?? 'Zencial'), after];
	}
	function href(n: Notification) {
		if (n.subject_type === 'post') return `/p/${n.subject_id}`;
		if (n.subject_type === 'order') return `/marketplace/orders/${n.subject_id}`;
		if (n.subject_type === 'event') return `/events/${n.subject_id}`;
		if (n.subject_type === 'community' && n.slug) return `/c/${n.slug}`;
		return n.actor ? `/u/${n.actor.handle}` : '/';
	}
	const icons = {
		comment: MessageCircle,
		reply: AtSign,
		mention: AtSign,
		reaction: Heart,
		share: Repeat2,
		friend_request: UserPlus,
		friend_accept: UserPlus,
		message: MessageSquare,
		order: Package,
		event_invite: CalendarDays,
		community_invite: UsersRound,
		poll: ChartBar,
		poll_ending: ChartBar,
		poll_result: ChartBar
	} as Record<string, typeof Bell>;

	let entered = false;
	$effect(() => {
		requestAnimationFrame(() => (entered = true)); // stagger only the first paint
	});
</script>

{#snippet kindIcon(Icon: typeof Bell)}
	<Icon size={11} strokeWidth={2.75} />
{/snippet}

<div class="filters">
	<Tabs
		variant="pill"
		label={m.notifications_title()}
		onselect={(k) => (filter = k as typeof filter)}
		items={[
			{ key: 'all', label: m.filter_all(), current: filter === 'all' },
			{ key: 'unread', label: m.filter_unread(), current: filter === 'unread', count: unreadCount || undefined },
			{ key: 'requests', label: m.filter_requests(), current: filter === 'requests', count: requestCount || undefined }
		]}
	/>
</div>

{#if shown.length}
	<ul class="list">
		{#each shown as n, i (n.id)}
			<li
				animate:flip={{ duration: 240 }}
				in:fly={{ y: -8, duration: 220 }}
				{@attach (el) => {
					if (!entered) rise(el, i);
				}}
			>
				{#if grouped && (i === 0 || !sameDay(shown[i - 1].created_at, n.created_at))}
					<h3 class="day">{dayLabel(n.created_at)}</h3>
				{/if}
				<div class={['row', !n.read && !seen && 'new']}>
					<a class="hit" href={href(n)} onclick={() => onpick?.()}>
						<span class="av">
							{#if n.actor}
								<Avatar user={n.actor} size={40} />
							{:else}
								<span class="sys"><Bell size={18} /></span>
							{/if}
							<span class={['kind', n.kind]}>{@render kindIcon(icons[n.kind] ?? Bell)}</span>
						</span>
						<span class="line">
							<span class="say">
								{parts(n)[0]}{#if parts(n)[1]}
									<strong>{parts(n)[1]}</strong>
								{/if}{parts(n)[2]}
							</span>
							<span class="when"><Time iso={n.created_at} /></span>
						</span>
					</a>
					{#if n.kind === 'friend_request' && n.actor && (pending.has(n.actor.id) || answered[n.actor.id])}
						<div class="acts">
							{#if answered[n.actor.id] === 'accepted'}
								<span class="done ok" in:fly={{ y: 4 }}><Check size={14} /> {m.friends_label()}</span>
							{:else if answered[n.actor.id] === 'declined'}
								<span class="done" in:fly={{ y: 4 }}>{m.declined()}</span>
							{:else}
								<Button
									size="sm"
									variant="primary"
									loading={answered[n.actor.id] === 'busy'}
									onclick={() => answer(n, true)}
								>
									{m.accept()}
								</Button>
								<Button
									size="sm"
									variant="ghost"
									disabled={answered[n.actor.id] === 'busy'}
									onclick={() => answer(n, false)}
								>
									{m.decline()}
								</Button>
							{/if}
						</div>
					{/if}
					{#if !n.read}
						<span class={['unread', seen && 'gone']} aria-hidden="true"></span>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
{:else}
	<EmptyState compact icon={Bell} text={m.nothing_here()} />
{/if}

<style>
	.filters {
		padding: var(--s2) var(--s4) var(--s3);
	}
	.list {
		display: flex;
		flex-direction: column;
		padding: 0 var(--s2) var(--s2);
	}
	.day {
		padding: var(--s4) var(--s3) var(--s2);
		color: var(--text-3);
		font-size: var(--fs-xs);
		font-weight: 650;
	}
	.row {
		position: relative;
		border-radius: var(--r-md);
		transition: background-color var(--t-base) var(--ease-out);
	}
	.row:hover {
		background: var(--surface-2);
	}
	/* Unread: a brand bar on the left edge and a dot on the right */
	.row::before {
		content: "";
		position: absolute;
		top: 12px;
		bottom: 12px;
		left: 0;
		width: 3px;
		border-radius: 0;
		background: var(--brand);
		transform: scaleY(0);
		transition: transform var(--t-slow) var(--ease-out);
	}
	.new::before {
		transform: scaleY(1);
	}
	.unread {
		position: absolute;
		top: 50%;
		right: var(--s3);
		width: 8px;
		height: 8px;
		margin-top: -4px;
		border-radius: 50%;
		background: var(--brand);
		transition:
			opacity var(--t-slow) var(--ease-out),
			transform var(--t-slow) var(--ease-out);
	}
	.unread.gone {
		opacity: 0;
		transform: scale(0);
	}
	.hit {
		display: flex;
		align-items: flex-start;
		gap: var(--s3);
		padding: var(--s3) var(--s6) var(--s3) var(--s3);
		color: inherit;
		text-decoration: none;
	}
	.av {
		position: relative;
		flex: none;
	}
	.sys {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: var(--brand-soft);
		color: var(--brand);
	}
	.kind {
		position: absolute;
		right: -3px;
		bottom: -3px;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border: 2px solid var(--surface);
		border-radius: 50%;
		background: var(--brand);
		color: var(--on-brand);
	}
	.row:hover .kind {
		border-color: var(--surface-2);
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
	.line {
		flex: 1;
		min-width: 0;
		padding-top: 2px;
		display: flex;
		align-items: baseline;
		gap: var(--s3);
	}
	.say {
		flex: 1;
		min-width: 0;
		color: var(--text-2);
		font-size: var(--fs-sm);
		line-height: 1.45;
	}
	.say strong {
		color: var(--text);
		font-weight: 650;
	}
	.when {
		flex: none;
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.new .when {
		color: var(--brand);
		font-weight: 600;
	}
	.acts {
		display: flex;
		align-items: center;
		gap: var(--s2);
		margin: calc(var(--s2) * -1) 0 var(--s3) calc(40px + var(--s3) * 2);
	}
	.done {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--text-3);
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.done.ok {
		color: var(--success);
	}
</style>
