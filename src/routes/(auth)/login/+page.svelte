<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { api, ApiError, errorText } from '#lib/api.ts';
	import OAuthButtons from '#lib/components/OAuthButtons.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Field, Notice } from '#lib/ui/index.ts';

	let email = $state('');
	let password = $state('');
	const oauthError = page.url.searchParams.get('error');
	let error = $state(oauthError ? errorText(new ApiError(400, oauthError)) : '');
	let busy = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await api('/auth/login', { method: 'POST', body: { email, password } });
			await invalidateAll();
			const next = page.url.searchParams.get('next');
			// Resolve it like the browser would: "/\evil.com" passes a startsWith('/') check but leaves the site
			const to = new URL(next ?? '/', location.origin);
			goto(to.origin === location.origin ? to.pathname + to.search + to.hash : '/');
		} catch (err) {
			error = errorText(err);
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.login()} · Zencial</title></svelte:head>

<form onsubmit={submit}>
	<h1>{m.login()}</h1>
	<OAuthButtons next={page.url.searchParams.get('next') ?? '/'} />
	<Field label={m.email()}>
		{#snippet children(a)}
			<input {...a} type="email" bind:value={email} required autocomplete="email">
		{/snippet}
	</Field>
	<Field label={m.password()}>
		{#snippet children(a)}
			<input {...a} type="password" bind:value={password} required autocomplete="current-password">
		{/snippet}
	</Field>
	{#if error}
		<Notice tone="error">{error}</Notice>
	{/if}
	<Button variant="primary" full loading={busy}>{m.login()}</Button>
	<p class="links">
		<a href="/forgot">{m.forgot()}</a>
		<span>{m.no_account()} <a href="/signup">{m.signup()}</a></span>
	</p>
</form>
