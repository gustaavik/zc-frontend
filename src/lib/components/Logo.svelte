<!-- The mark (two speech bubbles, one turned half round, that form a z) and the wordmark. Sizes with the surrounding font.
     `light` draws it white, for spruce fields. -->
<script lang="ts">
	let { light = false, mark = false }: { light?: boolean; mark?: boolean } = $props();
</script>

<span class={['logo', light && 'light']}>
	<svg viewBox="0 0 32 32" aria-hidden="true">
		<rect width="32" height="32" class="tile" />
		<path d="M6 6H26V12L16.8 18.4V12H6Z" class="bubble" />
		<path d="M26 26H6V20L15.2 13.6V20H26Z" class="reply" />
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
	.bubble {
		fill: var(--on-brand);
	}
	.reply {
		fill: var(--on-brand-2);
	}
	.light {
		color: #fff;
	}
	.light .tile {
		fill: #fff;
	}
	.light .bubble {
		fill: var(--spruce-700);
	}
	.light .reply {
		fill: var(--spruce-400);
	}
</style>
