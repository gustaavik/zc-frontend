<!-- Photos and videos of a post. 1 fills the width; more make a swipeable carousel (native scroll snapping) whose shape is
     set by the first item. A photo opens in a lightbox that grows out of its thumbnail;
     arrows step through, Escape closes. `ondoubletap` (a double click or tap on a photo) is how a post gets liked from its media. -->
<script lang="ts">
	import { mediaUrl } from '#lib/api.ts';
	import { feedRatio } from '#lib/crop.ts';
	import { fade, reduced } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Media } from '#lib/types.ts';
	import { ChevronLeft, ChevronRight, Heart, X } from '@lucide/svelte';

	let { media, ondoubletap }: { media: Media[]; ondoubletap?: () => void } = $props();
	const ratio = $derived(feedRatio(media[0]?.width / media[0]?.height));
	let strip = $state<HTMLDivElement>();
	let at = $state(0); // slide in view
	function go(i: number) {
		strip?.scrollTo({ left: i * strip.clientWidth, behavior: reduced() ? 'instant' : 'smooth' });
	}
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

	// Freeze the page behind the lightbox; the gutter keeps the layout from jumping when the scrollbar goes
	$effect(() => {
		if (open === null) return;
		const s = document.documentElement.style;
		s.overflow = 'hidden';
		s.scrollbarGutter = 'stable';
		return () => {
			s.overflow = '';
			s.scrollbarGutter = '';
		};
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
		<div class="carousel" style:aspect-ratio={ratio}>
			<div
				class="strip"
				bind:this={strip}
				onscroll={() => strip && (at = Math.round(strip.scrollLeft / strip.clientWidth))}
			>
				{#each media as x, i (x.id)}
					<div class="slide" aria-label={m.media_n({ n: i + 1, total: media.length })} role="group">
						{@render item(x, false)}
					</div>
				{/each}
			</div>
			{#if at > 0}
				<button class="nav prev-s" aria-label={m.prev_item()} onclick={() => go(at - 1)}>
					<ChevronLeft size={20} />
				</button>
			{/if}
			{#if at < media.length - 1}
				<button class="nav next-s" aria-label={m.next_item()} onclick={() => go(at + 1)}>
					<ChevronRight size={20} />
				</button>
			{/if}
			<span class="pos" aria-hidden="true">{at + 1} / {media.length}</span>
		</div>
		<div class="dots" aria-hidden="true">
			{#each media as x, i (x.id)}
				<span class={{ on: i === at }}></span>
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
				style:aspect-ratio={single ? Math.max(0.8, x.width / x.height || 1) : undefined}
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
	<!-- A modal <dialog> sits in the top layer, above the header; main's view-transition-name traps any z-index below it -->
	<dialog
		class="lightbox"
		aria-label={m.photo()}
		transition:fade={{ duration: 200 }}
		{@attach (n) => n.showModal()}
		oncancel={(e) => e.preventDefault()}
	>
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="lb-bg" onclick={() => (open = null)}></div>
		<img
			bind:this={big}
			src={mediaUrl(images[open].id)}
			alt=""
			width={images[open].width}
			height={images[open].height}
			style:--ar={images[open].width / images[open].height}
		>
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
	</dialog>
{/if}

<style>
	.media-wrap {
		position: relative;
	}
	.carousel {
		position: relative;
		width: 100%;
		border-radius: var(--r-md);
		overflow: hidden;
		background: var(--surface-2);
	}
	.strip {
		display: flex;
		height: 100%;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
	}
	.slide {
		flex: 0 0 100%;
		height: 100%;
		scroll-snap-align: start;
		scroll-snap-stop: always;
	}
	.slide .placeholder {
		height: 100%;
		border-radius: 0;
	}
	.nav {
		position: absolute;
		top: 50%;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.85);
		color: #111;
		transform: translateY(-50%);
		cursor: pointer;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.25);
	}
	.prev-s {
		left: var(--s2);
	}
	.next-s {
		right: var(--s2);
	}
	@media (hover: none) {
		.nav {
			display: none; /* swipe instead */
		}
	}
	.pos {
		position: absolute;
		top: var(--s2);
		right: var(--s2);
		padding: 2px 8px;
		border-radius: var(--r-pill);
		background: rgb(0 0 0 / 0.55);
		color: #fff;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
	.dots {
		display: flex;
		justify-content: center;
		gap: 4px;
		padding-top: var(--s2);
	}
	.dots span {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--border);
		transition: background-color var(--t-fast);
	}
	.dots .on {
		background: var(--brand);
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
	img.single,
	video.single {
		height: auto;
		border-radius: var(--r-md);
	}
	video.single {
		max-height: 560px;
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
		display: grid;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		border: 0;
		background: none;
		/* a definite cell, so the photo's max-height: 100% means the screen and not its own height */
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		place-items: center;
		padding: var(--s2);
	}
	.lightbox::backdrop {
		background: none;
	}
	.lb-bg {
		position: absolute;
		inset: 0;
		background: rgb(4 12 10 / 0.92);
		backdrop-filter: blur(6px);
	}
	.lightbox img {
		position: relative;
		/* as big as fits, small photos included; --ar unset (no dimensions) falls back to natural size */
		width: min(100%, calc((100dvh - 2 * var(--s2)) * var(--ar)));
		height: auto;
		max-width: 100%;
		max-height: 100%;
		border-radius: 0;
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
