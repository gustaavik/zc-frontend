<!-- A bottom sheet for small screens. Slides up; drag the handle (or anywhere on it) down to close, with a spring back if you let go early. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Spring } from 'svelte/motion';
	import { fade } from '#lib/motion.ts';
	import { reduced } from '#lib/motion.ts';

	let { open = $bindable(false), label, children }: { open: boolean; label: string; children: Snippet } = $props();

	const y = new Spring(100, { stiffness: 0.18, damping: 0.8 }); // percent of sheet height pushed down
	let h = $state(1);
	let start: number | null = null;
	let base = 0;

	$effect(() => {
		y.set(open ? 0 : 100, { instant: reduced() });
	});

	function down(e: PointerEvent) {
		start = e.clientY;
		base = y.current;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function move(e: PointerEvent) {
		if (start === null) return;
		y.set(Math.max(0, base + ((e.clientY - start) / h) * 100), { instant: true });
	}
	function up() {
		if (start === null) return;
		start = null;
		if (y.current > 28) open = false;
		else y.set(0);
	}
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && (open = false)} />

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="scrim" transition:fade onclick={() => (open = false)}></div>
{/if}
<div
	class="ui-sheet"
	role="dialog"
	aria-modal="true"
	aria-label={label}
	aria-hidden={!open}
	inert={!open}
	bind:clientHeight={h}
	style:transform="translateY({y.current}%)"
	style:visibility={y.current >= 99.5 && !open ? 'hidden' : 'visible'}
>
	<div class="grip" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} aria-hidden="true">
		<span></span>
	</div>
	{@render children()}
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: var(--z-scrim);
		background: var(--scrim);
	}
	.ui-sheet {
		position: fixed;
		inset: auto 0 0;
		z-index: var(--z-sheet);
		display: flex;
		flex-direction: column;
		max-height: 85dvh;
		padding: 0 var(--s3) calc(var(--s4) + env(safe-area-inset-bottom));
		overflow-y: auto;
		border-radius: var(--r-lg) var(--r-lg) 0 0;
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		will-change: transform;
	}
	.grip {
		display: grid;
		place-items: center;
		height: 28px;
		touch-action: none;
		cursor: grab;
	}
	.grip span {
		width: 40px;
		height: 4px;
		border-radius: 2px;
		background: var(--border-strong);
	}
</style>
