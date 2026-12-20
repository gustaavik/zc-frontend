<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import {
		Bell,
		CalendarDays,
		House,
		Menu,
		MessageSquare,
		Search,
		Settings,
		Store,
		Users,
		UsersRound
	} from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { forget } from '#lib/e2e.svelte.ts';
	import { api, errorText } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import { connect, disconnect, live } from '#lib/realtime.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let sheet = $state(false);
	let resent = $state(false);
	let resendError = $state('');

	async function resend() {
		resendError = '';
		try {
			await api('/auth/verify/resend', { method: 'POST' });
			resent = true;
		} catch (err) {
			resendError = errorText(err);
		}
	}

	$effect(() => {
		live.notifications = data.me.unread_notifications;
		live.messages = data.me.unread_messages;
	});

	onMount(() => {
		if (data.me.locale !== getLocale()) setLocale(data.me.locale); // follow the account's language across devices
		connect(data.me.id);
		return disconnect;
	});

	async function logout() {
		await api('/auth/logout', { method: 'POST' });
		forget();
		disconnect();
		location.href = '/login';
	}

	const nav = $derived([
		{ href: '/', label: m.nav_feed(), icon: House },
		{ href: '/friends', label: m.nav_friends(), icon: Users },
		{ href: '/c', label: m.nav_communities(), icon: UsersRound },
		{ href: '/events', label: m.nav_events(), icon: CalendarDays },
		{ href: '/marketplace', label: m.nav_marketplace(), icon: Store },
		{ href: '/messages', label: m.nav_messages(), icon: MessageSquare, count: live.messages },
		{ href: '/notifications', label: m.nav_notifications(), icon: Bell, count: live.notifications }
	]);
	const active = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
	const tabs = $derived([nav[0], nav[2], nav[4], nav[5]]);

	let q = $state('');
</script>

