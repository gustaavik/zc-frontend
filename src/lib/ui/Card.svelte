<!-- A surface. With title, gets a header row; `action` fills its right side. `flush` drops the padding for lists that run edge to edge. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		href,
		action,
		flush = false,
		tag = 'section',
		class: cls,
		children
	}: {
		title?: string;
		href?: string;
		action?: Snippet;
		flush?: boolean;
		tag?: 'section' | 'div' | 'article' | 'aside' | 'form';
		class?: string;
		children: Snippet;
	} = $props();
</script>

<svelte:element this={tag} class={['ui-card', flush && 'flush', cls]}>
	{#if title}
		<header>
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
	.ui-card {
		padding: var(--s5);
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
	}
	.flush {
		padding: 0;
		overflow: hidden;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
		min-height: 36px;
		margin-bottom: var(--s3);
	}
	.flush header {
		margin: 0;
		padding: var(--s4) var(--s5) var(--s2);
	}
	h2 {
		font-size: var(--fs-md);
		font-weight: 680;
	}
	h2 a {
		text-decoration: none;
	}
	h2 a:hover {
		color: var(--brand);
	}
</style>
