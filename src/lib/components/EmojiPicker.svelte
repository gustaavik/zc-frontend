<script lang="ts">
	// The emoji data is bundled as our own asset, so opening the picker calls no third-party CDN.
	import daData from 'emoji-picker-element-data/da/cldr/data.json?url';
	import enData from 'emoji-picker-element-data/en/cldr/data.json?url';
	import { onMount } from 'svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let { onpick }: { onpick: (emoji: string) => void } = $props();
	let host: HTMLElement;

	// The picker's own labels; it ships no Danish, and its search uses the Danish emoji names from daData.
	const da = {
		categoriesLabel: 'Kategorier',
		emojiUnsupportedMessage: 'Din browser understøtter ikke farve-emojis.',
		favoritesLabel: 'Favoritter',
		loadingMessage: 'Indlæser…',
		networkErrorMessage: 'Kunne ikke hente emojis.',
		regionLabel: 'Vælg emoji',
		searchDescription: 'Når der er søgeresultater, brug pil op eller ned for at vælge og Enter for at bruge.',
		searchLabel: 'Søg',
		searchResultsLabel: 'Søgeresultater',
		skinToneDescription: 'Når den er åben, brug pil op eller ned for at vælge og Enter for at bruge.',
		skinToneLabel: 'Vælg hudfarve (nu {skinTone})',
		skinTonesLabel: 'Hudfarver',
		skinTones: ['Standard', 'Lys', 'Mellemlys', 'Mellem', 'Mellemmørk', 'Mørk'],
		categories: {
			custom: 'Egne',
			'smileys-emotion': 'Smileys og følelser',
			'people-body': 'Mennesker og krop',
			'animals-nature': 'Dyr og natur',
			'food-drink': 'Mad og drikke',
			'travel-places': 'Rejser og steder',
			activities: 'Aktiviteter',
			objects: 'Ting',
			symbols: 'Symboler',
			flags: 'Flag'
		}
	};

	onMount(() => {
		let el: HTMLElement | undefined;
		let gone = false;
		import('emoji-picker-element').then(({ Picker }) => {
			if (gone) return;
			const isDa = getLocale() === 'da';
			const picker = new Picker({
				locale: getLocale(),
				dataSource: isDa ? daData : enData,
				...(isDa && { i18n: da }) // an undefined i18n would replace the picker's English labels
			});
			picker.addEventListener('emoji-click', (e) => e.detail.unicode && onpick(e.detail.unicode));
			host.append(picker);
			el = picker;
			host.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
			requestAnimationFrame(() => picker.shadowRoot?.querySelector('input')?.focus());
		});
		return () => {
			gone = true;
			el?.remove();
		};
	});
</script>

<div class="picker" bind:this={host}></div>

<style>
	.picker :global(emoji-picker) {
		--background: var(--surface);
		--border-color: var(--border);
		--border-radius: 0;
		--button-active-background: var(--surface-2);
		--button-hover-background: var(--surface-2);
		--indicator-color: var(--brand);
		--input-border-color: var(--border);
		--input-border-radius: 0;
		--input-font-color: var(--text);
		--input-placeholder-color: var(--text-3);
		--outline-color: var(--brand);
		--category-font-color: var(--text);
		--num-columns: 8;
		width: min(100%, 352px);
		height: 320px;
		box-shadow: var(--shadow-pop);
	}
</style>
