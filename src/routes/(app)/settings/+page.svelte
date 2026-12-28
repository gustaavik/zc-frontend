<script lang="ts">
	import {
		Bell,
		Check,
		CreditCard,
		Download,
		Globe,
		Heart,
		KeyRound,
		Lock,
		LogOut,
		MapPin,
		Shield,
		Trash2,
		User,
		Users
	} from '@lucide/svelte';
	import { onMount, untrack } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { logout } from '#lib/e2e.svelte.ts';
	import { api, ApiError, errorText } from '#lib/api.ts';
	import AddressForm from '#lib/components/AddressForm.svelte';
	import CountrySelect from '#lib/components/CountrySelect.svelte';
	import ImageField from '#lib/components/ImageField.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import { canOrderIn } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { setLocale } from '#lib/paraglide/runtime.js';
	import { disablePush, enablePush, pushEnabled, pushSupported } from '#lib/push.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Address, Membership, UserRef } from '#lib/types.ts';
	import { Button, Card, Dialog, Field, Notice, Switch, Tabs, UserRow } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const me = $derived(data.me);
	let f = $state(
		untrack(() => ({
			display_name: data.me.display_name,
			bio: data.me.bio,
			location: data.me.location,
			avatar_id: data.me.avatar_id,
			cover_id: data.me.cover_id
		}))
	);
	let saving = $state(false);
	let error = $state('');
	let resetSent = $state(false);
	let resetting = $state(false);
	let confirmHandle = $state('');
	let deleteOpen = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');

	let providers = $state<string[]>([]);
	let push = $state<'unsupported' | 'on' | 'off' | 'denied'>('off');
	let payout = $state<{ connected: boolean; payouts_enabled: boolean } | null>(null);
	let onboarding = $state(false);
	let member = $state<Membership | null>(null);
	let blocked = $state<UserRef[]>([]);
	const noAddress: Address = { name: '', line1: '', line2: '', postal_code: '', city: '', country: '', phone: '' };
	let address = $state<Address>({ ...noAddress });
	let hasAddress = $state(false);
	let addressBusy = $state('');
	const oauthError = page.url.searchParams.get('error');

	onMount(async () => {
		providers = await api<string[]>('/auth/providers').catch(() => []);
		push = !pushSupported()
			? 'unsupported'
			: Notification.permission === 'denied'
				? 'denied'
				: (await pushEnabled())
					? 'on'
					: 'off';
		blocked = await api<UserRef[]>('/blocks').catch(() => []);
		const a = await api<Address | null>('/me/address').catch(() => null);
		if (a) address = a;
		hasAddress = !!a;
		member = await api<Membership>('/me/membership').catch(() => null); // off on this server
		payout = await api<{ connected: boolean; payouts_enabled: boolean }>('/payments/status').catch(() => null);
	});

	async function unblock(id: string) {
		try {
			await api(`/blocks/${id}`, { method: 'DELETE' });
			blocked = blocked.filter((u) => u.id !== id);
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		}
	}

	async function togglePush(on: boolean) {
		if (!on) {
			await disablePush();
			push = 'off';
		} else {
			push = (await enablePush()) ? 'on' : 'denied';
		}
	}

	async function onboard() {
		onboarding = true;
		try {
			location.href = (await api<{ url: string }>('/payments/onboard', { method: 'POST' })).url;
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			onboarding = false;
		}
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		saving = true;
		try {
			await api('/me', { method: 'PATCH', body: { ...f, avatar_id: f.avatar_id ?? '', cover_id: f.cover_id ?? '' } });
			await invalidateAll();
			toast(m.saved());
		} catch (err) {
			error = errorText(err);
		} finally {
			saving = false;
		}
	}

	async function saveAddress(e: SubmitEvent) {
		e.preventDefault();
		addressBusy = 'save';
		try {
			address = await api<Address>('/me/address', { method: 'PUT', body: address });
			hasAddress = true;
			toast(m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			addressBusy = '';
		}
	}
	async function deleteAddress() {
		addressBusy = 'delete';
		try {
			await api('/me/address', { method: 'DELETE' });
			address = { ...noAddress };
			hasAddress = false;
			toast(m.deleted());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			addressBusy = '';
		}
	}

	async function language(locale: 'da' | 'en') {
		await api('/me', { method: 'PATCH', body: { locale } });
		setLocale(locale);
	}

	// Privacy choices save as soon as they change.
	async function setPrivacy(
		key: 'posts_visibility' | 'friends_visibility' | 'location_visibility' | 'requests_from',
		value: string
	) {
		try {
			await api('/me', { method: 'PATCH', body: { [key]: value } });
			await invalidateAll();
			toast(m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		}
	}

	async function resetPassword() {
		resetting = true;
		try {
			await api('/auth/reset/request', { method: 'POST', body: { email: me.email } });
			resetSent = true;
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			resetting = false;
		}
	}

	async function deleteAccount() {
		deleting = true;
		deleteError = '';
		try {
			await api('/me', { method: 'DELETE', body: { handle: confirmHandle } });
			location.href = '/login';
		} catch (err) {
			deleteError = errorText(err);
			deleting = false;
		}
	}

	const sections = $derived([
		{ id: 'profile', label: m.profile_section(), icon: User },
		...(providers.includes('mitid') ? [{ id: 'mitid', label: 'MitID', icon: Shield }] : []),
		{ id: 'privacy', label: m.privacy_settings(), icon: Lock },
		{ id: 'push', label: m.push_title(), icon: Bell },
		{ id: 'address', label: m.address_section(), icon: MapPin },
		...(payout ? [{ id: 'payments', label: m.payments_section(), icon: CreditCard }] : []),
		...(member ? [{ id: 'membership', label: m.member_title(), icon: Heart }] : []),
		{ id: 'language', label: m.language(), icon: Globe },
		{ id: 'account', label: m.account_section(), icon: KeyRound },
		{ id: 'data', label: m.privacy_section(), icon: Download }
	]);

	// The sub-nav follows the section in view
	let current = $state('profile');
	function spy(node: HTMLElement) {
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) current = e.target.id;
			},
			{ rootMargin: '-30% 0px -60% 0px' }
		);
		const watch = () => node.querySelectorAll('section[id]').forEach((s) => io.observe(s));
		watch();
		const mo = new MutationObserver(watch);
		mo.observe(node, { childList: true });
		return () => {
			io.disconnect();
			mo.disconnect();
		};
	}
