<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon}>
	<link rel="apple-touch-icon" href="/apple-touch-icon.png">
	<title>Zencial</title>
</svelte:head>

{@render children()}
