<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import type { Snippet } from 'svelte';
	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<svelte:head><title>{title} · Zencial</title></svelte:head>

<header class="band spruce-field">
	<div class="inner">
		<a class="mark" href="/" aria-label="Zencial"><Logo light /></a>
		<h1>{title}</h1>
	</div>
</header>
<main class="legal">
	{@render children()}
</main>

<style>
	.band {
		padding: var(--s6) var(--s4) var(--s8);
	}
	.inner,
	.legal {
		max-width: 68ch;
		margin: 0 auto;
	}
	.mark {
		display: inline-block;
		margin-bottom: var(--s7);
		font-size: 24px;
		text-decoration: none;
	}
	h1 {
		font-size: var(--fs-3xl);
	}
	.legal {
		margin-top: calc(var(--s6) * -1);
		padding: var(--s7) var(--s6);
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
		margin-bottom: var(--s8);
	}
	.legal :global(h2) {
		margin: var(--s7) 0 var(--s3);
	}
	.legal :global(h2:first-child) {
		margin-top: 0;
	}
	.legal :global(p),
	.legal :global(li) {
		margin-bottom: var(--s3);
		color: var(--text-2);
		line-height: 1.65;
	}
	.legal :global(ul) {
		padding-left: var(--s5);
		list-style: disc;
	}
	.legal :global(ol) {
		padding-left: var(--s5);
		list-style: decimal;
	}
	.legal :global(.todo) {
		padding: 0 4px;
		border-radius: 0;
		background: var(--brand-soft);
	}
	@media (max-width: 720px) {
		.legal {
			margin-inline: var(--s3);
			padding: var(--s5);
		}
	}
</style>
