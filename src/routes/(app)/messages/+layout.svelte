<script lang="ts">
	import { LockKeyhole } from '@lucide/svelte';
	import { errorText } from '#lib/api.ts';
	import { create, e2e, init, unlock } from '#lib/e2e.svelte.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let pass = $state('');
	let again = $state('');
	let error = $state('');
	let busy = $state(false);
	let starting_over = $state(false);

	$effect(() => {
		init(data.me.id).catch((err) => {
			console.error(err);
			error = errorText(err);
		});
	});

	const setup = $derived(e2e.status === 'none' || starting_over);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		if (setup && pass !== again) return (error = m.e2e_mismatch());
		busy = true;
		try {
			if (setup) await create(pass);
			else if (!(await unlock(pass))) error = m.e2e_wrong();
			pass = again = '';
			starting_over = false;
		} catch (err) {
			console.error(err); // errorText hides non-API errors; keep the cause for debugging
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

{#if e2e.status === 'ready'}
	{@render children()}
{:else if e2e.status !== 'loading' || error}
	<form class="card pad stack gate" onsubmit={submit}>
		<h1 class="row"><LockKeyhole size={22} /> {setup ? m.e2e_setup_title() : m.e2e_unlock_title()}</h1>
		<p class="muted">{setup ? m.e2e_setup_hint() : m.e2e_unlock_hint()}</p>
		{#if starting_over}
			<p class="error">{m.e2e_reset_warning()}</p>
		{/if}
		<label
			>{m.e2e_passphrase()}<input
				type="password"
				bind:value={pass}
				required
				minlength={setup ? 10 : undefined}
				autocomplete={setup ? 'new-password' : 'current-password'}
			></label
		>
		{#if setup}
			<label
				>{m.e2e_passphrase_again()}<input
					type="password"
					bind:value={again}
					required
					autocomplete="new-password"
				></label
			>
		{/if}
		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}
		<button class="btn primary" disabled={busy}>
			{busy ? m.e2e_working() : setup ? m.e2e_create() : m.e2e_unlock()}
		</button>
		{#if e2e.status === 'locked' && !starting_over}
			<button type="button" class="btn ghost sm" onclick={() => (starting_over = true)}>{m.e2e_forgot()}</button>
		{/if}
	</form>
{/if}

<style>
	.gate {
		max-width: 440px;
		margin: var(--s6) auto;
	}
</style>
