<script lang="ts">
	import { mediaUrl } from '#lib/api.ts';
	import type { UserRef } from '#lib/types.ts';

	let { user, size = 40 }: { user: Pick<UserRef, 'display_name' | 'avatar_id'>; size?: number } = $props();

	// Initials on a muted tone picked from the name, so the same person always gets the same colour.
	const tones = ['#d9c9b0', '#c7d1c0', '#cfc3d4', '#d6c0b8', '#bfcbd3', '#d4cdb6'];
	const tone = $derived(tones[[...user.display_name].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length]);
	const initials = $derived(
		user.display_name
			.split(/\s+/)
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase()
	);
</script>

{#if user.avatar_id}
	<img
		class="av"
		src={mediaUrl(user.avatar_id)}
		alt=""
		width={size}
		height={size}
		style:--size="{size}px"
		loading="lazy"
	>
{:else}
	<span class="av" style:--size="{size}px" style:background={tone} aria-hidden="true">{initials}</span>
{/if}

<style>
	.av {
		flex: none;
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		object-fit: cover;
		display: inline-grid;
		place-items: center;
		color: #2b2721;
		font: 600 calc(var(--size) * 0.38) / 1 var(--sans);
	}
</style>
