<script lang="ts">
	import { CircleCheck } from '@lucide/svelte';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { fade } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Field, Notice } from '#lib/ui/index.ts';

	let password = $state('');
	let done = $state(false);
	let busy = $state(false);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await api('/auth/reset', { method: 'POST', body: { token: page.url.searchParams.get('token'), password } });
			done = true;
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.forgot_title()} · Zencial</title></svelte:head>

{#if done}
	<div class="flow" in:fade>
		<span class="ic"><CircleCheck size={28} /></span>
		<h1>{m.forgot_title()}</h1>
		<p class="sub">{m.reset_done()}</p>
		<Button variant="primary" full href="/login" data-sveltekit-reload>{m.login()}</Button>
	</div>
{:else}
	<form onsubmit={submit}>
		<h1>{m.forgot_title()}</h1>
		<Field label={m.new_password()} hint={m.password_hint()} error={error}>
			{#snippet children(a)}
				<input {...a} type="password" bind:value={password} required minlength="10" autocomplete="new-password">
			{/snippet}
		</Field>
		<Button variant="primary" full loading={busy}>{m.save()}</Button>
	</form>
{/if}

<style>
	.ic {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: var(--r-md);
		background: color-mix(in srgb, var(--success) 15%, transparent);
		color: var(--success);
		animation: pop 500ms var(--ease-spring);
	}
</style>
