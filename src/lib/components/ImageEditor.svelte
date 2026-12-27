<!-- Turn, zoom and move a photo behind an outline of what will be shown, before it is uploaded. -->
<script lang="ts">
	import { RotateCw } from '@lucide/svelte';
	import { area, type Edit, editOf, MAX_ZOOM, move, turn, whole, zoomTo } from '#lib/crop.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { adjust } from '#lib/shrink.ts';
	import { Button, Chip, Dialog } from '#lib/ui/index.ts';

	// ratio: the only shape there is; without it people choose one. round: outline a circle.
	// onsave gets the finished photo, or the photo as picked and the edit when only the server can make it.
	let {
		open = $bindable(),
		file,
		ratio,
		round = false,
		onsave
	}: {
		open: boolean;
		file: File;
		ratio?: number;
		round?: boolean;
		onsave: (file: File, edit?: Edit) => void;
	} = $props();

	const shapes: [string, number][] = [
		[m.photo_original(), 0],
		['1:1', 1],
		['4:5', 4 / 5],
		['16:9', 16 / 9]
	];
	const EDGE = 16; // room around the outline
	const id = $props.id();
	let view = $state.raw(whole);
	let shape = $state(0);
	let busy = $state(false);
	let src = $state('');
	let [w, h] = $state.raw([0, 0]); // the photo
	let sw = $state(0); // the stage
	let sh = $state(0);

	$effect.pre(() => {
		if (!open) return;
		view = whole;
		shape = 0;
	});
	$effect(() => {
		const url = URL.createObjectURL(file);
		src = url;
		return () => URL.revokeObjectURL(url);
	});

	// shortcut: "original" stops at 4:5 but not at 1.91:1, where a carousel cuts it; pass the item count if panoramas come up
	const shown = $derived(ratio ?? (shape || Math.max(0.8, view.turns % 2 ? h / w : w / h)));
	const part = $derived(area(w, h, shown, view));
	const fw = $derived(Math.max(0, Math.min(sw - 2 * EDGE, (sh - 2 * EDGE) * shown)));
	const fh = $derived(fw / shown);
	const scale = $derived(fw / part.width);
	// The middle of the photo, measured from the middle of the stage
	const x = $derived(((view.turns % 2 ? h : w) / 2 - part.x - part.width / 2) * scale);
	const y = $derived(((view.turns % 2 ? w : h) / 2 - part.y - part.height / 2) * scale);

	// One finger or the mouse moves the photo; two also zoom
	const points = new Map<number, [number, number]>();
	function gesture() {
		const [a, b = a] = [...points.values()];
		return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, gap: Math.hypot(a[0] - b[0], a[1] - b[1]) };
	}
	function down(e: PointerEvent) {
		if (points.size === 2) return;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		points.set(e.pointerId, [e.clientX, e.clientY]);
	}
	function drag(e: PointerEvent) {
		if (!points.has(e.pointerId)) return;
		const from = gesture();
		points.set(e.pointerId, [e.clientX, e.clientY]);
		const to = gesture();
		view = move(w, h, shown, view, (to.x - from.x) / fw, (to.y - from.y) / fh);
		if (from.gap && to.gap) view = zoomTo(view, (view.zoom * to.gap) / from.gap);
	}
	const up = (e: PointerEvent) => points.delete(e.pointerId);

	function keys(e: KeyboardEvent) {
		const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
		if (!step) return;
		e.preventDefault();
		view = move(w, h, shown, view, step[0] * 0.05, step[1] * 0.05);
	}

	async function save() {
		busy = true;
		const edit = editOf(w, h, shown, view);
		// Cropping a GIF here would keep one frame: the server keeps them all
		const out = file.type === 'image/gif' ? null : await adjust(file, view.turns, part).catch(() => null);
		busy = false;
		if (!open) return; // cancelled meanwhile
		open = false;
		if (out) onsave(out);
		else onsave(file, edit);
	}
</script>

<Dialog bind:open title={m.adjust_photo()}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="stage"
		role="group"
		aria-label={m.photo()}
		aria-describedby="{id}-h"
		tabindex="0"
		bind:clientWidth={sw}
		bind:clientHeight={sh}
		onpointerdown={down}
		onpointermove={drag}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={keys}
		onwheel={(e) => {
			e.preventDefault();
			view = zoomTo(view, view.zoom * Math.exp(-e.deltaY / 500));
		}}
	>
		<img
			{src}
			alt=""
			draggable="false"
			onload={(e) => {
				const img = e.currentTarget as HTMLImageElement;
				[w, h] = [img.naturalWidth, img.naturalHeight];
			}}
			style:width="{w * scale || 0}px"
			style:height="{h * scale || 0}px"
			style:transform="translate(-50%, -50%) translate({x || 0}px, {y || 0}px) rotate({view.turns * 90}deg)"
		>
		<span class={['frame', round && 'round']} style:width="{fw || 0}px" style:height="{fh || 0}px"></span>
	</div>
	<p class="hint" id="{id}-h">{m.adjust_hint()}</p>

	{#if !ratio}
		<div class="row" role="group" aria-label={m.photo_shape()}>
			{#each shapes as [label, value] (value)}
				<Chip selected={shape === value} onclick={() => (shape = value)}>{label}</Chip>
			{/each}
		</div>
	{/if}
	<div class="row">
		<label class="zoom">
			{m.zoom()}
			<input
				type="range"
				min="1"
				max={MAX_ZOOM}
				step="0.01"
				bind:value={() => view.zoom, (zoom) => (view = zoomTo(view, zoom))}
			>
		</label>
		<Button type="button" size="sm" onclick={() => (view = turn(view))}>
			<RotateCw size={16} />
			{m.rotate_photo()}
		</Button>
	</div>

	{#snippet footer()}
		<Button type="button" variant="ghost" onclick={() => (open = false)}>{m.cancel()}</Button>
		<Button type="button" variant="primary" loading={busy} disabled={!w} onclick={save}>{m.use_photo()}</Button>
	{/snippet}
</Dialog>

<style>
	.stage {
		position: relative;
		height: min(360px, 45dvh);
		overflow: hidden;
		background: #000;
		cursor: grab;
		touch-action: none;
		user-select: none;
	}
	.stage:active {
		cursor: grabbing;
	}
	.stage:focus-visible {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}
	img {
		position: absolute;
		top: 50%;
		left: 50%;
		max-width: none;
		pointer-events: none;
	}
	/* The result: everything outside the outline is dimmed */
	.frame {
		position: absolute;
		inset: 0;
		margin: auto;
		outline: 2px solid #fff;
		box-shadow: 0 0 0 100vmax rgb(0 0 0 / 0.6);
		pointer-events: none;
	}
	.round {
		border-radius: 50%;
	}
	.hint {
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2);
	}
	.zoom {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--s3);
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.zoom input {
		flex: 1;
		min-width: 0;
		accent-color: var(--brand);
	}
</style>
