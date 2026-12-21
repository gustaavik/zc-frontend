<script lang="ts">
	import { Lock, MapPin, ShieldCheck } from '@lucide/svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<div class="auth">
	<section class="intro spruce-field">
		<a class="mark" href="/" aria-label="Zencial"><Logo light /></a>
		<div class="copy">
			<p class="pitch">{m.tagline()}</p>
			<ul class="facts">
				<li><MapPin size={16} /> {m.hosted_eu()}</li>
				<li><Lock size={16} /> {m.e2e_badge()}</li>
				<li><ShieldCheck size={16} /> {m.open_source()}</li>
			</ul>
		</div>
		<p class="fine">
			{m.cookie_note()}<br>
			<a href="/privacy">{m.footer_privacy()}</a> · <a href="/terms">{m.footer_terms()}</a> ·
			<a href="https://github.com/gustaavik/zc-frontend">web</a> ·
			<a href="https://github.com/gustaavik/zc-backend">API</a>
		</p>
	</section>
	<section class="form">
		<div class="box">{@render children()}</div>
		<div class="lang" role="group" aria-label="Language">
			<button class={{ on: getLocale() === 'da' }} aria-pressed={getLocale() === 'da'} onclick={() => setLocale('da')}>
				Dansk
			</button>
			<button class={{ on: getLocale() === 'en' }} aria-pressed={getLocale() === 'en'} onclick={() => setLocale('en')}>
				English
			</button>
		</div>
	</section>
</div>

<style>
	.auth {
		display: grid;
		min-height: 100dvh;
		grid-template-rows: auto 1fr;
	}
	.intro {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--s5);
		padding: var(--s6) var(--s5) var(--s7);
		overflow: hidden;
	}
	.mark {
		align-self: flex-start;
		font-size: 26px;
		text-decoration: none;
	}
	.pitch {
		max-width: 20ch;
		font-size: var(--fs-xl);
		font-weight: 680;
		line-height: 1.2;
		letter-spacing: -0.025em;
		animation: rise 700ms var(--ease-out) 100ms both;
	}
	.facts {
		display: none;
	}
	.fine {
		display: none;
	}
	.form {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--s4);
		margin-top: calc(var(--s5) * -1);
		padding: 0 var(--s3) var(--s6);
	}
	.box {
		width: 100%;
		max-width: 420px;
		padding: var(--s6);
		border: 1px solid var(--border);
		border-radius: var(--r-lg);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		animation: rise var(--t-slow) var(--ease-out);
	}
	.box :global(form),
	.box :global(.flow) {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.box :global(h1) {
		font-size: var(--fs-2xl);
	}
	.box :global(.sub) {
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.box :global(.links) {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--s2);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.box :global(.links a) {
		color: var(--brand);
		font-weight: 600;
	}
	.lang {
		display: flex;
		gap: 2px;
		padding: 4px;
		border-radius: var(--r-pill);
		background: var(--surface-2);
	}
	.lang button {
		height: 32px;
		padding: 0 var(--s4);
		border: 0;
		border-radius: var(--r-pill);
		background: none;
		color: var(--text-3);
		font: 600 var(--fs-xs) var(--font);
		cursor: pointer;
		transition:
			background-color var(--t-base) var(--ease-out),
			color var(--t-base) var(--ease-out);
	}
	.lang .on {
		background: var(--surface);
		color: var(--text);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
	}

	@media (min-width: 900px) {
		.auth {
			grid-template-columns: 1.1fr 1fr;
			grid-template-rows: none;
		}
		.intro {
			position: sticky;
			top: 0;
			justify-content: space-between;
			height: 100dvh;
			padding: var(--s7) 7vw;
		}
		.mark {
			font-size: 32px;
		}
		.pitch {
			font-size: clamp(32px, 3.4vw, 48px);
			line-height: 1.1;
		}
		.facts {
			display: flex;
			flex-direction: column;
			gap: var(--s3);
			margin-top: var(--s6);
			color: rgb(255 255 255 / 0.85);
		}
		.facts li {
			display: flex;
			align-items: center;
			gap: var(--s3);
			animation: rise 600ms var(--ease-out) both;
		}
		.facts li:nth-child(1) {
			animation-delay: 300ms;
		}
		.facts li:nth-child(2) {
			animation-delay: 380ms;
		}
		.facts li:nth-child(3) {
			animation-delay: 460ms;
		}
		.fine {
			display: block;
			max-width: 48ch;
			color: rgb(255 255 255 / 0.65);
			font-size: 12px;
			line-height: 1.7;
		}
		.fine a {
			color: #fff;
		}
		.form {
			justify-content: center;
			margin: 0;
			padding: var(--s7);
		}
		.box {
			box-shadow: none;
			border: 0;
			background: none;
			padding: 0;
		}
	}
</style>
