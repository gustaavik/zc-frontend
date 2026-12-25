<script lang="ts">
	import LegalPage from '#lib/components/LegalPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
</script>

<!-- Google Play requires these published standards for social apps. Draft: have a lawyer review before launch. -->
<LegalPage title={m.child_safety_title()}>
	{#if getLocale() === 'da'}
		<p>
			Zencial tolererer ikke seksuelt misbrug eller udnyttelse af børn (CSAE). Det gælder hele Zencial, både hjemmesiden
			og appen, og også private beskeder.
		</p>
		<h2>Forbudt på Zencial</h2>
		<ul>
			<li>
				Billeder, video, tekst eller andet, der viser eller beskriver seksuelt misbrug af børn, også når det er tegnet
				eller lavet med AI.
			</li>
			<li>At seksualisere børn, eller kontakte dem for at få seksuelt indhold eller aftale et møde (grooming).</li>
			<li>At true eller presse et barn med billeder.</li>
			<li>At dele, sælge, efterspørge eller linke til den slags materiale.</li>
		</ul>
		<p>Man skal være mindst 15 år for at have en konto.</p>
		<h2>Sådan anmelder du</h2>
		<p>
			Brug anmeld-knappen på opslaget, kommentaren, beskeden, annoncen, begivenheden, fællesskabet eller profilen. Du
			kan også skrive til <a href="mailto:legal@zencial.net">legal@zencial.net</a>, uden at have en konto. Send et link,
			og vedhæft aldrig selve materialet.
		</p>
		<p>Er et barn i fare lige nu, så ring 112.</p>
		<h2>Hvad vi gør</h2>
		<p>
			Et menneske gennemgår hver anmeldelse. Vi fjerner materiale med seksuelt misbrug af børn, lukker kontoen bag og
			anmelder det til politiet. Private beskeder er end-to-end-krypterede, så vi kan ikke læse dem, heller ikke når de
			bliver anmeldt. Skriv derfor i anmeldelsen, hvad der stod eller blev vist.
		</p>
		<h2>Kontakt</h2>
		<p>
			Spørgsmål om børns sikkerhed på Zencial, også fra myndigheder:
			<a href="mailto:legal@zencial.net">legal@zencial.net</a>, på dansk eller engelsk.
		</p>
	{:else}
		<p>
			Zencial does not tolerate child sexual abuse or exploitation (CSAE). This covers all of Zencial, the website and
			the app, including private messages.
		</p>
		<h2>Not allowed on Zencial</h2>
		<ul>
			<li>
				Images, video, text or anything else that shows or describes child sexual abuse, including drawings and
				AI-generated material.
			</li>
			<li>Sexualising children, or contacting them to get sexual content or arrange a meeting (grooming).</li>
			<li>Threatening or pressuring a child with images.</li>
			<li>Sharing, selling, asking for or linking to such material.</li>
		</ul>
		<p>You must be at least 15 to have an account.</p>
		<h2>How to report</h2>
		<p>
			Use the report button on the post, comment, message, listing, event, community or profile. You can also write to
			<a href="mailto:legal@zencial.net">legal@zencial.net</a> without an account. Send a link, and never attach the
			material itself.
		</p>
		<p>If a child is in danger right now, call 112.</p>
		<h2>What we do</h2>
		<p>
			A person reviews every report. We remove child sexual abuse material, close the account behind it and report it to
			the police. Private messages are end-to-end encrypted, so we can't read them, even when they are reported.
			Describe in the report what was written or shown.
		</p>
		<h2>Contact</h2>
		<p>
			Questions about child safety on Zencial, including from authorities:
			<a href="mailto:legal@zencial.net">legal@zencial.net</a>, in Danish or English.
		</p>
	{/if}
</LegalPage>
