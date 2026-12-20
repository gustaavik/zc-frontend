<!-- A pill input with a leading search icon. Pass onsubmit to wrap it in a role=search form. -->
<script lang="ts">
	import { Search } from '@lucide/svelte';

	let {
		value = $bindable(''),
		placeholder,
		label,
		onsubmit
	}: { value?: string; placeholder: string; label: string; onsubmit?: (q: string) => void } = $props();
</script>

<form
	class="field"
	role="search"
	onsubmit={(e) => {
		e.preventDefault();
		onsubmit?.(value);
	}}
>
	<Search size={16} aria-hidden="true" />
	<input type="search" bind:value {placeholder} aria-label={label}>
</form>

<style>
	.field {
		display: flex;
		align-items: center;
		gap: var(--s2);
		padding: 0 var(--s3);
		border: 1px solid transparent;
		border-radius: var(--r-sm);
		background: var(--sunk);
		color: var(--muted);
	}
	.field:focus-within {
		border-color: var(--accent);
		background: var(--surface);
	}
	input {
		height: 38px;
		padding: 0 !important;
		border: 0 !important;
		background: none !important;
		font-size: 14px !important;
	}
</style>
