<!-- Photos and videos of a post. 1 fills the width; 2–4+ make a grid. A photo opens in a lightbox that grows out of its thumbnail;
     arrows step through, Escape closes. `ondoubletap` (a double click or tap on a photo) is how a post gets liked from its media. -->
<script lang="ts">
	import { ChevronLeft, ChevronRight, Heart, X } from '@lucide/svelte';
	import { mediaUrl } from '#lib/api.ts';
	import { fade, reduced } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Media } from '#lib/types.ts';

	let { media, ondoubletap }: { media: Media[]; ondoubletap?: () => void } = $props();
	const shown = $derived(media.slice(0, 4));
	const images = $derived(media.filter((x) => x.kind === 'image' && x.status === 'ready'));

	let open = $state<number | null>(null); // index into images
	let from: DOMRect | null = null;
	let big = $state<HTMLImageElement>();
	let burst = $state(0);
	let clickTimer: ReturnType<typeof setTimeout>;
	let loaded = $state<Record<string, boolean>>({});

	function show(x: Media, e: MouseEvent) {
		const target = e.currentTarget as HTMLElement;
		clearTimeout(clickTimer);
		// wait briefly so a double click likes instead of opening
		clickTimer = setTimeout(
			() => {
				from = target.getBoundingClientRect();
				open = images.findIndex((i) => i.id === x.id);
			},
			ondoubletap ? 220 : 0
		);
	}
	function like() {
		clearTimeout(clickTimer);
		if (!ondoubletap) return;
		ondoubletap();
		burst++;
	}

	// Grow the big image out of the thumbnail it came from (FLIP)
	$effect(() => {
		if (open === null || !big || !from || reduced()) return;
		const el = big;
		const go = () => {
			const to = el.getBoundingClientRect();
			if (!to.width) return;
			el.animate(
				[
					{
						transform: `translate(${from!.left - to.left}px, ${from!.top - to.top}px) scale(${from!.width / to.width}, ${from!.height / to.height})`,
						borderRadius: '24px'
					},
					{ transform: 'none', borderRadius: '8px' }
				],
				{ duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }
			);
			from = null;
		};
		if (el.complete) go();
		else el.addEventListener('load', go, { once: true });
	});

	function keys(e: KeyboardEvent) {
		if (open === null) return;
		if (e.key === 'Escape') open = null;
		else if (e.key === 'ArrowRight') open = (open + 1) % images.length;
		else if (e.key === 'ArrowLeft') open = (open - 1 + images.length) % images.length;
	}
</script>

<svelte:window onkeydown={keys} />

