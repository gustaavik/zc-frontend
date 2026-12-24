<script lang="ts">
	import { api, errorText, mediaUrl } from '#lib/api.ts';
	import Logo from '#lib/components/Logo.svelte';
	import Rail from '#lib/components/Rail.svelte';
	import NotificationBell from '#lib/components/NotificationBell.svelte';
	import Supporter from '#lib/components/Supporter.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import { logout } from '#lib/e2e.svelte.ts';
	import { reduced } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import { connect, disconnect, live, onReconnect, syncCounts } from '#lib/realtime.svelte.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Community } from '#lib/types.ts';
	import { Avatar, Badge, Button, Menu, NavItem, Notice, SearchField, Sheet, Skeleton } from '#lib/ui/index.ts';
	import { goto, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import {
		Bell,
		CalendarDays,
		ChevronDown,
		House,
		LogOut,
		Menu as MenuIcon,
		MessageSquare,
		Search,
		Settings,
		Shield,
		Store,
		User,
		Users,
		UsersRound
	} from '@lucide/svelte';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let sheet = $state(false);
	let resent = $state(false);
	let resending = $state(false);
	let communities = $state<Community[]>([]);
	let friendCount = $state<number | null>(null);
	const loadFriendCount = () =>
		api<{ friend_count: number }>(`/users/${data.me.handle}`).then(
			(p) => (friendCount = p.friend_count),
			() => {}
		);
	// Accepting or removing friends happens on /friends; refresh the count on the way out
	let lastPath = '';
	$effect(() => {
		const path = page.url.pathname;
		if (lastPath.startsWith('/friends') && !path.startsWith('/friends')) loadFriendCount();
		lastPath = path;
	});

	async function resend() {
		resending = true;
		try {
			await api('/auth/verify/resend', { method: 'POST' });
			resent = true;
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			resending = false;
		}
	}

	$effect(() => {
		live.notifications = data.me.unread_notifications;
		live.messages = data.me.unread_messages;
	});

	// Saved on the account first, or the page switches back to the account's language when it reloads.
	async function switchLanguage() {
		const locale = getLocale() === 'da' ? 'en' : 'da';
		try {
			await api('/me', { method: 'PATCH', body: { locale } });
			setLocale(locale);
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		}
	}

	onMount(() => {
		if (data.me.locale !== getLocale()) setLocale(data.me.locale); // follow the account's language across devices
		connect(data.me.id);
		const offReconnect = onReconnect(syncCounts);
		loadFriendCount();
		// 50 is the API's page cap: enough to count them, the list shows the first 5
		api<Community[]>('/communities?mine=1&limit=50').then(
			(c) => (communities = c),
			() => {}
		);
		return () => {
			offReconnect();
			disconnect();
		};
	});

	// Page changes cross-fade the centre column; the shell stays put. Same-path changes (tabs, filters) swap in place.
	// Clicking someone's avatar morphs it into the big one on their profile; the sidebar card's strip also grows into the cover.
	let clickedLink: HTMLElement | null = null;
	function track(e: MouseEvent) {
		clickedLink = (e.target as Element).closest<HTMLElement>('a[href^="/u/"]');
	}
	onNavigate((nav) => {
		sheet = false;
		const link = clickedLink;
		clickedLink = null;
		if (!document.startViewTransition || reduced()) return;
		if (nav.from?.url.pathname === nav.to?.url.pathname) return;
		const toProfile = !!link && nav.to?.route.id === '/(app)/u/[handle]';
		const av = toProfile ? link.querySelector<HTMLElement>('.ui-av') : null;
		const cover = toProfile ? link.querySelector<HTMLElement>('[data-vt-cover]') : null;
		// Old snapshot: only the clicked pieces carry the names
		if (av) av.style.viewTransitionName = 'profile-av';
		if (cover) cover.style.viewTransitionName = 'profile-cover';
		const root = document.documentElement;
		return new Promise((resolve) => {
			const t = document.startViewTransition(async () => {
				// New snapshot: the profile page takes the names (its CSS keys off data-morph), the clicked pieces give them up
				if (av) root.dataset.morph = cover ? 'av cover' : 'av';
				resolve();
				await nav.complete;
				if (av) av.style.viewTransitionName = '';
				if (cover) cover.style.viewTransitionName = '';
			});
			t.finished.finally(() => delete root.dataset.morph);
		});
	});

	const nav = $derived([
		{ href: '/', label: m.nav_feed(), icon: House },
		{ href: '/events', label: m.nav_events(), icon: CalendarDays },
		{ href: '/marketplace', label: m.nav_marketplace(), icon: Store },
		{ href: '/messages', label: m.nav_messages(), icon: MessageSquare, count: live.messages }
	]);
	const active = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
	// Communities left the sidebar (the profile card links to it) but keeps its phone tab
	const tabs = $derived([nav[0], { href: '/c', label: m.nav_communities(), icon: UsersRound }, nav[2], nav[3]]);

	// The sidebar's current marker slides between items
	let navEl = $state<HTMLElement>();
	let barY = $state(0);
	let barOn = $state(false);
	let barAnim = $state(false);
	$effect(() => {
		void page.url.pathname;
		const el = navEl?.querySelector<HTMLElement>('[data-current]');
		barOn = !!el;
		if (el) barY = el.offsetTop;
		if (!barAnim) requestAnimationFrame(() => (barAnim = true));
	});

	// On phones the top bar slides away while scrolling down and returns on the way up
	let lastY = 0;
	let hideTop = $state(false);
	function onscroll() {
		const y = scrollY;
		hideTop = y > 120 && y > lastY;
		lastY = y;
	}
</script>

<svelte:window {onscroll} onclickcapture={track} />

<a class="skip" href="#main">{m.skip_to_content()}</a>

<div class="shell">
	<header class={['top', hideTop && 'hidden']}>
		<a class="brand" href="/" aria-label="Zencial"><Logo /></a>
		<div class="top-search">
			<SearchField
				hotkey
				placeholder={m.search_placeholder()}
				label={m.nav_search()}
				onsubmit={(q) => q.trim() && goto(`/search?q=${encodeURIComponent(q)}`)}
			/>
		</div>
		<div class="top-actions">
			<Button variant="ghost" icon round href="/search" class="mobile-only" aria-label={m.nav_search()}>
				<Search size={20} />
			</Button>
			<a
				class="iconlink"
				href="/messages"
				aria-label={m.nav_messages()}
				aria-current={active('/messages') ? 'page' : undefined}
			>
				<MessageSquare size={20} />
				<span class="dot"><Badge count={live.messages} /></span>
			</a>
			<a
				class="iconlink phone-bell"
				href="/notifications"
				aria-label={m.nav_notifications()}
				aria-current={active('/notifications') ? 'page' : undefined}
			>
				<Bell size={20} />
				<span class="dot"><Badge count={live.notifications} /></span>
			</a>
			<div class="desktop-only"><NotificationBell /></div>
			<div class="me desktop-only">
				<Menu label={m.nav_profile()}>
					{#snippet trigger()}
						<span class="me-name">{data.me.display_name}</span>
						<Avatar user={data.me} size={32} />
						<ChevronDown size={16} />
					{/snippet}
					<a role="menuitem" href="/u/{data.me.handle}"><User size={18} /> {m.nav_profile()}</a>
					<a role="menuitem" href="/friends"><Users size={18} /> {m.nav_friends()}</a>
					<a role="menuitem" href="/settings"><Settings size={18} /> {m.nav_settings()}</a>
					<hr>
					<button role="menuitem" class="danger" onclick={logout}><LogOut size={18} /> {m.logout()}</button>
				</Menu>
			</div>
		</div>
	</header>

	<aside class="side">
		<section class="card" aria-label={m.nav_profile()}>
			<a class="card-link" href="/u/{data.me.handle}">
				<span class={['strip', !data.me.cover_id && 'spruce-field']} data-vt-cover>
					{#if data.me.cover_id}
						<img src={mediaUrl(data.me.cover_id)} alt="">
					{/if}
				</span>
				<span class="card-av"><Avatar user={data.me} size={56} ring /></span>
				<span class="card-name"
					>{data.me.display_name}{#if data.me.verified}
						<Verified size={16} />
					{/if}{#if data.me.supporter}
						<Supporter size={16} />
					{/if}</span
				>
				<span class="card-handle">@{data.me.handle}</span>
			</a>
			<p class="card-stats">
				<a href="/friends">
					{#if friendCount === null}
						<Skeleton w="18px" h="12px" />
					{:else}
						<strong>{friendCount}</strong>
					{/if}
					{m.friends_label().toLowerCase()}
				</a>
				<a href="/c">
					<strong>{communities.length >= 50 ? '50+' : communities.length}</strong>
					{m.nav_communities().toLowerCase()}
				</a>
			</p>
		</section>

		<nav class="nav" aria-label="Zencial" bind:this={navEl}>
			<span
				class={['bar', barOn && 'on', barAnim && 'anim']}
				style:transform="translateY({barY}px)"
				aria-hidden="true"
			></span>
			{#each nav as item (item.href)}
				<NavItem href={item.href} label={item.label} icon={item.icon} count={item.count} current={active(item.href)} />
			{/each}
		</nav>

		{#if communities.length}
			<section class="mine">
				<h2><a href="/c">{m.your_communities()}</a></h2>
				<ul>
					{#each communities.slice(0, 5) as c (c.id)}
						<li>
							<a href="/c/{c.slug}" aria-current={page.url.pathname === `/c/${c.slug}` ? 'page' : undefined}>
								<span class="cav" style:background-image={c.avatar_id ? `url(${mediaUrl(c.avatar_id)})` : undefined}
									>{#if !c.avatar_id}
										{c.name[0]}
									{/if}</span
								>
								<span class="cname">{c.name}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<nav class="nav sub" aria-label={m.nav_settings()}>
			<NavItem href="/settings" label={m.nav_settings()} icon={Settings} current={active('/settings')} />
			{#if data.me.is_admin}
				<NavItem href="/admin" label={m.admin_title()} icon={Shield} current={active('/admin')} />
			{/if}
		</nav>

		<footer class="foot">
			<p>
				<a href="/privacy">{m.footer_privacy()}</a> · <a href="/terms">{m.footer_terms()}</a> ·
				<button class="lang" onclick={switchLanguage}>
					{getLocale() === 'da' ? 'English' : 'Dansk'}
				</button>
			</p>
			<p>
				© Zencial · {m.hosted_eu()} · {m.open_source()}:
				<a href="https://github.com/gustaavik/zc-frontend">web</a>,
				<a href="https://github.com/gustaavik/zc-backend">API</a>
			</p>
		</footer>
	</aside>

	<div class="content">
		<main id="main" tabindex="-1">
			{#if !data.me.email_verified}
				<div class="verify">
					<Notice>
						{resent ? m.verify_email_sent() : m.verify_email_banner({ email: data.me.email })}
						{#snippet action()}
							{#if !resent}
								<Button size="sm" loading={resending} onclick={resend}>{m.verify_email_resend()}</Button>
							{/if}
						{/snippet}
					</Notice>
				</div>
			{/if}
			{@render children()}
		</main>

		<aside class="rail" aria-label={m.nav_more()}>
			<Rail />
		</aside>
	</div>

	<nav class="tabbar" aria-label="Zencial">
		{#each tabs as item (item.href)}
			<a href={item.href} aria-current={active(item.href) ? 'page' : undefined}>
				<span class="ic">
					<item.icon size={22} strokeWidth={active(item.href) ? 2.2 : 1.75} />
					<span class="tdot"><Badge count={item.count} /></span>
				</span>
				<span>{item.label}</span>
			</a>
		{/each}
		<button onclick={() => (sheet = true)} aria-expanded={sheet}>
			<span class="ic"><MenuIcon size={22} strokeWidth={1.75} /></span>
			<span>{m.nav_more()}</span>
		</button>
	</nav>

	<Sheet bind:open={sheet} label={m.nav_more()}>
		<a class="who" href="/u/{data.me.handle}">
			<Avatar user={data.me} size={48} />
			<span>
				<strong>{data.me.display_name}</strong>
				<span class="handle">@{data.me.handle}</span>
			</span>
		</a>
		<div class="sheet-list">
			<a href="/friends"><Users size={20} /> {m.nav_friends()}</a>
			<a href="/events"><CalendarDays size={20} /> {m.nav_events()}</a>
			<a href="/notifications"><Bell size={20} /> {m.nav_notifications()} <Badge count={live.notifications} /></a>
			<a href="/settings"><Settings size={20} /> {m.nav_settings()}</a>
			{#if data.me.is_admin}
				<a href="/admin"><Shield size={20} /> {m.admin_title()}</a>
			{/if}
			<hr>
			<button class="out" onclick={logout}><LogOut size={20} /> {m.logout()}</button>
		</div>
	</Sheet>
</div>

<style>
	.skip {
		position: fixed;
		top: var(--s2);
		left: var(--s2);
		z-index: var(--z-toast);
		padding: var(--s2) var(--s4);
		border-radius: var(--r-pill);
		background: var(--brand);
		color: var(--on-brand);
		font-weight: 600;
		text-decoration: none;
		transform: translateY(-200%);
		transition: transform var(--t-base) var(--ease-out);
	}
	.skip:focus {
		transform: none;
	}
	.shell {
		--side: 264px;
		--rail: 300px;
		min-height: 100dvh;
	}

	/* ── Top bar ── */
	.top {
		position: sticky;
		top: 0;
		z-index: var(--z-bar);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s4);
		height: 56px;
		padding: 0 var(--s2) 0 var(--s4);
		border-bottom: 1px solid var(--border);
		background: color-mix(in srgb, var(--surface) 88%, transparent);
		backdrop-filter: saturate(1.4) blur(12px);
		transition: transform var(--t-slow) var(--ease-out);
	}
	.top.hidden {
		transform: translateY(-100%);
	}
	.brand {
		font-size: 22px;
		text-decoration: none;
	}
	.top-search,
	.side,
	.rail,
	.desktop-only {
		display: none;
	}
	.top-actions {
		display: flex;
		align-items: center;
		gap: var(--s1);
	}
	.iconlink {
		position: relative;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		color: var(--text-2);
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out);
	}
	.iconlink:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	.iconlink[aria-current="page"] {
		color: var(--brand);
	}
	.dot {
		position: absolute;
		top: 4px;
		right: 2px;
	}
	.dot :global(.ui-badge) {
		box-shadow: 0 0 0 2px var(--surface);
	}
	.me-name {
		font-size: var(--fs-sm);
		font-weight: 600;
		color: var(--text);
	}

	/* ── Main column ── */
	main {
		width: 100%;
		max-width: 640px;
		margin: 0 auto;
		padding: var(--s4) var(--s3) calc(96px + env(safe-area-inset-bottom));
		outline: none;
		view-transition-name: main;
	}
	.verify {
		margin-bottom: var(--s4);
	}

	/* ── Bottom tab bar (phones) ── */
	.tabbar {
		position: fixed;
		inset: auto 0 0;
		z-index: var(--z-tabbar);
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		padding-bottom: env(safe-area-inset-bottom);
		border-top: 1px solid var(--border);
		background: color-mix(in srgb, var(--surface) 92%, transparent);
		backdrop-filter: saturate(1.4) blur(12px);
	}
	.tabbar a,
	.tabbar button {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		min-height: 56px;
		padding: 8px 0 6px;
		border: 0;
		background: none;
		color: var(--text-3);
		font: 550 11px var(--font);
		text-decoration: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition: color var(--t-fast) var(--ease-out);
	}
	.tabbar .ic {
		position: relative;
		display: grid;
		place-items: center;
		width: 56px;
		height: 30px;
		border-radius: var(--r-pill);
		transition:
			background-color var(--t-base) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.tabbar a:active .ic,
	.tabbar button:active .ic {
		transform: scale(0.92);
	}
	.tabbar [aria-current="page"] {
		color: var(--brand);
	}
	.tabbar [aria-current="page"] .ic {
		background: var(--brand-soft);
	}
	.tdot {
		position: absolute;
		top: -4px;
		left: 32px;
	}

	/* ── More sheet ── */
	.who {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s2) var(--s3) var(--s4);
		text-decoration: none;
	}
	.who strong {
		display: block;
		font-size: var(--fs-lg);
	}
	.handle {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.sheet-list {
		display: flex;
		flex-direction: column;
	}
	.sheet-list a,
	.sheet-list button {
		display: flex;
		align-items: center;
		gap: var(--s3);
		min-height: 52px;
		padding: 0 var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--text);
		font: 550 var(--fs-md) var(--font);
		text-align: left;
		text-decoration: none;
	}
	.sheet-list a:active,
	.sheet-list button:active {
		background: var(--surface-2);
	}
	.sheet-list hr {
		margin: var(--s2) var(--s3);
	}
	.out {
		color: var(--danger) !important;
	}

	/* ── Tablet and up: flush sidebar, wide top bar ── */
	@media (min-width: 900px) {
		.tabbar,
		.top :global(.mobile-only) {
			display: none;
		}
		.desktop-only {
			display: block;
		}
		.phone-bell {
			display: none;
		}
		.shell {
			display: grid;
			grid-template-columns: var(--side) minmax(0, 1fr);
			grid-template-rows: var(--topbar) 1fr;
		}
		.top {
			grid-column: 1 / -1;
			display: grid;
			grid-template-columns: var(--side) minmax(0, 1fr) auto;
			height: var(--topbar);
			padding: 0 var(--s5) 0 0;
			transform: none !important;
		}
		.brand {
			display: flex;
			align-items: center;
			height: 100%;
			padding-left: var(--s6);
			border-right: 1px solid var(--border);
		}
		.top-search {
			display: block;
			width: 100%;
			max-width: 420px;
			padding-left: var(--s6);
		}
		.top-actions {
			gap: var(--s2);
		}
		.me {
			margin-left: var(--s2);
			padding-left: var(--s3);
			border-left: 1px solid var(--border);
		}

		.side {
			position: sticky;
			top: var(--topbar);
			display: flex;
			flex-direction: column;
			gap: var(--s6);
			height: calc(100dvh - var(--topbar));
			padding: var(--s5) var(--s4) var(--s4);
			overflow-y: auto;
			border-right: 1px solid var(--border);
			background: var(--surface);
		}
		.card {
			flex-shrink: 0;
			overflow: hidden;
			border: 1px solid var(--border);
			border-radius: var(--r-md);
			background: var(--surface);
		}
		.card-link {
			display: flex;
			flex-direction: column;
			color: inherit;
			text-decoration: none;
		}
		.strip {
			display: block;
			height: 64px;
			overflow: hidden;
		}
		.strip img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			transition: transform var(--t-slow) var(--ease-out);
		}
		.card-link:hover .strip img {
			transform: scale(1.04);
		}
		.card-av {
			position: relative; /* stay above the cover, which gets its own layer when it zooms */
			z-index: 1;
			display: block;
			width: fit-content;
			margin: -28px 0 0 var(--s4);
		}
		.card-name {
			display: flex;
			align-items: center;
			gap: 4px;
			margin: var(--s2) var(--s4) 0;
			font-weight: 700;
			line-height: 1.25;
			transition: color var(--t-fast) var(--ease-out);
		}
		.card-link:hover .card-name {
			color: var(--brand);
		}
		.card-handle {
			margin: 0 var(--s4);
			color: var(--text-3);
			font-size: var(--fs-xs);
		}
		.card-stats {
			display: flex;
			gap: var(--s4);
			margin: var(--s3) var(--s4) var(--s4);
			padding-top: var(--s3);
			border-top: 1px solid var(--border);
			font-size: var(--fs-xs);
		}
		.card-stats a {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			color: var(--text-3);
			text-decoration: none;
		}
		.card-stats a:hover {
			color: var(--brand);
		}
		.card-stats strong {
			color: var(--text);
		}
		.nav {
			position: relative;
			display: flex;
			flex-direction: column;
			gap: 2px;
		}
		.bar {
			position: absolute;
			top: 10px;
			left: -16px;
			width: 3px;
			height: 24px;
			border-radius: 0;
			background: var(--brand);
			opacity: 0;
			transition: opacity var(--t-fast);
		}
		.bar.on {
			opacity: 1;
		}
		.bar.anim {
			transition:
				transform var(--t-slow) var(--ease-spring),
				opacity var(--t-fast);
		}
		.mine h2 {
			margin: 0 0 var(--s2) var(--s4);
			color: var(--text-3);
			font-size: var(--fs-xs);
			font-weight: 600;
			letter-spacing: 0;
		}
		.mine h2 a {
			text-decoration: none;
		}
		.mine h2 a:hover {
			color: var(--brand);
		}
		.mine a:not(h2 a) {
			display: flex;
			align-items: center;
			gap: var(--s3);
			height: 40px;
			padding: 0 var(--s3) 0 var(--s4);
			border-radius: var(--r-sm);
			color: var(--text-2);
			font-size: var(--fs-sm);
			font-weight: 500;
			text-decoration: none;
			transition: background-color var(--t-fast) var(--ease-out);
		}
		.mine a:not(h2 a):hover,
		.mine a[aria-current="page"] {
			background: var(--surface-2);
			color: var(--text);
		}
		.cav {
			display: grid;
			flex: none;
			place-items: center;
			width: 24px;
			height: 24px;
			border-radius: var(--r-xs);
			background: var(--brand-soft) center / cover;
			color: var(--brand);
			font-size: 12px;
			font-weight: 700;
		}
		.cname {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.sub {
			padding-top: var(--s4);
			border-top: 1px solid var(--border);
		}
		.foot {
			display: flex;
			flex-direction: column;
			gap: var(--s1);
			margin-top: auto;
			padding: 0 var(--s4);
			color: var(--text-3);
			font-size: 12px;
			line-height: 1.6;
		}
		.foot a,
		.lang {
			padding: 0;
			border: 0;
			background: none;
			color: inherit;
			font: inherit;
			text-decoration: none;
			cursor: pointer;
		}
		.foot a:hover,
		.lang:hover {
			color: var(--text);
			text-decoration: underline;
		}

		.content {
			display: grid;
			grid-template-columns: minmax(0, 640px);
			justify-content: center;
			gap: var(--s7);
			padding: var(--s6) var(--s6) var(--s8);
		}
		main {
			padding: 0;
		}
	}

	/* ── Desktop: right column ── */
	@media (min-width: 1180px) {
		.content {
			grid-template-columns: minmax(0, 640px) var(--rail);
		}
		.rail {
			position: sticky;
			top: calc(var(--topbar) + var(--s6));
			display: flex;
			flex-direction: column;
			gap: var(--s4);
			max-height: calc(100dvh - var(--topbar) - var(--s6) * 2);
			overflow-y: auto;
			scrollbar-width: none;
		}
	}
	/* Wide pages (messages, profile) can claim the rail's space */
	.content:has(:global(.wide-page)) {
		grid-template-columns: minmax(0, 1fr);
	}
	.content:has(:global(.wide-page)) main {
		max-width: 1040px;
	}
	.content:has(:global(.wide-page)) .rail {
		display: none;
	}
	/* Full-bleed pages (messages) take the whole main area, exactly one screen tall */
	.content main:has(:global(.fill-screen)) {
		display: flex;
		flex-direction: column;
		max-width: none;
		height: calc(100dvh - 112px - env(safe-area-inset-bottom)); /* minus top bar and tab bar */
		padding: 0;
	}
	/* Flush strip across the full width, no gap above the inbox */
	main:has(:global(.fill-screen)) .verify {
		margin: 0;
		border-bottom: 1px solid var(--border);
	}
	@media (min-width: 900px) {
		.content:has(:global(.fill-screen)) {
			display: block;
			padding: 0;
		}
		.content main:has(:global(.fill-screen)) {
			height: calc(100dvh - var(--topbar));
		}
	}
</style>
