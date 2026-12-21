<script lang="ts">
	import { MailCheck } from '@lucide/svelte';
	import { api, errorText } from '#lib/api.ts';
	import { fade } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Field, Notice } from '#lib/ui/index.ts';

	let email = $state('');
	let sent = $state(false);
	let busy = $state(false);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await api('/auth/reset/request', { method: 'POST', body: { email } });
			sent = true;
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.forgot_title()} · Zencial</title></svelte:head>

{#if sent}
	<div class="flow" in:fade>
		<span class="ic"><MailCheck size={28} /></span>
		<h1>{m.forgot_title()}</h1>
		<p class="sub">{m.forgot_sent()}</p>
		<Button href="/login">{m.back()}</Button>
	</div>
{:else}
	<form onsubmit={submit}>
		<h1>{m.forgot_title()}</h1>
		<p class="sub">{m.forgot_body()}</p>
		<Field label={m.email()}>
			{#snippet children(a)}
				<input {...a} type="email" bind:value={email} required autocomplete="email">
			{/snippet}
		</Field>
		{#if error}
			<Notice tone="error">{error}</Notice>
		{/if}
		<Button variant="primary" full loading={busy}>{m.forgot_send()}</Button>
		<p class="links"><a href="/login">{m.back()}</a></p>
	</form>
{/if}

<style>
	.ic {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: var(--r-md);
		background: var(--brand-soft);
		color: var(--brand);
		animation: pop 500ms var(--ease-spring);
	}
</style>
