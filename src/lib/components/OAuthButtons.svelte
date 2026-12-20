<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { next = '/' }: { next?: string } = $props();
	let providers = $state<string[]>([]);
	onMount(async () => (providers = (await api<string[]>('/auth/providers')).filter((p) => p !== 'mitid')));
	const label = (p: string) => (p === 'google' ? m.continue_google() : m.continue_apple());
</script>

{#if providers.length}
	<div class="stack oauth">
		{#each providers.sort() as p (p)}
			<a class="btn" href="/api/auth/oauth/{p}?next={encodeURIComponent(next)}" data-sveltekit-reload>{label(p)}</a>
		{/each}
		<p class="or small muted"><span>{m.or()}</span></p>
	</div>
{/if}

<style>
	.oauth {
		gap: var(--s2);
	}
	.or {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin-top: var(--s2);
	}
	.or::before,
	.or::after {
		content: '';
		flex: 1;
		border-top: 1px solid var(--line);
	}
</style>
