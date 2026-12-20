<!-- The mark (two people, dots, joined by the line of a z) and the wordmark. Sizes with the surrounding font. -->
<span class="logo">
	<svg viewBox="0 0 32 32" aria-hidden="true">
		<rect width="32" height="32" rx="8" class="tile" />
		<path d="M10 10H22L10 22H22" class="line" />
		<circle cx="10" cy="10" r="3.6" class="dot" />
		<circle cx="22" cy="22" r="3.6" class="dot" />
	</svg>
	zencial
</span>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		color: var(--ink);
	}
	svg {
		flex: none;
		width: 1.1em;
		height: 1.1em;
	}
	.tile {
		fill: var(--accent);
	}
	.line {
		fill: none;
		stroke: var(--on-accent);
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--on-accent);
	}
</style>
