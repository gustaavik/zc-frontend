<!-- A count or status pill. Renders nothing for a zero count. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		tone = 'red',
		count,
		children
	}: { tone?: 'red' | 'violet' | 'soft'; count?: number; children?: Snippet } = $props();
</script>

{#if children || count}
	<span class={['badge', tone !== 'red' && tone]}>
		{#if children}
			{@render children()}
		{:else}
			{count}
		{/if}
	</span>
{/if}
