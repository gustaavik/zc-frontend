<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { api, ApiError, errorText } from '#lib/api.ts';
	import OAuthButtons from '#lib/components/OAuthButtons.svelte';
	import { m } from '#lib/paraglide/messages.js';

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
			goto(next?.startsWith('/') && !next.startsWith('//') ? next : '/');
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.login()} · Zencial</title></svelte:head>

<form class="stack" onsubmit={submit}>
	<h1>{m.login()}</h1>
	<OAuthButtons next={page.url.searchParams.get('next') ?? '/'} />
	<label>{m.email()}<input type="email" bind:value={email} required autocomplete="email"></label>
	<label>{m.password()}<input type="password" bind:value={password} required autocomplete="current-password"></label>
	{#if error}
		<p class="error" role="alert">{error}</p>
	{/if}
	<button class="btn primary" disabled={busy}>{m.login()}</button>
	<p class="small"><a href="/forgot">{m.forgot()}</a></p>
	<p class="small muted">{m.no_account()} <a href="/signup">{m.signup()}</a></p>
</form>
