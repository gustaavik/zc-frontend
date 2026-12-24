<!-- The mark (two speech bubbles, one turned half round; the z between them ends in two network nodes) and the wordmark. Sizes with the surrounding font.
     `light` draws it white, for spruce fields. -->
<script lang="ts">
	let { light = false, mark = false }: { light?: boolean; mark?: boolean } = $props();
</script>

<span class={['logo', light && 'light']}>
	<svg viewBox="0 0 32 32" aria-hidden="true">
		<path
			d="M2.6 1.5H15.9A13.5 13.5 0 0 1 29.4 15V16.51A5.4 5.4 0 0 0 22.71 20.2H14.42L24.02 8.8H9.29A5.4 5.4 0 0 0 2.6 5.11Z"
			class="bubble"
		/>
		<path
			d="M29.4 30.5H16.1A13.5 13.5 0 0 1 2.6 17V15.49A5.4 5.4 0 0 0 9.29 11.8H17.58L7.98 23.2H22.71A5.4 5.4 0 0 0 29.4 26.89Z"
			class="reply"
		/>
		<circle cx="4.1" cy="10.3" r="3.5" class="reply" />
		<circle cx="27.9" cy="21.7" r="3.5" class="bubble" />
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
	.bubble {
		fill: var(--brand);
	}
	.reply {
		fill: var(--brand-2);
	}
	.light {
		color: #fff;
	}
	.light .bubble {
		fill: #fff;
	}
	.light .reply {
		fill: var(--spruce-300);
	}
</style>
