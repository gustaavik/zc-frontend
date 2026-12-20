<script lang="ts">
	import { ImageOff } from '@lucide/svelte';
	import { mediaUrl } from '#lib/api.ts';
	import { statusLabel } from '#lib/categories.ts';
	import { price } from '#lib/format.ts';
	import type { Listing } from '#lib/types.ts';

	let { l }: { l: Listing } = $props();
</script>

<a class="lc" href="/marketplace/{l.id}">
	<div class="img">
		{#if l.media[0]}
			<img src={mediaUrl(l.media[0].id)} alt="" loading="lazy">
		{:else}
			<ImageOff size={24} strokeWidth={1.5} aria-hidden="true" />
		{/if}
		{#if l.status !== 'active'}
			<span class="status">{statusLabel(l.status)}</span>
		{/if}
	</div>
	<strong class="price">{price(l.price_minor, l.currency)}</strong>
	<span class="title">{l.title}</span>
	{#if l.location}
		<span class="small muted">{l.location}</span>
	{/if}
</a>

<style>
	.lc {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		text-decoration: none;
	}
	.img {
		position: relative;
		aspect-ratio: 1;
		margin-bottom: var(--s2);
		border-radius: var(--r);
		background: var(--sunk);
		overflow: hidden;
		display: grid;
		place-items: center;
		color: var(--muted);
	}
	.img img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.lc:hover .title {
		text-decoration: underline;
	}
	.status {
		position: absolute;
		top: var(--s2);
		left: var(--s2);
		padding: 2px 8px;
		border-radius: var(--r-sm);
		background: var(--ink);
		color: var(--paper);
		font-size: 12px;
		font-weight: 600;
	}
	.price {
		font: 500 18px var(--serif);
	}
	.title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
