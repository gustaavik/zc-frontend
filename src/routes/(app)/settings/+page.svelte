<script lang="ts">
	import { untrack } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { forget } from '#lib/e2e.svelte.ts';
	import { api, errorText } from '#lib/api.ts';
	import ImageField from '#lib/components/ImageField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { setLocale } from '#lib/paraglide/runtime.js';
	import { Check } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import Verified from '#lib/components/Verified.svelte';
	import { disablePush, enablePush, pushEnabled, pushSupported } from '#lib/push.ts';
	import { ApiError } from '#lib/api.ts';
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
	let saved = $state(false);
	let error = $state('');
	let resetSent = $state(false);
	let confirmHandle = $state('');

	let providers = $state<string[]>([]);
	let push = $state<'unsupported' | 'on' | 'off' | 'denied'>('off');
	let payout = $state<{ connected: boolean; payouts_enabled: boolean } | null>(null);
	const oauthError = page.url.searchParams.get('error');

	onMount(async () => {
		providers = await api<string[]>('/auth/providers');
		push = !pushSupported()
			? 'unsupported'
			: Notification.permission === 'denied'
				? 'denied'
				: (await pushEnabled())
					? 'on'
					: 'off';
		payout = await api<{ connected: boolean; payouts_enabled: boolean }>('/payments/status').catch(() => null);
	});

	async function togglePush() {
		if (push === 'on') {
			await disablePush();
			push = 'off';
		} else {
			push = (await enablePush()) ? 'on' : 'denied';
		}
	}

	async function onboard() {
		location.href = (await api<{ url: string }>('/payments/onboard', { method: 'POST' })).url;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		saved = false;
		try {
			await api('/me', { method: 'PATCH', body: { ...f, avatar_id: f.avatar_id ?? '', cover_id: f.cover_id ?? '' } });
			await invalidateAll();
			saved = true;
		} catch (err) {
			error = errorText(err);
		}
	}

	async function language(locale: 'da' | 'en') {
		await api('/me', { method: 'PATCH', body: { locale } });
		setLocale(locale);
	}

	async function resetPassword() {
		await api('/auth/reset/request', { method: 'POST', body: { email: me.email } });
		resetSent = true;
	}

	async function deleteAccount() {
		try {
			await api('/me', { method: 'DELETE', body: { handle: confirmHandle } });
			location.href = '/login';
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<svelte:head><title>{m.settings_title()} · Zencial</title></svelte:head>

<div class="page-head"><h1>{m.settings_title()}</h1></div>

<div class="stack">
	<form class="card pad stack" onsubmit={save}>
		<h2>{m.profile_section()}</h2>
		<ImageField bind:value={f.cover_id} label={m.cover()} wide />
		<ImageField bind:value={f.avatar_id} label={m.avatar()} />
		<label>{m.display_name()}<input bind:value={f.display_name} required maxlength="80"></label>
		<label>{m.bio()}<textarea bind:value={f.bio} maxlength="500"></textarea></label>
		<label>{m.location()}<input bind:value={f.location} maxlength="80"></label>
		{#if error}
			<p class="error">{error}</p>
		{/if}
		<div class="row">
			<button class="btn primary">{m.save()}</button>
			{#if saved}
				<span class="small muted">{m.saved()}</span>
			{/if}
			{#if page.url.searchParams.get('welcome')}
				<a class="btn ghost" href="/friends">{m.find_people()} →</a>
			{/if}
		</div>
	</form>

	{#if oauthError}
		<p class="card pad error">{errorText(new ApiError(400, oauthError))}</p>
	{/if}

	{#if providers.includes('mitid')}
		<section class="card pad stack">
			<h2>MitID</h2>
			{#if me.verified}
				<p class="row"><Verified size={18} /> {m.verified_done()}</p>
			{:else}
				<p class="muted">{m.verify_hint()}</p>
				<div>
					<a class="btn primary" href="/api/auth/oauth/mitid?next=/settings" data-sveltekit-reload
						>{m.verify_mitid()}</a
					>
				</div>
			{/if}
		</section>
	{/if}

	<section class="card pad stack">
		<h2>{m.push_title()}</h2>
		{#if push === 'unsupported'}
			<p class="muted">{m.push_unsupported()}</p>
		{:else if push === 'denied'}
			<p class="muted">{m.push_denied()}</p>
		{:else}
			<div>
				<button class={['btn', push === 'off' && 'primary']} onclick={togglePush}>
					{push === 'on' ? m.push_off() : m.push_on()}
				</button>
			</div>
			<p class="hint">{m.push_hint()}</p>
		{/if}
	</section>

	{#if payout}
		<section class="card pad stack">
			<h2>{m.payments_section()}</h2>
			{#if payout.payouts_enabled}
				<p>{m.payments_ready()}</p>
			{:else}
				<p class="muted">{m.payments_hint()}</p>
				<div>
					<button class="btn primary" onclick={onboard}>
						{payout.connected ? m.payments_continue() : m.payments_connect()}
					</button>
				</div>
			{/if}
			<a class="small" href="/marketplace/orders">{m.orders_title()} →</a>
		</section>
	{/if}

	<section class="card pad stack">
		<h2>{m.language()}</h2>
		<div class="row">
			<button class={['btn', me.locale === 'da' && 'primary']} onclick={() => language('da')}>Dansk</button>
			<button class={['btn', me.locale === 'en' && 'primary']} onclick={() => language('en')}>English</button>
		</div>
	</section>

	<section class="card pad stack">
		<h2>{m.account_section()}</h2>
		<p class="muted">{m.email()}: {me.email}</p>
		<div>
			<button class="btn" onclick={resetPassword} disabled={resetSent}>{m.change_password()}</button>
			<p class="hint">{resetSent ? m.forgot_sent() : m.change_password_hint({ email: me.email })}</p>
		</div>
		{#if providers.some((p) => p !== 'mitid')}
			<h3>{m.linked_accounts()}</h3>
			<div class="row">
				{#each providers.filter((p) => p !== 'mitid') as p (p)}
					{#if me.providers.includes(p)}
						<span class="btn" aria-disabled="true"><Check size={16} /> {p === 'google' ? 'Google' : 'Apple'}</span>
					{:else}
						<a class="btn" href="/api/auth/oauth/{p}?next=/settings" data-sveltekit-reload
							>{p === 'google' ? m.link_google() : m.link_apple()}</a
						>
					{/if}
				{/each}
			</div>
		{/if}
	</section>

	<section class="card pad stack">
		<h2>{m.privacy_section()}</h2>
		<div>
			<a class="btn" href="/api/me/export" download>{m.export_data()}</a>
			<p class="hint">{m.export_hint()}</p>
		</div>
		<details>
			<summary class="danger-text">{m.delete_account()}</summary>
			<div class="stack del">
				<p class="small">{m.delete_account_hint()}</p>
				<label>{m.delete_account_confirm()}<input bind:value={confirmHandle} autocomplete="off"></label>
				<div>
					<button class="btn danger" disabled={confirmHandle !== me.handle} onclick={deleteAccount}>
						{m.delete_account()}
					</button>
				</div>
			</div>
		</details>
	</section>

	{#if me.is_admin}
		<a class="btn ghost logout" href="/admin">{m.admin_title()}</a>
	{/if}
	<button
		class="btn ghost logout"
		onclick={async () => {
			await api('/auth/logout', { method: 'POST' });
			forget();
			location.href = '/login';
		}}
	>
		{m.logout()}
	</button>
</div>

<style>
	.hint {
		margin-top: var(--s2);
	}
	summary {
		cursor: pointer;
		font-weight: 500;
	}
	.danger-text {
		color: var(--danger);
	}
	.del {
		margin-top: var(--s3);
	}
	.logout {
		align-self: start;
	}
</style>