</script>

<svelte:head><title>{m.settings_title()} · Zencial</title></svelte:head>

<div class="settings wide-page">
	<aside class="subnav">
		<h1>{m.settings_title()}</h1>
		<nav aria-label={m.settings_title()}>
			{#each sections as s (s.id)}
				<a href="#{s.id}" aria-current={current === s.id ? 'true' : undefined}><s.icon size={18} /> {s.label}</a>
			{/each}
		</nav>
	</aside>

	<div class="sections" {@attach spy}>
		{#if page.url.searchParams.get('welcome')}
			<Notice>
				{m.edit_profile()}
				{#snippet action()}
					<Button size="sm" variant="primary" href="/friends"><Users size={14} /> {m.find_people()}</Button>
				{/snippet}
			</Notice>
		{/if}
		{#if oauthError}
			<Notice tone="error">{errorText(new ApiError(400, oauthError))}</Notice>
		{/if}

		<section id="profile">
			<Card title={m.profile_section()}>
				<form class="form" onsubmit={save}>
					<ImageField bind:value={f.cover_id} label={m.cover()} wide />
					<ImageField bind:value={f.avatar_id} label={m.avatar()} />
					<Field label={m.display_name()}>
						{#snippet children(a)}
							<input {...a} bind:value={f.display_name} required maxlength="80">
						{/snippet}
					</Field>
					<Field label={m.bio()}>
						{#snippet children(a)}
							<textarea {...a} bind:value={f.bio} maxlength="500"></textarea>
						{/snippet}
					</Field>
					<Field label={m.location()}>
						{#snippet children(a)}
							<input {...a} bind:value={f.location} maxlength="80">
						{/snippet}
					</Field>
					{#if error}
						<Notice tone="error">{error}</Notice>
					{/if}
					<div class="acts">
						<Button variant="ghost" href="/u/{me.handle}">{m.nav_profile()}</Button>
						<Button variant="primary" loading={saving}>{m.save()}</Button>
					</div>
				</form>
			</Card>
		</section>

		{#if providers.includes('mitid')}
			<section id="mitid">
				<Card title="MitID">
					{#if me.verified}
						<p class="ok"><Verified size={18} /> {m.verified_done()}</p>
					{:else}
						<p class="muted">{m.verify_hint()}</p>
						<div class="acts start">
							<Button variant="primary" href="/api/auth/oauth/mitid?next=/settings" data-sveltekit-reload
								>{m.verify_mitid()}</Button
							>
						</div>
					{/if}
				</Card>
			</section>
		{/if}

		<section id="privacy">
			<Card title={m.privacy_settings()}>
				<div class="form">
					{#each [
						['posts_visibility', m.privacy_posts()],
						['friends_visibility', m.privacy_friends()],
						['location_visibility', m.privacy_location()]
					] as const as [key, label] (key)}
						<Field {label}>
							{#snippet children(a)}
								<select {...a} value={me[key]} onchange={(e) => setPrivacy(key, e.currentTarget.value)}>
									<option value="everyone">{m.audience_everyone()}</option>
									<option value="friends">{m.audience_friends()}</option>
									<option value="only_me">{m.audience_only_me()}</option>
								</select>
							{/snippet}
						</Field>
					{/each}
					<Field label={m.privacy_requests()}>
						{#snippet children(a)}
							<select
								{...a}
								value={me.requests_from}
								onchange={(e) => setPrivacy('requests_from', e.currentTarget.value)}
							>
								<option value="everyone">{m.audience_everyone()}</option>
								<option value="friends_of_friends">{m.audience_friends_of_friends()}</option>
								<option value="nobody">{m.audience_nobody()}</option>
							</select>
						{/snippet}
					</Field>
				</div>
				<h3 class="blocked">{m.blocked_people()}</h3>
				{#each blocked as u (u.id)}
					<UserRow user={u} sub="@{u.handle}">
						{#snippet trailing()}
							<Button size="sm" onclick={() => unblock(u.id)}>{m.unblock()}</Button>
						{/snippet}
					</UserRow>
				{:else}
					<p class="muted">{m.blocked_none()}</p>
				{/each}
			</Card>
		</section>

		<section id="push">
			<Card title={m.push_title()}>
				{#if push === 'unsupported'}
					<p class="muted">{m.push_unsupported()}</p>
				{:else if push === 'denied'}
					<p class="muted">{m.push_denied()}</p>
				{:else}
					<Switch label={m.push_title()} hint={m.push_hint()} checked={push === 'on'} onchange={togglePush} />
				{/if}
			</Card>
		</section>

		<section id="address">
			<Card title={m.address_section()}>
				<form class="form" onsubmit={saveAddress}>
					<p class="muted">{m.address_hint()}</p>
					<CountrySelect label={m.country()} bind:value={address.country} />
					{#if canOrderIn(address.country)}
						<AddressForm bind:value={address} />
					{:else if address.country}
						<Notice>{m.err_country_unsupported()}</Notice>
					{/if}
					<div class="acts">
						{#if hasAddress}
							<Button variant="ghost" type="button" loading={addressBusy === 'delete'} onclick={deleteAddress}
								>{m.delete()}</Button
							>
						{/if}
						<Button variant="primary" loading={addressBusy === 'save'} disabled={!canOrderIn(address.country)}
							>{m.save()}</Button
						>
					</div>
				</form>
			</Card>
		</section>

		{#if payout}
			<section id="payments">
				<Card title={m.payments_section()}>
					{#if payout.payouts_enabled}
						<p class="ok"><Check size={18} /> {m.payments_ready()}</p>
					{:else}
						<p class="muted">{m.payments_hint()}</p>
						<div class="acts start">
							<Button variant="primary" loading={onboarding} onclick={onboard}>
								{payout.connected ? m.payments_continue() : m.payments_connect()}
							</Button>
						</div>
					{/if}
					<div class="acts start">
						<Button variant="ghost" size="sm" href="/marketplace/orders">{m.orders_title()}</Button>
					</div>
				</Card>
			</section>
		{/if}

		{#if member}
			<section id="membership">
				<Card title={m.member_title()}>
					<p class="muted">{member.status ? m.member_active() : m.member_settings_hint()}</p>
					<div class="acts start">
						<Button href="/membership"><Heart size={16} /> {m.member_see()}</Button>
					</div>
				</Card>
			</section>
		{/if}

		<section id="language">
			<Card title={m.language()}>
				<Tabs
					variant="pill"
					onselect={(k) => language(k as 'da' | 'en')}
					items={[
						{ key: 'da', label: 'Dansk', current: me.locale === 'da' },
						{ key: 'en', label: 'English', current: me.locale === 'en' }
					]}
				/>
			</Card>
		</section>

		<section id="account">
			<Card title={m.account_section()}>
				<dl class="facts">
					<dt>{m.email()}</dt>
					<dd>{me.email}</dd>
					<dt>{m.handle()}</dt>
					<dd>@{me.handle}</dd>
				</dl>
				<div class="row-item">
					<div>
						<strong>{m.change_password()}</strong>
						<p class="muted">{resetSent ? m.forgot_sent() : m.change_password_hint({ email: me.email })}</p>
					</div>
					<Button loading={resetting} disabled={resetSent} onclick={resetPassword}>
						{#if resetSent}
							<Check size={16} />
						{/if}{m.change_password()}
					</Button>
				</div>
				{#if providers.some((p) => p !== 'mitid')}
					<div class="row-item">
						<div><strong>{m.linked_accounts()}</strong></div>
						<div class="acts">
							{#each providers.filter((p) => p !== 'mitid') as p (p)}
								{#if me.providers.includes(p)}
									<Button variant="soft" disabled><Check size={16} /> {p === 'google' ? 'Google' : 'Apple'}</Button>
								{:else}
									<Button href="/api/auth/oauth/{p}?next=/settings" data-sveltekit-reload
										>{p === 'google' ? m.link_google() : m.link_apple()}</Button
									>
								{/if}
							{/each}
						</div>
					</div>
				{/if}
			</Card>
		</section>

		<section id="data">
			<Card title={m.privacy_section()}>
				<div class="row-item">
					<div>
						<strong>{m.export_data()}</strong>
						<p class="muted">{m.export_hint()}</p>
					</div>
					<Button href="/api/me/export" download><Download size={16} /> {m.export_data()}</Button>
				</div>
				<div class="row-item danger-zone">
					<div>
						<strong>{m.delete_account()}</strong>
						<p class="muted">{m.delete_account_hint()}</p>
					</div>
					<Button variant="danger" onclick={() => (deleteOpen = true)}
						><Trash2 size={16} /> {m.delete_account()}</Button
					>
				</div>
			</Card>
		</section>

		<div class="bottom">
			{#if me.is_admin}
				<Button variant="ghost" href="/admin"><Shield size={16} /> {m.admin_title()}</Button>
			{/if}
			<Button variant="danger" onclick={logout}><LogOut size={16} /> {m.logout()}</Button>
		</div>
	</div>
</div>

<Dialog bind:open={deleteOpen} title={m.delete_account()}>
	<p>{m.delete_account_text()}</p>
	<p class="muted">{m.delete_account_now()} <a href="mailto:legal@zencial.net">legal@zencial.net</a></p>
	<Field label={m.delete_account_confirm()} hint="@{me.handle}" error={deleteError}>
		{#snippet children(a)}
			<input {...a} bind:value={confirmHandle} autocomplete="off" placeholder={me.handle}>
		{/snippet}
	</Field>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (deleteOpen = false)}>{m.cancel()}</Button>
		<Button variant="danger" loading={deleting} disabled={confirmHandle !== me.handle} onclick={deleteAccount}>
			<Trash2 size={16} /> {m.delete_account()}
		</Button>
	{/snippet}
</Dialog>

<style>
	.blocked {
		margin: var(--s5) 0 var(--s2);
		font-size: var(--fs-md);
	}
	.settings {
		display: grid;
		gap: var(--s5);
	}
	.subnav h1 {
		margin-bottom: var(--s4);
	}
	.subnav nav {
		display: none;
	}
	.sections {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		min-width: 0;
	}
	section {
		scroll-margin-top: calc(var(--topbar) + var(--s6));
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--s2);
	}
	.acts.start {
		justify-content: flex-start;
		margin-top: var(--s4);
	}
	.muted {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.ok {
		display: flex;
		align-items: center;
		gap: var(--s2);
		color: var(--success);
		font-weight: 600;
	}
	.facts {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--s2) var(--s5);
		margin: 0 0 var(--s2);
		font-size: var(--fs-sm);
	}
	.facts dt {
		color: var(--text-3);
	}
	.facts dd {
		margin: 0;
		font-weight: 550;
	}
	.row-item {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3) var(--s5);
		padding: var(--s4) 0;
		border-top: 1px solid var(--border);
	}
	.row-item > div:first-child {
		flex: 1 1 260px;
	}
	.danger-zone strong {
		color: var(--danger);
	}
	.bottom {
		display: flex;
		justify-content: flex-end;
		gap: var(--s2);
	}

	@media (min-width: 1000px) {
		.settings {
			grid-template-columns: 220px minmax(0, 720px);
			align-items: start;
		}
		.subnav {
			position: sticky;
			top: calc(var(--topbar) + var(--s6));
		}
		.subnav nav {
			display: flex;
			flex-direction: column;
			gap: 2px;
		}
		.subnav a {
			display: flex;
			align-items: center;
			gap: var(--s3);
			min-height: 40px;
			padding: var(--s2) var(--s3);
			line-height: 1.3;
			border-radius: var(--r-sm);
			color: var(--text-2);
			font-size: var(--fs-sm);
			font-weight: 550;
			text-decoration: none;
			transition:
				background-color var(--t-base) var(--ease-out),
				color var(--t-base) var(--ease-out);
		}
		.subnav a:hover {
			background: var(--surface-2);
		}
		.subnav a[aria-current="true"] {
			background: var(--brand-soft);
			color: var(--brand);
			font-weight: 650;
		}
	}
</style>
