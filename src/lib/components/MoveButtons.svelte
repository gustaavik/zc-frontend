<!-- Arrows in the bottom corners of a thumbnail that move it one place, for when dragging isn't an option. -->
<script lang="ts">
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { i, count, move }: { i: number; count: number; move: (from: number, to: number) => void } = $props();

	async function step(e: MouseEvent, to: number) {
		const button = e.currentTarget as HTMLButtonElement;
		const other = (to < i ? button.nextElementSibling : button.previousElementSibling) as HTMLButtonElement;
		move(i, to);
		await tick();
		// Moving the thumbnail in the page drops the focus. At either end only the other arrow still works.
		(button.disabled ? other : button).focus();
	}
</script>

{#if count > 1}
	<button
		type="button"
		aria-label={m.move_left()}
		title={m.move_left()}
		disabled={i === 0}
		onclick={(e) => step(e, i - 1)}
	>
		<ChevronLeft size={16} />
	</button>
	<button
		type="button"
		class="right"
		aria-label={m.move_right()}
		title={m.move_right()}
		disabled={i === count - 1}
		onclick={(e) => step(e, i + 1)}
	>
		<ChevronRight size={16} />
	</button>
{/if}

<style>
	button {
		position: absolute;
		bottom: 4px;
		left: 4px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6);
		color: #fff;
		cursor: pointer;
	}
	.right {
		right: 4px;
		left: auto;
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
</style>
