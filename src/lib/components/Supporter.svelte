<script lang="ts">
	import { Heart } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	let { size = 16 }: { size?: number } = $props();
</script>

<span class="s" title={m.supporter()}><Heart size={size * 0.85} fill="currentColor" aria-label={m.supporter()} /></span>

<style>
	.s {
		display: inline-flex;
		flex: none;
		color: var(--heather);
		vertical-align: -0.1em;
	}
</style>