<div class="media-wrap">
	{#if media.length === 1}
		{@render item(media[0], true)}
	{:else if media.length > 1}
		<div class={['grid', media.length === 3 && 'three', media.length === 2 && 'two']}>
			{#each shown as x, i (x.id)}
				<div class="cell">
					{@render item(x, false)}
					{#if i === 3 && media.length > 4}
						<span class="more" aria-hidden="true">+{media.length - 4}</span>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
	{#key burst}
		{#if burst}
			<span class="burst" aria-hidden="true"><Heart size={96} fill="currentColor" strokeWidth={0} /></span>
		{/if}
	{/key}
</div>

{#snippet item(x: Media, single: boolean)}
	{#if x.status === 'processing'}
		<div class="placeholder" style:aspect-ratio="{x.width}/{x.height}">{m.processing_video()}</div>
	{:else if x.status === 'failed'}
		<div class="placeholder">{m.video_failed()}</div>
	{:else if x.kind === 'video'}
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			src={mediaUrl(x.id)}
			poster={mediaUrl(x.id, 'poster')}
			controls
			preload="none"
			playsinline
			style:aspect-ratio="{x.width}/{x.height}"
			class={{ single }}
		></video>
	{:else}
		<button class="img" onclick={(e) => show(x, e)} ondblclick={like} aria-label={m.photo()}>
			<img
				src={mediaUrl(x.id)}
				alt=""
				loading="lazy"
				width={x.width}
				height={x.height}
				class={{ single, loaded: loaded[x.id] }}
				onload={() => (loaded[x.id] = true)}
				{@attach (n) => {
					if (n.complete) loaded[x.id] = true;
				}}
			>
		</button>
	{/if}
{/snippet}

{#if open !== null && images[open]}
	<div class="lightbox" role="dialog" aria-modal="true" aria-label={m.photo()} transition:fade={{ duration: 200 }}>
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="lb-bg" onclick={() => (open = null)}></div>
		<img bind:this={big} src={mediaUrl(images[open].id)} alt="">
		<button class="lb-btn close" aria-label={m.close()} onclick={() => (open = null)}><X size={22} /></button>
		{#if images.length > 1}
			<button
				class="lb-btn prev"
				aria-label={m.prev_photo()}
				onclick={() => (open = (open! - 1 + images.length) % images.length)}
			>
				<ChevronLeft size={26} />
			</button>
			<button class="lb-btn next" aria-label={m.next_photo()} onclick={() => (open = (open! + 1) % images.length)}>
				<ChevronRight size={26} />
			</button>
			<span class="count">{open + 1} / {images.length}</span>
		{/if}
	</div>
{/if}

<style>
	.media-wrap {
		position: relative;
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-auto-rows: 200px;
		gap: 4px;
		border-radius: var(--r-md);
		overflow: hidden;
	}
	.two {
		grid-auto-rows: 260px;
	}
	.three .cell:first-child {
		grid-row: span 2;
	}
	.cell {
		position: relative;
		overflow: hidden;
		background: var(--surface-2);
	}
	.img {
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: var(--surface-2);
		cursor: zoom-in;
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		filter: blur(8px);
		transition:
			opacity var(--t-slow) var(--ease-out),
			filter var(--t-slow) var(--ease-out);
	}
	img.loaded {
		opacity: 1;
		filter: none;
	}
	.cell img {
		transition:
			opacity var(--t-slow) var(--ease-out),
			filter var(--t-slow) var(--ease-out),
			transform 600ms var(--ease-out);
	}
	.cell:hover img {
		transform: scale(1.03);
	}
	img.single,
	video.single {
		height: auto;
		max-height: 560px;
		border-radius: var(--r-md);
	}
	.img:has(.single) {
		border-radius: var(--r-md);
		overflow: hidden;
	}
	video {
		width: 100%;
		height: 100%;
		background: #000;
		object-fit: contain;
	}
	.placeholder {
		display: grid;
		place-items: center;
		min-height: 200px;
		border-radius: var(--r-md);
		background: var(--surface-2);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.more {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(8 20 17 / 0.55);
		color: #fff;
		font-size: var(--fs-2xl);
		font-weight: 700;
		pointer-events: none;
	}
	.burst {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		color: #fff;
		filter: drop-shadow(0 6px 20px rgb(210 51 90 / 0.6));
		pointer-events: none;
		animation: burst 800ms var(--ease-out) forwards;
	}
	.burst :global(svg) {
		color: var(--lingon-500);
	}
	@keyframes burst {
		0% {
			opacity: 0;
			transform: scale(0.3);
		}
		25% {
			opacity: 1;
			transform: scale(1.15);
		}
		45% {
			transform: scale(0.95);
		}
		75% {
			opacity: 1;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.1) translateY(-20px);
		}
	}

	.lightbox {
		position: fixed;
		inset: 0;
		z-index: var(--z-toast);
		display: grid;
		place-items: center;
		padding: var(--s7);
	}
	.lb-bg {
		position: absolute;
		inset: 0;
		background: rgb(4 12 10 / 0.92);
		backdrop-filter: blur(6px);
	}
	.lightbox img {
		position: relative;
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 100%;
		border-radius: 8px;
		object-fit: contain;
		opacity: 1;
		filter: none;
	}
	.lb-btn {
		position: absolute;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.12);
		color: #fff;
		cursor: pointer;
		transition: background-color var(--t-fast);
	}
	.lb-btn:hover {
		background: rgb(255 255 255 / 0.24);
	}
	.close {
		top: var(--s4);
		right: var(--s4);
	}
	.prev {
		left: var(--s4);
	}
	.next {
		right: var(--s4);
	}
	.count {
		position: absolute;
		bottom: var(--s5);
		color: rgb(255 255 255 / 0.8);
		font-size: var(--fs-sm);
		font-variant-numeric: tabular-nums;
	}
</style>
