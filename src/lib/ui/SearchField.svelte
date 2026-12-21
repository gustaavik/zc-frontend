<!-- A pill input with a leading search icon. Pass onsubmit to wrap it in a role=search form. `/` focuses it from anywhere when `hotkey` is set. -->
<script lang="ts">
	import { Search } from '@lucide/svelte';

	let {
		value = $bindable(''),
		placeholder,
		label,
		hotkey = false,
		onsubmit
	}: {
		value?: string;
		placeholder: string;
		label: string;
		hotkey?: boolean;
		onsubmit?: (q: string) => void;
	} = $props();
	let input: HTMLInputElement;

	function key(e: KeyboardEvent) {
		if (!hotkey || e.key !== '/' || e.metaKey || e.ctrlKey) return;
		const t = e.target as HTMLElement;
		if (t.closest('input, textarea, select, [contenteditable]')) return;
		e.preventDefault();
		input.focus();
	}
</script>

<svelte:window onkeydown={key} />

<form
	class="ui-search"
	role="search"
	onsubmit={(e) => {
		e.preventDefault();
		onsubmit?.(value);
	}}
>
	<Search size={18} aria-hidden="true" />
	<input type="search" bind:this={input} bind:value {placeholder} aria-label={label}>
	{#if hotkey}
		<kbd aria-hidden="true">/</kbd>
	{/if}
</form>

<style>
	.ui-search {
		display: flex;
		align-items: center;
		gap: var(--s2);
		height: 44px;
		padding: 0 var(--s2) 0 var(--s4);
		border: 1px solid transparent;
		border-radius: var(--r-pill);
		background: var(--surface-2);
		color: var(--text-3);
		transition:
			border-color var(--t-fast) var(--ease-out),
			background-color var(--t-fast) var(--ease-out),
			box-shadow var(--t-fast) var(--ease-out);
	}
	.ui-search:focus-within {
		border-color: var(--brand);
		background: var(--surface);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 18%, transparent);
	}
	input {
		min-height: 0 !important;
		height: 100%;
		padding: 0 !important;
		border: 0 !important;
		background: none !important;
		box-shadow: none !important;
		font-size: var(--fs-sm) !important;
	}
	input::-webkit-search-cancel-button {
		display: none;
	}
	kbd {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-xs);
		font: 500 12px var(--font);
		transition: opacity var(--t-fast);
	}
	.ui-search:focus-within kbd {
		opacity: 0;
	}
</style>
