<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import { fade } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/ui/index.ts';

	let { next = '/', note, invite = '' }: { next?: string; note?: string; invite?: string } = $props();
	let providers = $state<string[]>([]);
	onMount(
		async () => (providers = (await api<string[]>('/auth/providers').catch(() => [])).filter((p) => p !== 'mitid'))
	);
	const label = (p: string) => (p === 'google' ? m.continue_google() : m.continue_apple());
</script>

{#if providers.length}
	<div class="oauth" in:fade>
		{#each providers.sort() as p (p)}
			<Button
				full
				href="/api/auth/oauth/{p}?next={encodeURIComponent(next)}&invite={encodeURIComponent(invite)}"
				data-sveltekit-reload
			>
				{#if p === 'google'}
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
						<path
							fill="#4285F4"
							d="M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.3-4.7 3.3-7.9Z"
						/>
						<path
							fill="#34A853"
							d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z"
						/>
						<path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8Z" />
						<path
							fill="#EA4335"
							d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z"
						/>
					</svg>
				{:else}
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
						<path
							d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9a4.8 4.8 0 0 0-3.8-2c-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9a5 5 0 0 0-4.2 2.6c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.6-4.1ZM13.9 5a4.6 4.6 0 0 0 1.1-3.4 4.8 4.8 0 0 0-3.1 1.6 4.4 4.4 0 0 0-1.1 3.3c1.2.1 2.3-.6 3.1-1.5Z"
						/>
					</svg>
				{/if}
				{label(p)}
			</Button>
		{/each}
		{#if note}
			<p class="note">{note}</p>
		{/if}
		<p class="or"><span>{m.or()}</span></p>
	</div>
{/if}

<style>
	.oauth {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
	}
	.note {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.or {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin-top: var(--s2);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.or::before,
	.or::after {
		content: "";
		flex: 1;
		border-top: 1px solid var(--border);
	}
</style>
