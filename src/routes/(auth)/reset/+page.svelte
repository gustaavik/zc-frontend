<script lang="ts">
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';

	let password = $state('');
	let done = $state(false);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		try {
			await api('/auth/reset', { method: 'POST', body: { token: page.url.searchParams.get('token'), password } });
			done = true;
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<form class="stack" onsubmit={submit}>
	<h1>{m.forgot_title()}</h1>
	{#if done}
		<p>{m.reset_done()}</p>
		<a class="btn primary" href="/login" data-sveltekit-reload>{m.login()}</a>
	{:else}
		<label>
			{m.new_password()}
			<input type="password" bind:value={password} required minlength="10" autocomplete="new-password">
			<span class="hint">{m.password_hint()}</span>
		</label>
		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}
		<button class="btn primary">{m.save()}</button>
	{/if}
</form>
