<script lang="ts">
	import type { Snippet } from 'svelte';
	let { open = $bindable(false), title, children }: { open: boolean; title: string; children: Snippet } = $props();
	let el: HTMLDialogElement;
	$effect(() => {
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
	});
</script>

<dialog bind:this={el} onclose={() => (open = false)} aria-label={title}>
	<h2>{title}</h2>
	{@render children()}
</dialog>

<style>
	dialog {
		width: min(480px, calc(100vw - 32px));
		padding: var(--s5);
		border: 1px solid var(--line);
		border-radius: var(--r);
		background: var(--surface);
		color: var(--ink);
	}
	dialog::backdrop {
		background: rgb(20 18 15 / 0.5);
	}
	h2 {
		margin-bottom: var(--s4);
	}
</style>
