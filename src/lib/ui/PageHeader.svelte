<!-- A page title with optional sub line and actions on the right. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	let { title, sub, actions }: { title: string; sub?: string; actions?: Snippet } = $props();
</script>

<header class="ui-ph">
	<div>
		<h1>{title}</h1>
		{#if sub}
			<p>{sub}</p>
		{/if}
	</div>
	{#if actions}
		<div class="actions">{@render actions()}</div>
	{/if}
</header>

<style>
	.ui-ph {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--s3);
		margin-bottom: var(--s5);
	}
	p {
		margin-top: var(--s1);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.actions {
		display: flex;
		gap: var(--s2);
	}
</style>
