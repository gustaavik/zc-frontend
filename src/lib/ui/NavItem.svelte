<!-- A sidebar link: icon, label, optional count. The current page is a filled accent pill. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import Badge from './Badge.svelte';

	let {
		href,
		label,
		icon: Icon,
		count = 0,
		tone = 'red',
		current = false
	}: {
		href: string;
		label: string;
		icon: Component<{ size?: number; strokeWidth?: number }>;
		count?: number;
		tone?: 'red' | 'violet';
		current?: boolean;
	} = $props();
</script>

<a {href} class="nav-item" aria-current={current ? 'page' : undefined}>
	<Icon size={20} strokeWidth={1.75} />
	<span class="label">{label}</span>
	<Badge {count} {tone} />
</a>

<style>
	.nav-item {
		display: flex;
		align-items: center;
		gap: var(--s3);
		height: 42px;
		padding: 0 var(--s3);
		border-radius: var(--r-sm);
		color: var(--ink-2);
		font-weight: 500;
		text-decoration: none;
		transition: background-color 0.15s var(--ease);
	}
	.nav-item:hover {
		background: var(--sunk);
	}
	.nav-item[aria-current="page"] {
		background: var(--accent);
		color: var(--on-accent);
	}
	.label {
		flex: 1;
	}
</style>
