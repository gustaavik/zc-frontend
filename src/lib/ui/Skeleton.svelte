<!-- A placeholder block that shimmers. Give it the size of what's coming so nothing jumps when it arrives. -->
<script lang="ts">
	let {
		w = '100%',
		h = '14px',
		r = 'var(--r-xs)',
		circle = false
	}: { w?: string; h?: string; r?: string; circle?: boolean } = $props();
</script>

<span
	class="ui-skel"
	style:width={circle ? h : w}
	style:height={h}
	style:border-radius={circle ? '50%' : r}
	aria-hidden="true"
></span>

<style>
	.ui-skel {
		position: relative;
		display: block;
		flex: none;
		overflow: hidden;
		background: var(--surface-2);
	}
	.ui-skel::after {
		content: "";
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--surface) 70%, transparent), transparent);
		transform: translateX(-100%);
		animation: shimmer 1.4s var(--ease-in-out) infinite;
	}
</style>
