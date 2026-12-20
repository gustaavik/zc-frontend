<!-- Wraps the global .btn classes. Renders an <a> when given href. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	type Props = {
		variant?: 'default' | 'primary' | 'soft' | 'ghost' | 'danger';
		size?: 'sm' | 'md';
		icon?: boolean;
		round?: boolean;
		href?: string;
		children: Snippet;
	} & HTMLButtonAttributes &
		HTMLAnchorAttributes;

	let {
		variant = 'default',
		size = 'md',
		icon = false,
		round = false,
		href,
		children,
		class: cls,
		...rest
	}: Props = $props();
	const classes = $derived([
		'btn',
		variant !== 'default' && variant,
		variant === 'danger' && 'ghost',
		size === 'sm' && 'sm',
		icon && 'icon',
		round && 'round',
		cls
	]);
</script>

{#if href}
	<a {href} class={classes} {...rest as HTMLAnchorAttributes}>{@render children()}</a>
{:else}
	<button class={classes} {...rest as HTMLButtonAttributes}>{@render children()}</button>
{/if}