<div class="shell">
	<aside class="side">
		<a class="mark" href="/" aria-label="Zencial"><Logo /></a>
		<nav>
			{#each nav as item (item.href)}
				<a href={item.href} aria-current={active(item.href) ? 'page' : undefined}>
					<item.icon size={20} strokeWidth={1.75} />
					<span>{item.label}</span>
					{#if item.count}
						<span class="badge">{item.count}</span>
					{/if}
				</a>
			{/each}
		</nav>
		<div class="me">
			<a class="who" href="/u/{data.me.handle}">
				<Avatar user={data.me} size={32} />
				<span>{data.me.display_name}</span>
			</a>
			<a class="btn ghost icon" href="/settings" aria-label={m.nav_settings()}><Settings size={18} /></a>
		</div>
	</aside>

	<header class="top">
		<a class="mark" href="/" aria-label="Zencial"><Logo /></a>
		<div class="row">
			<a class="btn ghost icon" href="/search" aria-label={m.nav_search()}><Search size={20} /></a>
			<a class="btn ghost icon bell" href="/notifications" aria-label={m.nav_notifications()}>
				<Bell size={20} />
				{#if live.notifications}
					<span class="badge">{live.notifications}</span>
				{/if}
			</a>
		</div>
	</header>

	<main>
		{#if !data.me.email_verified}
			<p class="verify-banner small" role="status">
				{m.verify_email_banner({ email: data.me.email })}
				{#if resent}
					<span>{m.verify_email_sent()}</span>
				{:else}
					<button class="btn sm" onclick={resend}>{m.verify_email_resend()}</button>
				{/if}
				{#if resendError}
					<span class="error">{resendError}</span>
				{/if}
			</p>
		{/if}
		{@render children()}
	</main>

	<aside class="rail">
		<form
			class="search"
			role="search"
			onsubmit={(e) => {
				e.preventDefault();
				goto(`/search?q=${encodeURIComponent(q)}`);
			}}
		>
			<Search size={16} />
			<input bind:value={q} placeholder={m.search_placeholder()} aria-label={m.nav_search()}>
		</form>
		<Rail />
		<p class="foot small muted">
			<a href="/privacy">{m.footer_privacy()}</a> · <a href="/terms">{m.footer_terms()}</a> · {m.hosted_eu()}
		</p>
	</aside>

	<nav class="tabbar">
		{#each tabs as item (item.href)}
			<a href={item.href} aria-current={active(item.href) ? 'page' : undefined}>
				<item.icon size={22} strokeWidth={1.75} />
				<span>{item.label}</span>
				{#if item.count}
					<span class="badge dot">{item.count}</span>
				{/if}
			</a>
		{/each}
		<button onclick={() => (sheet = !sheet)} aria-expanded={sheet}>
			<Menu size={22} strokeWidth={1.75} />
			<span>{m.nav_more()}</span>
		</button>
	</nav>

	{#if sheet}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="scrim" onclick={() => (sheet = false)}></div>
		<div class="sheet" role="menu">
			<a href="/u/{data.me.handle}" onclick={() => (sheet = false)} class="who"
				><Avatar user={data.me} size={32} /> {data.me.display_name}</a
			>
			<a href="/friends" onclick={() => (sheet = false)}><Users size={20} /> {m.nav_friends()}</a>
			<a href="/events" onclick={() => (sheet = false)}><CalendarDays size={20} /> {m.nav_events()}</a>
			<a href="/settings" onclick={() => (sheet = false)}><Settings size={20} /> {m.nav_settings()}</a>
			<button onclick={logout}>{m.logout()}</button>
		</div>
	{/if}
</div>

<style>
	.verify-banner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s2);
		margin-bottom: var(--s4);
		padding: var(--s3) var(--s4);
		border: 1px solid var(--line);
		border-radius: 12px;
		background: var(--sunk);
	}
	.shell {
		--side: 240px;
		--rail: 300px;
		min-height: 100dvh;
	}
	.mark {
		font: 600 26px / 1 var(--serif);
		font-variation-settings: "opsz" 144;
		letter-spacing: -0.03em;
		color: var(--accent);
		text-decoration: none;
	}
	main {
		width: 100%;
		max-width: 640px;
		margin: 0 auto;
		padding: var(--s4) var(--s3) 96px;
	}

	/* Mobile: top bar + bottom tabs */
	.side,
	.rail {
		display: none;
	}
	.top {
		position: sticky;
		top: 0;
		z-index: 20;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--s2) var(--s3) var(--s2) var(--s4);
		background: color-mix(in srgb, var(--paper) 92%, transparent);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid var(--line);
	}
	.bell {
		position: relative;
	}
	.bell .badge {
		position: absolute;
		top: 2px;
		right: 0;
	}
	.tabbar {
		position: fixed;
		inset: auto 0 0;
		z-index: 20;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--surface);
		border-top: 1px solid var(--line);
	}
	.tabbar a,
	.tabbar button {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: var(--s2) 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: 500 11px var(--sans);
		text-decoration: none;
		cursor: pointer;
	}
	.tabbar [aria-current="page"] {
		color: var(--ink);
	}
	.tabbar .dot {
		position: absolute;
		top: 4px;
		left: calc(50% + 6px);
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 30;
		background: rgb(20 18 15 / 0.4);
	}
	.sheet {
		position: fixed;
		inset: auto 0 0;
		z-index: 31;
		display: flex;
		flex-direction: column;
		padding: var(--s3) var(--s3) calc(var(--s4) + env(safe-area-inset-bottom));
		background: var(--surface);
		border-radius: 16px 16px 0 0;
	}
	.sheet a,
	.sheet button {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--ink);
		font: 500 16px var(--sans);
		text-decoration: none;
		text-align: left;
	}
	.sheet button {
		color: var(--danger);
	}

	/* Tablet and up: sidebar */
	@media (min-width: 900px) {
		.top,
		.tabbar,
		.sheet,
		.scrim {
			display: none;
		}
		.shell {
			display: grid;
			grid-template-columns: var(--side) minmax(0, 640px);
			justify-content: center;
			gap: var(--s5);
		}
		main {
			padding: var(--s5) 0 var(--s7);
		}
		.side {
			position: sticky;
			top: 0;
			display: flex;
			flex-direction: column;
			gap: var(--s5);
			height: 100dvh;
			padding: var(--s5) var(--s3) var(--s4);
		}
		.side .mark {
			padding-left: var(--s3);
		}
		.side nav {
			display: flex;
			flex-direction: column;
			gap: 2px;
		}
		.side nav a {
			display: flex;
			align-items: center;
			gap: var(--s3);
			height: 36px;
			padding: 0 var(--s3);
			border-radius: var(--r-sm);
			color: var(--ink-2);
			font-weight: 500;
			text-decoration: none;
		}
		.side nav a:hover {
			background: var(--sunk);
		}
		.side nav a[aria-current="page"] {
			background: var(--surface);
			color: var(--ink);
			box-shadow: inset 0 0 0 1px var(--line);
		}
		.side nav .badge {
			margin-left: auto;
		}
		.me {
			display: flex;
			align-items: center;
			gap: var(--s1);
			margin-top: auto;
		}
		.who {
			display: flex;
			flex: 1;
			align-items: center;
			gap: var(--s2);
			min-width: 0;
			padding: var(--s2);
			border-radius: var(--r-sm);
			font-weight: 500;
			text-decoration: none;
		}
		.who span {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.who:hover {
			background: var(--sunk);
		}
	}

	/* Desktop: plus right rail */
	@media (min-width: 1180px) {
		.shell {
			grid-template-columns: var(--side) minmax(0, 640px) var(--rail);
		}
		.rail {
			position: sticky;
			top: 0;
			display: flex;
			flex-direction: column;
			gap: var(--s5);
			height: 100dvh;
			padding: var(--s5) 0;
			overflow-y: auto;
		}
		.search {
			display: flex;
			align-items: center;
			gap: var(--s2);
			padding: 0 var(--s3);
			border: 1px solid var(--line);
			border-radius: var(--r-sm);
			background: var(--surface);
			color: var(--muted);
		}
		.search input {
			border: 0;
			height: 34px; /* 36px with the border, like every other control */
			padding: 0;
			background: none;
			font-size: 15px;
		}
		.foot a {
			color: inherit;
		}
	}
</style>
