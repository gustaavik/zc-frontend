<!-- The public homepage: zencial.net/ is rerouted here (hooks.ts). Screenshots are demo data, one per language in static/home. -->
<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
	import { APP_URL, SITE } from '#lib/site.ts';
	import { Button } from '#lib/ui/index.ts';
	import { page } from '$app/state';

	// On localhost the app is on the same host
	const app = $derived(page.url.hostname === SITE ? APP_URL : '');
	const shot = (name: string) => `/home/${name}.${getLocale()}.webp`;
</script>

<svelte:head>
	<title>{m.home_title()}</title>
	<meta name="description" content={m.home_lead()}>
	<link rel="canonical" href="https://{SITE}/">
	<meta property="og:type" content="website">
	<meta property="og:url" content="https://{SITE}/">
	<meta property="og:title" content={m.home_title()}>
	<meta property="og:description" content={m.home_lead()}>
	<meta property="og:image" content="https://{SITE}{shot('feed')}">
	<meta name="twitter:card" content="summary_large_image">
</svelte:head>

{#snippet picture(name: string, alt: string, width: number, height: number, focus: string, eager = false)}
	<img
		class="shot"
		src={shot(name)}
		{alt}
		{width}
		{height}
		loading={eager ? 'eager' : 'lazy'}
		style:object-position="{focus} 0"
	>
{/snippet}

<div class="hero spruce-field">
	<header class="wrap">
		<Logo light />
		<nav aria-label="Zencial">
			<button lang={getLocale() === 'da' ? 'en' : 'da'} onclick={() => setLocale(getLocale() === 'da' ? 'en' : 'da')}>
				{getLocale() === 'da' ? 'English' : 'Dansk'}
			</button>
			<a href="{app}/login">{m.login()}</a>
		</nav>
	</header>
	<div class="wrap pitch">
		<h1>{m.home_headline()}</h1>
		<p class="lead">{m.home_lead()}</p>
		<div class="actions">
			<Button variant="primary" href="{app}/signup">{m.signup()}</Button>
			<Button href="{app}/login">{m.login()}</Button>
		</div>
		<p class="note">{m.home_beta_note()}. <a href="#beta">{m.home_get_code()}</a></p>
	</div>
</div>

<main>
	<div class="wrap lift">{@render picture('feed', m.home_shot_feed(), 1280, 800, '45%', true)}</div>

	<section class="wrap row phone">
		<div>
			<h2>{m.home_feed_title()}</h2>
			<p>{m.home_feed_text()}</p>
		</div>
		{@render picture('phone', m.home_shot_phone(), 390, 760, '0%')}
	</section>

	<section class="wrap row">
		<div>
			<h2>{m.home_messages_title()}</h2>
			<p>{m.home_messages_text()}</p>
		</div>
		{@render picture('messages', m.home_shot_messages(), 1100, 700, '100%')}
	</section>

	<section class="wrap row flip">
		<div>
			<h2>{m.home_groups_title()}</h2>
			<p>{m.home_groups_text()}</p>
		</div>
		{@render picture('community', m.home_shot_community(), 1100, 700, '66%')}
	</section>

	<section class="wrap row">
		<div>
			<h2>{m.home_market_title()}</h2>
			<p>{m.home_market_text()}</p>
		</div>
		{@render picture('market', m.home_shot_market(), 1100, 700, '50%')}
	</section>

	<section class="data">
		<div class="wrap">
			<h2>{m.home_data_title()}</h2>
			<dl>
				<div>
					<dt>{m.home_data_ads()}</dt>
					<dd>{m.home_data_ads_text()}</dd>
				</div>
				<div>
					<dt>{m.hosted_eu()}</dt>
					<dd>{m.home_data_eu_text()}</dd>
				</div>
				<div>
					<dt>{m.home_data_cookies()}</dt>
					<dd>{m.home_data_cookies_text()}</dd>
				</div>
				<div>
					<dt>{m.home_data_yours()}</dt>
					<dd>{m.home_data_yours_text()}</dd>
				</div>
				<div>
					<dt>{m.open_source()}</dt>
					<dd>
						{m.home_data_source_text()}
						<a href="https://github.com/gustaavik/zc-frontend">web</a>,
						<a href="https://github.com/gustaavik/zc-backend">API</a>
					</dd>
				</div>
			</dl>
		</div>
	</section>

	<section class="wrap join" id="beta">
		<h2>{m.home_join_title()}</h2>
		<p>{m.home_join_text()}</p>
		<div class="actions">
			<Button variant="primary" href="{app}/signup">{m.signup()}</Button>
			<Button href="https://www.linkedin.com/in/gustavhaavik">{m.home_linkedin()}</Button>
		</div>
	</section>
</main>

<footer>
	<div class="wrap">
		<span>© Zencial</span>
		<a href="/privacy">{m.footer_privacy()}</a>
		<a href="/terms">{m.footer_terms()}</a>
		<a href="mailto:hej@zencial.net">{m.home_contact()}</a>
	</div>
</footer>

<style>
	.wrap {
		width: 100%;
		max-width: 1200px;
		margin: 0 auto;
		padding-inline: var(--s5);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 72px;
		font-size: 24px;
	}
	nav {
		display: flex;
		gap: var(--s2);
	}
	nav a,
	nav button {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--s3);
		border: 0;
		background: none;
		color: #fff;
		font: 550 var(--fs-sm) var(--font);
		text-decoration: none;
		cursor: pointer;
	}
	nav a:hover,
	nav button:hover {
		text-decoration: underline;
	}
	.hero :focus-visible {
		outline-color: #fff;
	}

	.pitch {
		padding-block: var(--s8) calc(var(--s8) * 4);
	}
	h1 {
		max-width: 18ch;
		font-size: clamp(34px, 5.4vw, 64px);
		line-height: 1.06;
	}
	.lead {
		max-width: 52ch;
		margin-top: var(--s5);
		color: rgb(255 255 255 / 0.85);
		font-size: var(--fs-lg);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s3);
		margin-top: var(--s6);
	}
	/* The brand colour disappears on the spruce field, so the buttons turn white there, in both themes */
	.hero .actions :global(.ui-btn) {
		border-color: rgb(255 255 255 / 0.4);
		background: none;
		color: #fff;
	}
	.hero .actions :global(.ui-btn:hover) {
		background: rgb(255 255 255 / 0.1);
	}
	.hero .actions :global(.ui-btn.primary) {
		border-color: #fff;
		background: #fff;
		color: var(--spruce-800);
	}
	.hero .actions :global(.ui-btn.primary:hover) {
		background: var(--spruce-100);
	}
	.note {
		margin-top: var(--s4);
		color: rgb(255 255 255 / 0.75);
		font-size: var(--fs-sm);
	}

	.shot {
		width: 100%;
		height: auto;
		border: 1px solid var(--border);
		background: var(--surface);
	}
	/* The first screenshot starts on the hero and ends below it */
	.lift {
		margin-top: calc(var(--s8) * -3);
	}
	.lift .shot {
		box-shadow: var(--shadow-pop);
	}

	.row {
		display: grid;
		gap: var(--s6);
		margin-top: calc(var(--s8) * 2);
	}
	h2 {
		max-width: 22ch;
		font-size: clamp(26px, 3vw, 36px);
		line-height: 1.15;
	}
	section p {
		max-width: 56ch;
		margin-top: var(--s4);
		color: var(--text-2);
	}
	.phone .shot {
		max-width: 340px;
		margin-inline: auto;
	}

	.data {
		margin-top: calc(var(--s8) * 2);
		padding-block: calc(var(--s8) * 1.5);
		border-block: 1px solid var(--border);
		background: var(--surface);
	}
	dl {
		margin: var(--s6) 0 0;
	}
	dl div {
		display: grid;
		gap: var(--s1);
		padding: var(--s4) 0;
		border-top: 1px solid var(--border);
	}
	dt {
		font-weight: 650;
	}
	dd {
		margin: 0;
		color: var(--text-2);
	}

	.join {
		padding-block: calc(var(--s8) * 2);
	}
	footer {
		border-top: 1px solid var(--border);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	footer .wrap {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--s5);
		padding-block: var(--s4);
	}
	footer a {
		padding-block: var(--s3);
		text-decoration: none;
	}
	footer a:hover {
		color: var(--text);
		text-decoration: underline;
	}

	/* Whole desktop screens are unreadable on a phone, so show only the part that matters (`focus`) */
	@media (max-width: 599px) {
		main > :not(.phone) .shot,
		main > .row:not(.phone) > .shot {
			aspect-ratio: 4 / 5;
			object-fit: cover;
		}
	}
	@media (min-width: 900px) {
		.wrap {
			padding-inline: var(--s7);
		}
		.row {
			grid-template-columns: 1fr 2fr;
			align-items: center;
			gap: calc(var(--s8) * 1.5);
		}
		.row.flip {
			grid-template-columns: 2fr 1fr;
		}
		.flip .shot {
			order: -1;
		}
		.row.phone {
			grid-template-columns: 1fr 1fr;
		}
		dl div {
			grid-template-columns: 1fr 2fr;
		}
	}
</style>
