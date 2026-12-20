<script lang="ts">
	import { mediaUrl } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Media } from '#lib/types.ts';

	let { media }: { media: Media[] } = $props();
	let open = $state<Media | null>(null);
	const shown = $derived(media.slice(0, 4));
</script>

{#if media.length === 1}
	{@render item(media[0], true)}
{:else if media.length > 1}
	<div class={['grid', media.length === 3 && 'three']}>
		{#each shown as item_, i (item_.id)}
			<div class="cell">
				{@render item(item_, false)}
				{#if i === 3 && media.length > 4}
					<button class="more" onclick={() => (open = media[4])}>+{media.length - 4}</button>
				{/if}
			</div>
		{/each}
	</div>
{/if}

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
		<button class="img" onclick={() => (open = x)}>
			<img src={mediaUrl(x.id)} alt="" loading="lazy" width={x.width} height={x.height} class={{ single }}>
		</button>
	{/if}
{/snippet}

{#if open}
	<div
		class="lightbox"
		role="dialog"
		aria-modal="true"
		tabindex="-1"
		onclick={() => (open = null)}
		onkeydown={(e) => e.key === 'Escape' && (open = null)}
	>
		<img src={mediaUrl(open.id)} alt="">
	</div>
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--s2);
	}
	.grid.three .cell:first-child {
		grid-row: span 2;
	}
	.cell {
		position: relative;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: var(--r-sm);
		background: var(--sunk);
	}
	.three .cell:first-child {
		aspect-ratio: auto;
	}
	.cell :global(img),
	.cell video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.img {
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
	}
	.single {
		width: 100%;
		max-height: 560px;
		border-radius: var(--r-sm);
		object-fit: contain;
		background: var(--sunk);
	}
	video {
		width: 100%;
		border-radius: var(--r-sm);
		background: #000;
	}
	.more {
		position: absolute;
		inset: 0;
		border: 0;
		background: rgb(0 0 0 / 0.45);
		color: #fff;
		font: 600 28px var(--sans);
		cursor: pointer;
	}
	.placeholder {
		display: grid;
		place-items: center;
		min-height: 160px;
		width: 100%;
		background: var(--sunk);
		color: var(--muted);
		font-size: 14px;
	}
	.lightbox {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: var(--s5);
		background: rgb(10 9 8 / 0.9);
		cursor: zoom-out;
	}
	.lightbox img {
		max-height: 100%;
		object-fit: contain;
	}
</style>
