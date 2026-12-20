<script lang="ts">
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';

	let email = $state('');
	let sent = $state(false);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		try {
			await api('/auth/reset/request', { method: 'POST', body: { email } });
			sent = true;
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<form class="stack" onsubmit={submit}>
	<h1>{m.forgot_title()}</h1>
	{#if sent}
		<p>{m.forgot_sent()}</p>
	{:else}
		<p class="muted">{m.forgot_body()}</p>
		<label>{m.email()}<input type="email" bind:value={email} required autocomplete="email"></label>
		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}
		<button class="btn primary">{m.forgot_send()}</button>
	{/if}
	<p class="small"><a href="/login">{m.back()}</a></p>
</form>
