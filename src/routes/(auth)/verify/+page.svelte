<script lang="ts">
	import { CircleAlert, CircleCheck, MailOpen } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/ui/index.ts';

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

<div class="flow">
	{#key status}
		<span class={['ic', status]}>
			{#if status === 'working'}
				<MailOpen size={28} />
			{:else if status === 'done'}
				<CircleCheck size={28} />
			{:else}
				<CircleAlert size={28} />
			{/if}
		</span>
	{/key}
	<h1>{m.verify_email_title()}</h1>
	{#if status === 'working'}
		<p class="sub" aria-busy="true">{m.verify_email_working()}</p>
	{:else if status === 'done'}
		<p class="sub">{m.verify_email_done()}</p>
		<Button variant="primary" full href="/" data-sveltekit-reload>{m.verify_email_continue()}</Button>
	{:else}
		<p class="err" role="alert">{error}</p>
		<Button full href="/">{m.verify_email_continue()}</Button>
	{/if}
</div>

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
	.working {
		animation: breathe 1.4s var(--ease-in-out) infinite;
	}
	@keyframes breathe {
		50% {
			transform: scale(0.92);
			opacity: 0.7;
		}
	}
	.done {
		background: color-mix(in srgb, var(--success) 15%, transparent);
		color: var(--success);
	}
	.failed {
		background: var(--danger-soft);
		color: var(--danger);
	}
	.err {
		color: var(--danger);
		font-size: var(--fs-sm);
	}
</style>
