<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import OAuthButtons from '#lib/components/OAuthButtons.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let f = $state({ display_name: '', handle: '', email: '', password: '' });
	let error = $state('');
	let busy = $state(false);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await api('/auth/signup', { method: 'POST', body: { ...f, locale: getLocale() } });
			await invalidateAll();
			goto('/settings?welcome=1');
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.signup()} · Zencial</title></svelte:head>

<form class="stack" onsubmit={submit}>
	<h1>{m.signup()}</h1>
	<OAuthButtons next={'/settings?welcome=1'} />
	<label>{m.display_name()}<input bind:value={f.display_name} required maxlength="80" autocomplete="name" /></label>
	<label>
		{m.handle()}
		<input bind:value={f.handle} required pattern={'[A-Za-z0-9_]{3,30}'} autocomplete="username" autocapitalize="off" />
		<span class="hint">{m.handle_hint()}</span>
	</label>
	<label>{m.email()}<input type="email" bind:value={f.email} required autocomplete="email" /></label>
	<label>
		{m.password()}
		<input type="password" bind:value={f.password} required minlength="10" autocomplete="new-password" />
		<span class="hint">{m.password_hint()}</span>
	</label>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	<button class="btn primary" disabled={busy}>{m.signup()}</button>
	<p class="small muted">{m.have_account()} <a href="/login">{m.login()}</a></p>
</form>
