<script lang="ts">
	import { BadgeCheck } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	let { size = 15 }: { size?: number } = $props();
</script>

<span class="v" title={m.verified()}><BadgeCheck {size} aria-label={m.verified()} /></span>

<style>
	.v {
		display: inline-flex;
		vertical-align: -2px;
		color: var(--accent);
	}
</style>
