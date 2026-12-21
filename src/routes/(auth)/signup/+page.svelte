<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import OAuthButtons from '#lib/components/OAuthButtons.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { Button, Field, Notice } from '#lib/ui/index.ts';

	let f = $state({ display_name: '', handle: '', email: '', password: '' });
	let touched = $state<Record<string, boolean>>({});
	let error = $state('');
	let busy = $state(false);

	const errs = $derived({
		display_name: f.display_name.trim() ? '' : m.err_name_invalid(),
		handle: /^[A-Za-z0-9_]{3,30}$/.test(f.handle) ? '' : m.err_handle_invalid(),
		email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? '' : m.err_email_invalid(),
		password: f.password.length >= 10 ? '' : m.err_password_length()
	});
	const show = (k: keyof typeof errs) => (touched[k] ? errs[k] : '');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		touched = { display_name: true, handle: true, email: true, password: true };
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
	<OAuthButtons next={'/settings?welcome=1'} />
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
	{#if error}
		<Notice tone="error">{error}</Notice>
	{/if}
	<Button variant="primary" full loading={busy}>{m.signup()}</Button>
	<p class="links">
		<span>{m.have_account()} <a href="/login">{m.login()}</a></span>
	</p>
</form>

<style>
	.meter {
		height: 4px;
		margin-top: calc(var(--s2) * -1);
		overflow: hidden;
		border-radius: 2px;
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
