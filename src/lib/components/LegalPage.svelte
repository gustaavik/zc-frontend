<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import type { Snippet } from 'svelte';
	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<svelte:head><title>{title} · Zencial</title></svelte:head>

<main class="legal">
	<a class="mark" href="/" aria-label="Zencial"><Logo /></a>
	<h1>{title}</h1>
	{@render children()}
</main>

<style>
	.legal {
		max-width: 680px;
		margin: 0 auto;
		padding: var(--s6) var(--s4) var(--s7);
	}
	.mark {
		display: inline-block;
		margin-bottom: var(--s6);
		color: var(--accent);
		font: 500 26px var(--serif);
		text-decoration: none;
	}
	.legal :global(h2) {
		margin: var(--s6) 0 var(--s3);
	}
	.legal :global(p),
	.legal :global(li) {
		margin-bottom: var(--s3);
		color: var(--ink-2);
	}
	.legal :global(.todo) {
		padding: 0 4px;
		background: var(--accent-soft);
	}
</style>
