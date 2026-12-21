<!-- A round picture, or initials on a tone picked from the name so the same person always gets the same colour. -->
<script lang="ts">
	import { mediaUrl } from '#lib/api.ts';
	import type { UserRef } from '#lib/types.ts';

	let {
		user,
		size = 40,
		ring = false,
		vt = false
	}: {
		user: Pick<UserRef, 'display_name' | 'avatar_id'> & { id?: string };
		size?: number;
		ring?: boolean;
		vt?: boolean;
	} = $props();

	// Palette tints: spruce mist, lichen, lingon blush, birch, cloudberry, fjord
	const tones = [
		['#cfe8de', '#0b4136'],
		['#dde6c8', '#34421a'],
		['#f6d4dc', '#6b1a30'],
		['#ece4d3', '#4a3c22'],
		['#f8dfbf', '#5c3a0c'],
		['#d3e2ec', '#1c3a4f']
	];
	const tone = $derived(tones[[...user.display_name].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length]);
	const initials = $derived(
		user.display_name
			.split(/\s+/)
			.slice(0, 2)
			.map((w) => w[0] ?? '')
			.join('')
			.toUpperCase()
	);
	let loaded = $state(false);
</script>

<span
	class={['ui-av', ring && 'ring']}
	style:--size="{size}px"
	style:background={user.avatar_id ? undefined : tone[0]}
	style:color={tone[1]}
	style:view-transition-name={vt && user.id ? `av-${user.id}` : undefined}
>
	{#if user.avatar_id}
		<img
			src={mediaUrl(user.avatar_id)}
			alt=""
			width={size}
			height={size}
			loading="lazy"
			class={{ loaded }}
			onload={() => (loaded = true)}
			{@attach (n) => {
				if (n.complete) loaded = true; // already loaded before hydration: onload won't fire again
			}}
		>
	{:else}
		<span aria-hidden="true">{initials}</span>
	{/if}
</span>

<style>
	.ui-av {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--size);
		height: var(--size);
		overflow: hidden;
		border-radius: 50%;
		background: var(--surface-2);
		font: 650 calc(var(--size) * 0.38) / 1 var(--font);
		letter-spacing: -0.02em;
	}
	.ring {
		box-shadow: 0 0 0 4px var(--surface);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		transition: opacity var(--t-base) var(--ease-out);
	}
	img.loaded {
		opacity: 1;
	}
</style>
