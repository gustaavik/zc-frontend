<script lang="ts">
	import { BadgeCheck } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	let { size = 16 }: { size?: number } = $props();
</script>

<span class="v" title={m.verified()}><BadgeCheck {size} aria-label={m.verified()} /></span>

<style>
	.v {
		display: inline-flex;
		flex: none;
		color: var(--brand);
		vertical-align: -0.15em;
	}
</style>
