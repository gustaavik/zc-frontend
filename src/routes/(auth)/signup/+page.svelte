<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import OAuthButtons from '#lib/components/OAuthButtons.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { Button, Field, Notice } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// svelte-ignore state_referenced_locally
	let f = $state({ invite: data.invite, display_name: '', handle: '', email: '', password: '', accept_terms: false });
	let touched = $state<Record<string, boolean>>({});
	let error = $state('');
	let busy = $state(false);

	const errs = $derived({
		invite: !data.inviteOnly || f.invite.trim() ? '' : m.err_invite_required(),
		display_name: f.display_name.trim() ? '' : m.err_name_invalid(),
		handle: /^[A-Za-z0-9_]{3,30}$/.test(f.handle) ? '' : m.err_handle_invalid(),
		email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? '' : m.err_email_invalid(),
		password: f.password.length >= 10 ? '' : m.err_password_length(),
		accept_terms: f.accept_terms ? '' : m.err_terms_required()
	});
	const show = (k: keyof typeof errs) => (touched[k] ? errs[k] : '');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		touched = { invite: true, display_name: true, handle: true, email: true, password: true, accept_terms: true };
		if (Object.values(errs).some(Boolean)) {
			(e.currentTarget as HTMLFormElement).querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		busy = true;
		error = '';
		try {
			await api('/auth/signup', { method: 'POST', body: { ...f, locale: getLocale() } });
			await invalidateAll();
			goto('/settings?welcome=1');
		} catch (err) {
			error = errorText(err);
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.signup()} · Zencial</title></svelte:head>

<form onsubmit={submit} novalidate>
	<h1>{m.signup()}</h1>
	{#if data.inviteOnly}
		<Notice>{m.invite_hint()}</Notice>
		<Field label={m.invite_code()} error={show('invite')}>
			{#snippet children(a)}
				<input
					{...a}
					bind:value={f.invite}
					autocomplete="off"
					autocapitalize="characters"
					spellcheck="false"
					onblur={() => (touched.invite = true)}
				>
			{/snippet}
		</Field>
	{/if}
	<OAuthButtons next={'/settings?welcome=1'} note={m.oauth_consent()} invite={f.invite} />
	<Field label={m.display_name()} error={show('display_name')}>
		{#snippet children(a)}
			<input
				{...a}
				bind:value={f.display_name}
				maxlength="80"
				autocomplete="name"
				onblur={() => (touched.display_name = true)}
			>
		{/snippet}
	</Field>
	<Field label={m.handle()} hint={m.handle_hint()} error={show('handle')}>
		{#snippet children(a)}
			<input
				{...a}
				bind:value={f.handle}
				autocomplete="username"
				autocapitalize="off"
				spellcheck="false"
				onblur={() => (touched.handle = true)}
			>
		{/snippet}
	</Field>
	<Field label={m.email()} error={show('email')}>
		{#snippet children(a)}
			<input {...a} type="email" bind:value={f.email} autocomplete="email" onblur={() => (touched.email = true)}>
		{/snippet}
	</Field>
	<Field label={m.password()} hint={m.password_hint()} error={show('password')}>
		{#snippet children(a)}
			<input
				{...a}
				type="password"
				bind:value={f.password}
				autocomplete="new-password"
				onblur={() => (touched.password = true)}
			>
		{/snippet}
	</Field>
	<div class="meter" aria-hidden="true">
		<span
			style:transform="scaleX({Math.min(f.password.length / 16, 1)})"
			class={{ ok: f.password.length >= 10 }}
		></span>
	</div>
	<div class="consent">
		<label>
			<input
				type="checkbox"
				bind:checked={f.accept_terms}
				aria-invalid={show('accept_terms') ? 'true' : undefined}
				aria-describedby="consent-err"
			>
			{m.accept_terms()}
		</label>
		<span class="docs"><a href="/terms">{m.terms_title()}</a> · <a href="/privacy">{m.privacy_title()}</a></span>
		{#if show('accept_terms')}
			<p class="err" id="consent-err" role="alert">{show('accept_terms')}</p>
		{/if}
	</div>
	{#if error}
		<Notice tone="error">{error}</Notice>
	{/if}
	<Button variant="primary" full loading={busy}>{m.signup()}</Button>
	<p class="links">
		<span>{m.have_account()} <a href="/login">{m.login()}</a></span>
	</p>
</form>

<style>
	.consent {
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: var(--fs-sm);
	}
	.consent label {
		display: flex;
		align-items: flex-start;
		gap: var(--s2);
		cursor: pointer;
	}
	.consent input {
		flex: none;
		width: 18px;
		height: 18px;
		margin-top: 2px;
		accent-color: var(--brand);
	}
	.docs {
		padding-left: calc(18px + var(--s2));
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.err {
		color: var(--danger);
		font-size: var(--fs-xs);
	}
	.meter {
		height: 4px;
		margin-top: calc(var(--s2) * -1);
		overflow: hidden;
		border-radius: 0;
		background: var(--surface-2);
	}
	.meter span {
		display: block;
		height: 100%;
		background: var(--signal);
		transform-origin: left;
		transition:
			transform var(--t-slow) var(--ease-out),
			background-color var(--t-slow) var(--ease-out);
	}
	.meter .ok {
		background: var(--success);
	}
</style>
