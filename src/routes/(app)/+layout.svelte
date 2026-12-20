<script lang="ts">
	import {
		Bell,
		ChevronDown,
		CalendarDays,
		House,
		Menu as MenuIcon,
		MessageSquare,
		Search,
		Settings,
		Shield,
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
	import Logo from '#lib/components/Logo.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import { Button, Menu, NavItem, SearchField } from '#lib/ui/index.ts';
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
</script>

<div class="shell">
	<header class="top">
		<a class="mark" href="/" aria-label="Zencial"><Logo /></a>
		<div class="top-search">
			<SearchField
				placeholder={m.search_placeholder()}
				label={m.nav_search()}
				onsubmit={(q) => goto(`/search?q=${encodeURIComponent(q)}`)}
			/>
		</div>
		<div class="row top-actions">
			<Button variant="ghost" icon round href="/search" class="mobile-only" aria-label={m.nav_search()}>
				<Search size={20} />
			</Button>
			<Button icon href="/notifications" class="bell" aria-label={m.nav_notifications()}>
				<Bell size={18} />
				{#if live.notifications}
					<span class="badge">{live.notifications}</span>
				{/if}
			</Button>
			<Button icon href="/messages" class="bell desktop-only" aria-label={m.nav_messages()}>
				<MessageSquare size={18} />
				{#if live.messages}
					<span class="badge">{live.messages}</span>
				{/if}
			</Button>
			<div class="desktop-only">
				<Menu label={m.nav_profile()}>
					{#snippet trigger()}
						<Avatar user={data.me} size={32} />
						<span class="me-name">{data.me.display_name}</span>
						<ChevronDown size={16} />
					{/snippet}
					<a role="menuitem" href="/u/{data.me.handle}">{m.nav_profile()}</a>
					<a role="menuitem" href="/settings">{m.nav_settings()}</a>
					<button role="menuitem" class="danger" onclick={logout}>{m.logout()}</button>
				</Menu>
			</div>
		</div>
	</header>

	<aside class="side">
		<a class="card profile" href="/u/{data.me.handle}">
			<Avatar user={data.me} size={44} />
			<span class="txt">
				<strong>{data.me.display_name}</strong>
				<span class="small muted">@{data.me.handle}</span>
			</span>
		</a>
		<nav class="card nav">
			{#each nav as item (item.href)}
				<NavItem href={item.href} label={item.label} icon={item.icon} count={item.count} current={active(item.href)} />
			{/each}
			<hr>
			<NavItem href="/settings" label={m.nav_settings()} icon={Settings} current={active('/settings')} />
			{#if data.me.is_admin}
				<NavItem href="/admin" label={m.admin_title()} icon={Shield} current={active('/admin')} />
			{/if}
		</nav>
		<p class="foot small muted">
			<a href="/privacy">{m.footer_privacy()}</a> · <a href="/terms">{m.footer_terms()}</a><br>
			Zencial · {m.hosted_eu()}
			<br>{m.open_source()}: <a href="https://github.com/gustaavik/zc-frontend">web</a> · <a href="https://github.com/gustaavik/zc-backend">API</a>
		</p>
	</aside>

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
		<Rail />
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
			<MenuIcon size={22} strokeWidth={1.75} />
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
			<a href="/notifications" onclick={() => (sheet = false)}><Bell size={20} /> {m.nav_notifications()}</a>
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
		border-radius: var(--r);
		background: var(--accent-soft);
	}
	.shell {
		--side: 260px;
		--rail: 300px;
		min-height: 100dvh;
	}
	.mark {
		font: 700 22px / 1 var(--sans);
		letter-spacing: -0.03em;
		text-decoration: none;
	}
	main {
		width: 100%;
		max-width: 640px;
		margin: 0 auto;
		padding: var(--s4) var(--s3) 96px;
	}

	/* Top bar: on mobile logo + icons; from 900px also the search field and account menu */
	.top {
		position: sticky;
		top: 0;
		z-index: 20;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s4);
		padding: var(--s2) var(--s3) var(--s2) var(--s4);
		background: color-mix(in srgb, var(--surface) 92%, transparent);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid var(--line);
	}
	.top-search,
	.side,
	.rail,
	.top :global(.desktop-only) {
		display: none;
	}
	.top-actions {
		gap: var(--s2);
	}
	.top :global(.bell) {
		position: relative;
		border-radius: var(--r-sm);
	}
	.top :global(.bell .badge) {
		position: absolute;
		top: -4px;
		right: -6px;
	}
	.me-name {
		font-weight: 600;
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
		color: var(--accent);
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
		background: rgb(15 17 21 / 0.4);
	}
	.sheet {
		position: fixed;
		inset: auto 0 0;
		z-index: 31;
		display: flex;
		flex-direction: column;
		padding: var(--s3) var(--s3) calc(var(--s4) + env(safe-area-inset-bottom));
		background: var(--surface);
		border-radius: var(--r) var(--r) 0 0;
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

	/* Tablet and up: top bar with search, sidebar of cards */
	@media (min-width: 900px) {
		.tabbar,
		.sheet,
		.scrim,
		.top :global(.mobile-only) {
			display: none;
		}
		.top :global(.desktop-only) {
			display: inline-flex;
		}
		.top {
			/* the bar sits in the centred grid; paint its background and bottom line out to the screen edges */
			border-bottom: 0;
			border-image: linear-gradient(var(--surface) calc(100% - 1px), var(--line) 0) fill 0 / 0 / 0 100vmax;
			backdrop-filter: none;
			display: grid;
			grid-template-columns: var(--side) minmax(0, 640px) auto;
			justify-content: center;
			gap: var(--s5);
			padding: var(--s3) var(--s5);
		}
		.top-search {
			display: block;
			max-width: 360px;
		}
		.top-actions {
			justify-content: flex-end;
		}
		.shell {
			display: grid;
			grid-template-columns: var(--side) minmax(0, 640px);
			grid-template-rows: auto 1fr;
			justify-content: center;
			column-gap: var(--s5);
		}
		.top {
			grid-column: 1 / -1;
		}
		main {
			padding: var(--s5) 0 var(--s7);
		}
		.side {
			position: sticky;
			top: 65px;
			display: flex;
			flex-direction: column;
			gap: var(--s4);
			height: calc(100dvh - 65px);
			padding: var(--s5) 0 var(--s4);
			overflow-y: auto;
		}
		.profile {
			display: flex;
			align-items: center;
			gap: var(--s3);
			padding: var(--s4);
			text-decoration: none;
		}
		.profile .txt {
			display: flex;
			flex-direction: column;
			min-width: 0;
			line-height: 1.3;
		}
		.profile strong,
		.profile .small {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.nav {
			display: flex;
			flex-direction: column;
			gap: 2px;
			padding: var(--s3);
		}
		.nav hr {
			width: 100%;
			margin: var(--s2) 0;
			border: 0;
			border-top: 1px solid var(--line);
		}
		.foot {
			padding: 0 var(--s3);
			font-size: 12px;
			line-height: 1.7;
		}
		.foot a {
			color: inherit;
			text-decoration: none;
		}
		.foot a:hover {
			text-decoration: underline;
		}
	}

	/* Desktop: plus right rail */
	@media (min-width: 1180px) {
		.shell,
		.top {
			grid-template-columns: var(--side) minmax(0, 640px) var(--rail);
		}
		.rail {
			position: sticky;
			top: 65px;
			display: flex;
			flex-direction: column;
			gap: var(--s4);
			height: calc(100dvh - 65px);
			padding: var(--s5) 0;
			overflow-y: auto;
		}
	}
</style>
