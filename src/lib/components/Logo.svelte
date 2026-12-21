<!-- The mark (two people, dots, joined by the line of a z) and the wordmark. Sizes with the surrounding font.
     `light` draws it white, for spruce fields. -->
<script lang="ts">
	let { light = false, mark = false }: { light?: boolean; mark?: boolean } = $props();
</script>

<span class={['logo', light && 'light']}>
	<svg viewBox="0 0 32 32" aria-hidden="true">
		<rect width="32" height="32" rx="9" class="tile" />
		<path d="M10 10H22L10 22H22" class="line" />
		<circle cx="10" cy="10" r="3.6" class="dot" />
		<circle cx="22" cy="22" r="3.6" class="dot" />
	</svg>
	{#if !mark}
		<span class="word">zencial</span>
	{/if}
</span>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 0.32em;
		color: var(--text);
		font-weight: 760;
		letter-spacing: -0.045em;
	}
	svg {
		flex: none;
		width: 1.2em;
		height: 1.2em;
		transition: transform var(--t-slow) var(--ease-spring);
	}
	:global(a:hover) > .logo svg {
		transform: rotate(-8deg) scale(1.06);
	}
	.word {
		margin-top: -0.06em;
	}
	.tile {
		fill: var(--brand);
	}
	.line {
		fill: none;
		stroke: var(--on-brand);
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--on-brand);
	}
	.light {
		color: #fff;
	}
	.light .tile {
		fill: #fff;
	}
	.light .line {
		stroke: var(--spruce-700);
	}
	.light .dot {
		fill: var(--spruce-700);
	}
</style>
