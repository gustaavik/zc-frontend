<!-- The one button. Renders an <a> when given href. `loading` disables it and swaps the label for a spinner without changing its width. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	type Props = {
		variant?: 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
		size?: 'sm' | 'md';
		icon?: boolean;
		round?: boolean;
		loading?: boolean;
		full?: boolean;
		href?: string;
		children: Snippet;
	} & HTMLButtonAttributes &
		HTMLAnchorAttributes;

	let {
		variant = 'secondary',
		size = 'md',
		icon = false,
		round = false,
		loading = false,
		full = false,
		href,
		children,
		class: cls,
		disabled,
		...rest
	}: Props = $props();
	const classes = $derived([
		'ui-btn',
		variant,
		size,
		icon && 'icon',
		round && 'round',
		loading && 'loading',
		full && 'full',
		cls
	]);
</script>

{#if href}
	<a {href} class={classes} {...rest as HTMLAnchorAttributes}><span class="lbl">{@render children()}</span></a>
{:else}
	<button
		class={classes}
		disabled={disabled || loading}
		aria-busy={loading || undefined}
		{...rest as HTMLButtonAttributes}
	>
		<span class="lbl">{@render children()}</span>
		{#if loading}
			<span class="spin" aria-hidden="true"></span>
		{/if}
	</button>
{/if}

<style>
	.ui-btn {
		position: relative;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		height: 44px;
		padding: 0 var(--s5);
		border: 1px solid transparent;
		border-radius: var(--r-pill);
		font: 600 var(--fs-sm) / 1 var(--font);
		letter-spacing: -0.005em;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		-webkit-tap-highlight-color: transparent;
		transition:
			background-color var(--t-fast) var(--ease-out),
			border-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.ui-btn:active:not(:disabled) {
		transform: scale(0.97);
	}
	.ui-btn:disabled {
		cursor: not-allowed;
	}
	.lbl {
		display: inline-flex;
		align-items: center;
		gap: var(--s2);
		transition: opacity var(--t-fast) var(--ease-out);
	}
	.sm {
		height: 36px;
		padding: 0 var(--s4);
		font-size: var(--fs-xs);
	}
	.icon {
		width: 44px;
		padding: 0;
		border-radius: var(--r-sm);
	}
	.icon.sm {
		width: 36px;
	}
	.round {
		border-radius: var(--r-pill);
	}
	.full {
		width: 100%;
	}

	.primary {
		background: var(--brand);
		color: var(--on-brand);
	}
	.primary:hover:not(:disabled) {
		background: var(--brand-hover);
	}
	.primary:disabled:not(.loading) {
		background: var(--surface-2);
		color: var(--text-3);
	}
	.secondary {
		border-color: var(--border);
		background: var(--surface);
		color: var(--text);
	}
	.secondary:hover:not(:disabled) {
		border-color: var(--border-strong);
		background: var(--surface-2);
	}
	.soft {
		background: var(--brand-soft);
		color: var(--brand);
	}
	.soft:hover:not(:disabled) {
		background: color-mix(in srgb, var(--brand-soft) 80%, var(--brand) 20%);
	}
	.ghost {
		background: transparent;
		color: var(--text-2);
	}
	.ghost:hover:not(:disabled) {
		background: var(--surface-2);
		color: var(--text);
	}
	.danger {
		background: transparent;
		color: var(--danger);
	}
	.danger:hover:not(:disabled) {
		background: var(--danger-soft);
	}
	.secondary:disabled,
	.soft:disabled,
	.ghost:disabled,
	.danger:disabled {
		opacity: 0.5;
	}

	.loading .lbl {
		opacity: 0;
	}
	.spin {
		position: absolute;
		width: 18px;
		height: 18px;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}
</style>
