<script lang="ts">
	import { ImageOff } from '@lucide/svelte';
	import { mediaUrl } from '#lib/api.ts';
	import { statusLabel } from '#lib/categories.ts';
	import { price } from '#lib/format.ts';
	import type { Listing } from '#lib/types.ts';

	let { l }: { l: Listing } = $props();
	let loaded = $state(false);
</script>

<a class="lc" href="/marketplace/{l.id}">
	<div class="img">
		{#if l.media[0]}
			<img
				src={mediaUrl(l.media[0].id)}
				alt=""
				loading="lazy"
				class={{ loaded }}
				onload={() => (loaded = true)}
				{@attach (n) => {
					if (n.complete) loaded = true;
				}}
			>
		{:else}
			<ImageOff size={28} strokeWidth={1.5} aria-hidden="true" />
		{/if}
		{#if l.status !== 'active'}
			<span class="status {l.status}">{statusLabel(l.status)}</span>
		{/if}
	</div>
	<div class="body">
		<strong class="price">{price(l.price_minor, l.currency)}</strong>
		<span class="title">{l.title}</span>
		{#if l.location}
			<span class="loc">{l.location}</span>
		{/if}
	</div>
</a>

<style>
	.lc {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
		text-decoration: none;
		transition:
			border-color var(--t-base) var(--ease-out),
			transform var(--t-base) var(--ease-out);
	}
	.lc:hover {
		border-color: var(--border-strong);
		transform: translateY(-2px);
	}
	.img {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		overflow: hidden;
		background: var(--surface-2);
		color: var(--text-3);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		transition:
			opacity var(--t-slow) var(--ease-out),
			transform 600ms var(--ease-out);
	}
	img.loaded {
		opacity: 1;
	}
	.lc:hover img {
		transform: scale(1.04);
	}
	.status {
		position: absolute;
		top: var(--s2);
		left: var(--s2);
		padding: 4px 10px;
		border-radius: var(--r-pill);
		background: var(--text);
		color: var(--surface);
		font-size: 12px;
		font-weight: 650;
	}
	.status.reserved {
		background: var(--heather);
		color: #fff;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 1px;
		padding: var(--s3) var(--s4) var(--s4);
	}
	.price {
		font-size: var(--fs-lg);
		font-weight: 740;
		letter-spacing: -0.02em;
	}
	.title,
	.loc {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title {
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.loc {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
</style>
