<script lang="ts">
	import { CloudOff, SearchX } from '@lucide/svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { Button, Card, EmptyState } from '#lib/ui/index.ts';

	const missing = $derived(page.status === 404 || page.status === 403);
</script>

<svelte:head><title>{page.status} · Zencial</title></svelte:head>

<Card>
	<EmptyState icon={missing ? SearchX : CloudOff} text={missing ? m.err_not_found() : m.err_server_error()}>
		{#snippet action()}
			<div class="acts">
				{#if !missing}
					<Button onclick={() => location.reload()}>{m.try_again()}</Button>
				{/if}
				<Button variant="primary" href="/">{m.nav_feed()}</Button>
			</div>
		{/snippet}
	</EmptyState>
</Card>

<style>
	.acts {
		display: flex;
		gap: var(--s2);
		margin-top: var(--s2);
	}
</style>
