<!-- The bell in the top bar: opens a panel with the latest notifications. Closes on Escape, outside click or picking a row. -->
<script lang="ts">
	import { Bell } from '@lucide/svelte';
	import { afterNavigate } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { pop } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { live } from '#lib/realtime.svelte.ts';
	import type { Notification, UserRef } from '#lib/types.ts';
	import { Badge, Button, Skeleton } from '#lib/ui/index.ts';
	import NotificationList from './NotificationList.svelte';

	let open = $state(false);
	let items = $state<Notification[] | null>(null);
	let pending = $state(new Set<string>());
	let failed = $state(false);
	let seen = $state(false);
	let wrap: HTMLDivElement;
	let btn: HTMLButtonElement;
	let seenTimer: ReturnType<typeof setTimeout>;
	const id = $props.id();

	async function load() {
		failed = false;
		try {
			const [list, req] = await Promise.all([
				api<Notification[]>('/notifications?limit=10'),
				api<{ incoming: UserRef[] }>('/friends/requests')
			]);
			items = list;
			pending = new Set(req.incoming.map((u) => u.id));
			if (list.some((n) => !n.read)) {
				await api('/notifications/read', { method: 'POST' });
				live.notifications = 0;
				clearTimeout(seenTimer);
				seen = false;
				seenTimer = setTimeout(() => (seen = true), 2500);
			}
		} catch {
			failed = true;
		}
	}

	function toggle() {
		open = !open;
		if (open) load();
	}
	function close(refocus = true) {
		if (!open) return;
		open = false;
		if (refocus) btn.focus();
	}

	// Something new while the panel is open: fetch again so it slides in
	let lastCount = 0;
	$effect(() => {
		const c = live.notifications;
		if (open && c > lastCount) load();
		lastCount = c;
	});
	afterNavigate(() => close(false));
</script>

<svelte:window
	onpointerdown={(e) => open && !wrap.contains(e.target as Node) && close(false)}
	onkeydown={(e) => e.key === 'Escape' && close()}
/>

<div class="bell" bind:this={wrap}>
	<button
		bind:this={btn}
		type="button"
		class={['iconbtn', open && 'on']}
		aria-label={m.nav_notifications()}
		aria-expanded={open}
		aria-controls="{id}-panel"
		onclick={toggle}
	>
		<Bell size={20} />
		<span class="dot"><Badge count={live.notifications} /></span>
	</button>

	{#if open}
		<section id="{id}-panel" class="panel" aria-label={m.notifications_title()} transition:pop={{ start: 0.96 }}>
			<header><h2>{m.notifications_title()}</h2></header>
			<div class="scroll">
				{#if failed}
					<div class="state">
						<p>{m.load_failed()}</p>
						<Button size="sm" onclick={load}>{m.try_again()}</Button>
					</div>
				{:else if items === null}
					<div class="skel">
						{#each [0, 1, 2] as i (i)}
							<div class="skel-row">
								<Skeleton circle h="40px" /><span><Skeleton w="80%" /><Skeleton w="40%" h="10px" /></span>
							</div>
						{/each}
					</div>
				{:else}
					<NotificationList {items} {pending} {seen} onpick={() => close(false)} />
				{/if}
			</div>
			<footer><a href="/notifications" onclick={() => close(false)}>{m.see_all()}</a></footer>
		</section>
	{/if}
</div>

<style>
	.bell {
		position: relative;
	}
	.iconbtn {
		position: relative;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-2);
		cursor: pointer;
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out);
	}
	.iconbtn:hover,
	.iconbtn.on {
		background: var(--surface-2);
		color: var(--text);
	}
	.dot {
		position: absolute;
		top: 4px;
		right: 2px;
	}
	.dot :global(.ui-badge) {
		box-shadow: 0 0 0 2px var(--surface);
	}
	.panel {
		position: absolute;
		top: calc(100% + 8px);
		right: -8px;
		z-index: var(--z-sheet);
		display: flex;
		flex-direction: column;
		width: 400px;
		max-height: 70dvh;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		transform-origin: top right;
	}
	header {
		padding: var(--s4) var(--s5) 0;
	}
	h2 {
		font-size: var(--fs-lg);
	}
	.scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.state {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s3);
		padding: var(--s4) var(--s5);
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.skel {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		padding: var(--s5);
	}
	.skel-row {
		display: flex;
		gap: var(--s3);
	}
	.skel-row span {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--s2);
		padding-top: 4px;
	}
	footer {
		border-top: 1px solid var(--border);
	}
	footer a {
		display: block;
		padding: var(--s3);
		color: var(--brand);
		font-size: var(--fs-sm);
		font-weight: 650;
		text-align: center;
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	footer a:hover {
		background: var(--surface-2);
	}
</style>
