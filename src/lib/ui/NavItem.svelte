<!-- A sidebar link: icon, label, optional count. The current one is tinted; the sliding bar lives in the parent nav. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import Badge from './Badge.svelte';

	let {
		href,
		label,
		icon: Icon,
		count = 0,
		current = false
	}: {
		href: string;
		label: string;
		icon: Component<{ size?: number; strokeWidth?: number }>;
		count?: number;
		current?: boolean;
	} = $props();
</script>

<a {href} class="ui-nav" aria-current={current ? 'page' : undefined} data-current={current || undefined}>
	<Icon size={20} strokeWidth={current ? 2.1 : 1.75} />
	<span class="label">{label}</span>
	<Badge {count} label="{count} {label}" />
</a>

<style>
	.ui-nav {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: var(--s3);
		height: 44px;
		padding: 0 var(--s3) 0 var(--s4);
		border-radius: var(--r-sm);
		color: var(--text-2);
		font-weight: 550;
		font-size: var(--fs-sm);
		text-decoration: none;
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out);
	}
	.ui-nav:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	.ui-nav[aria-current="page"] {
		background: var(--brand-soft);
		color: var(--brand);
		font-weight: 650;
	}
	.label {
		flex: 1;
	}
</style>
