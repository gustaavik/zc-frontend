<!-- A "⋯" button (or your own `trigger` content) with a dropdown. Children are the items: <button role="menuitem"> or <a role="menuitem">.
     Closes on pick, Escape or outside click; arrow keys move between items; focus returns to the trigger. -->
<script lang="ts">
	import { Ellipsis } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { pop } from '#lib/motion.ts';

	let {
		label,
		trigger,
		align = 'end',
		children
	}: { label: string; trigger?: Snippet; align?: 'start' | 'end'; children: Snippet } = $props();
	let open = $state(false);
	let wrap: HTMLDivElement;
	let btn: HTMLButtonElement;
	let list = $state<HTMLDivElement>();

	const items = () => [...(list?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];

	function toggle(viaKey = false) {
		open = !open;
		if (open && viaKey) requestAnimationFrame(() => items()[0]?.focus());
	}
	function close(refocus = true) {
		if (!open) return;
		open = false;
		if (refocus) btn.focus();
	}
	function keys(e: KeyboardEvent) {
		const all = items();
		const i = all.indexOf(document.activeElement as HTMLElement);
		if (e.key === 'ArrowDown') all[(i + 1) % all.length]?.focus();
		else if (e.key === 'ArrowUp') all[(i - 1 + all.length) % all.length]?.focus();
		else if (e.key === 'Home') all[0]?.focus();
		else if (e.key === 'End') all.at(-1)?.focus();
		else if (e.key === 'Tab') return close(false);
		else return;
		e.preventDefault();
	}
</script>

<svelte:window
	onpointerdown={(e) => open && !wrap.contains(e.target as Node) && close(false)}
	onkeydown={(e) => e.key === 'Escape' && close()}
/>

<div class="ui-menu" bind:this={wrap}>
	<button
		bind:this={btn}
		type="button"
		class={['trigger', !trigger && 'dots']}
		aria-label={label}
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={(e) => toggle(e.detail === 0)}
	>
		{#if trigger}
			{@render trigger()}
		{:else}
			<Ellipsis size={20} />
		{/if}
	</button>
	{#if open}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<div
			class={['list', align]}
			role="menu"
			tabindex="-1"
			bind:this={list}
			onclick={() => close()}
			onkeydown={keys}
			transition:pop
		>
			{@render children()}
		</div>
	{/if}
</div>

<style>
	.ui-menu {
		position: relative;
	}
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: var(--s2);
		min-height: 40px;
		padding: 0 var(--s2);
		border: 0;
		border-radius: var(--r-pill);
		background: none;
		color: var(--text-2);
		cursor: pointer;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.trigger:hover,
	.trigger[aria-expanded="true"] {
		background: var(--surface-2);
		color: var(--text);
	}
	.dots {
		justify-content: center;
		width: 40px;
		padding: 0;
	}
	.list {
		position: absolute;
		top: calc(100% + 6px);
		z-index: var(--z-sheet);
		min-width: 200px;
		padding: 6px;
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
	}
	.end {
		right: 0;
		transform-origin: top right;
	}
	.start {
		left: 0;
		transform-origin: top left;
	}
	.list :global([role="menuitem"]) {
		display: flex;
		align-items: center;
		gap: var(--s3);
		width: 100%;
		min-height: 40px;
		padding: 0 var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--text);
		font: 500 var(--fs-sm) var(--font);
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.list :global([role="menuitem"]:hover),
	.list :global([role="menuitem"]:focus-visible) {
		outline: none;
		background: var(--surface-2);
	}
	.list :global(.danger) {
		color: var(--danger);
	}
	.list :global(hr) {
		margin: 6px 0;
	}
</style>
