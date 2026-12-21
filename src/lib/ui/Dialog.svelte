<!-- A modal on the native <dialog>, so focus is trapped and returned and Escape closes it. The panel rises in; the backdrop fades. -->
<script lang="ts">
	import { X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	let {
		open = $bindable(false),
		title,
		children,
		footer
	}: { open: boolean; title: string; children: Snippet; footer?: Snippet } = $props();
	const uid = $props.id();
	let el: HTMLDialogElement;
	let closing = $state(false);

	$effect(() => {
		if (open && !el.open) {
			closing = false;
			el.showModal();
		}
		if (!open && el.open) shut();
	});

	// Let the exit animation play before the element leaves the top layer
	function shut() {
		closing = true;
		const done = () => {
			el.close();
			closing = false;
		};
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
		else setTimeout(done, 160);
	}
</script>

<dialog
	bind:this={el}
	class={{ closing }}
	aria-labelledby="{uid}-t"
	oncancel={(e) => {
		e.preventDefault();
		open = false;
	}}
	onclose={() => (open = false)}
	onclick={(e) => e.target === el && (open = false)}
>
	<div class="panel">
		<header>
			<h2 id="{uid}-t">{title}</h2>
			<button type="button" class="x" aria-label={m.close()} onclick={() => (open = false)}><X size={20} /></button>
		</header>
		<div class="body">{@render children()}</div>
		{#if footer}
			<footer>{@render footer()}</footer>
		{/if}
	</div>
</dialog>

<style>
	dialog {
		width: min(480px, calc(100vw - 32px));
		max-height: calc(100dvh - 64px);
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--shadow-pop);
	}
	dialog[open] {
		animation: dlg-in var(--t-slow) var(--ease-out);
	}
	dialog[open]::backdrop {
		background: var(--scrim);
		animation: dlg-fade var(--t-base) var(--ease-out);
	}
	dialog.closing {
		animation: dlg-out 160ms var(--ease-in-out) forwards;
	}
	dialog.closing::backdrop {
		animation: dlg-fade 160ms var(--ease-in-out) reverse forwards;
	}
	@keyframes dlg-in {
		from {
			opacity: 0;
			transform: translateY(16px) scale(0.98);
		}
	}
	@keyframes dlg-out {
		to {
			opacity: 0;
			transform: translateY(8px) scale(0.98);
		}
	}
	@keyframes dlg-fade {
		from {
			opacity: 0;
		}
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		padding: var(--s6);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
		margin: -6px -10px 0 0;
	}
	.x {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-3);
		cursor: pointer;
	}
	.x:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: var(--s2);
	}
</style>
