<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<div class="auth">
	<section class="intro">
		<a class="mark" href="/" aria-label="Zencial"><Logo /></a>
		<p class="pitch">{m.tagline()}</p>
		<p class="small muted">{m.hosted_eu()} · {m.cookie_note()}<br>
			{m.open_source()}: <a href="https://github.com/gustaavik/zc-frontend">web</a> · <a href="https://github.com/gustaavik/zc-backend">API</a>
		</p>
	</section>
	<section class="form">
		<div class="card pad box">{@render children()}</div>
		<div class="lang small">
			<button class={{ on: getLocale() === 'da' }} onclick={() => setLocale('da')}>Dansk</button>
			<button class={{ on: getLocale() === 'en' }} onclick={() => setLocale('en')}>English</button>
		</div>
	</section>
</div>

<style>
	.auth {
		display: grid;
		min-height: 100dvh;
		grid-template-columns: 1fr;
	}
	.intro {
		display: flex;
		flex-direction: column;
		justify-content: end;
		gap: var(--s4);
		padding: var(--s6) var(--s5) var(--s5);
	}
	.mark {
		font: 600 40px / 1 var(--serif);
		letter-spacing: -0.03em;
		text-decoration: none;
		color: var(--accent);
	}
	.pitch {
		max-width: 22ch;
		font: 400 26px / 1.25 var(--serif);
	}
	.form {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		gap: var(--s4);
		padding: var(--s5);
	}
	.box {
		width: 100%;
		max-width: 400px;
		padding: var(--s5);
	}
	.lang button {
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		cursor: pointer;
	}
	.lang .on {
		color: var(--ink);
		font-weight: 600;
	}
	@media (min-width: 900px) {
		.auth {
			grid-template-columns: 1.1fr 1fr;
		}
		.intro {
			justify-content: center;
			padding: var(--s7) 8vw;
			border-right: 1px solid var(--line);
		}
		.mark {
			font-size: 64px;
		}
		.pitch {
			font-size: 36px;
		}
	}
</style>
