<!-- A white surface. With title, gets a header row; `action` fills its right side. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		href,
		action,
		pad = true,
		tag = 'section',
		children
	}: {
		title?: string;
		href?: string;
		action?: Snippet;
		pad?: boolean;
		tag?: 'section' | 'div' | 'article' | 'aside';
		children: Snippet;
	} = $props();
</script>

<svelte:element this={tag} class={['card', pad && 'pad', 'ui-card']}>
	{#if title}
		<header class="spread">
			<h2>
				{#if href}
					<a {href}>{title}</a>
				{:else}
					{title}
				{/if}
			</h2>
			{@render action?.()}
		</header>
	{/if}
	{@render children()}
</svelte:element>

<style>
	header {
		margin-bottom: var(--s3);
	}
	h2 {
		font-size: 16px;
	}
	h2 a {
		text-decoration: none;
	}
</style>
