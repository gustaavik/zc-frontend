<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';

	let status = $state<'working' | 'done' | 'failed'>('working');
	let error = $state('');

	onMount(async () => {
		try {
			await api('/auth/verify', { method: 'POST', body: { token: page.url.searchParams.get('token') ?? '' } });
			status = 'done';
		} catch (err) {
			error = errorText(err);
			status = 'failed';
		}
	});
</script>

<svelte:head><title>{m.verify_email_title()} · Zencial</title></svelte:head>

<div class="stack">
	<h1>{m.verify_email_title()}</h1>
	{#if status === 'working'}
		<p aria-busy="true">{m.verify_email_working()}</p>
	{:else if status === 'done'}
		<p>{m.verify_email_done()}</p>
		<a class="btn primary" href="/" data-sveltekit-reload>{m.verify_email_continue()}</a>
	{:else}
		<p class="error" role="alert">{error}</p>
		<a class="btn" href="/">{m.verify_email_continue()}</a>
	{/if}
</div>
