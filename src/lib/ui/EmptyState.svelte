<!-- What's missing, in one line, plus the action that fills it. Also used for load errors (with a retry). -->
<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	let {
		icon: Icon,
		text,
		action,
		compact = false
	}: {
		icon?: Component<{ size?: number; strokeWidth?: number }>;
		text: string;
		action?: Snippet;
		compact?: boolean;
	} = $props();
</script>

<div class={['ui-empty', compact && 'compact']}>
	{#if Icon}
		<span class="ic"><Icon size={compact ? 20 : 26} strokeWidth={1.6} /></span>
	{/if}
	<p>{text}</p>
	{@render action?.()}
</div>

<style>
	.ui-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--s3);
		padding: var(--s8) var(--s6);
		color: var(--text-2);
		text-align: center;
	}
	.compact {
		padding: var(--s5) var(--s3);
		gap: var(--s2);
		font-size: var(--fs-sm);
	}
	.ic {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: var(--brand-soft);
		color: var(--brand);
	}
	.compact .ic {
		width: 40px;
		height: 40px;
	}
	p {
		max-width: 36ch;
	}
</style>
