<script lang="ts">
	import LegalPage from '#lib/components/LegalPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
</script>

<!-- Draft: have a lawyer review before launch. Fill in the marked company details. -->
<LegalPage title={m.privacy_title()}>
	{#if getLocale() === 'da'}
		<p>
			Dataansvarlig: <span class="todo">[Virksomhedsnavn, CVR-nr., adresse]</span>. Kontakt:
			<span class="todo">[privacy@zencial.net]</span>.
		</p>
		<h2>Hvad vi gemmer</h2>
		<ul>
			<li>Konto: e-mail, brugernavn, navn, adgangskode (krypteret med argon2id) og sprogvalg.</li>
			<li>
				Indhold du selv deler: opslag, kommentarer, reaktioner, beskeder, billeder, videoer, begivenheder og annoncer.
			</li>
			<li>Relationer: venner, fællesskaber og tilmeldinger.</li>
			<li>
				MitID (hvis du vælger det): kun at du er bekræftet og en anonym nøgle fra MitID-mægleren. Aldrig dit CPR-nummer.
			</li>
			<li>Handler: beløb, status og Stripe-referencer. Kortoplysninger håndteres alene af Stripe.</li>
		</ul>
		<h2>Hvorfor</h2>
		<p>
			For at levere tjenesten (GDPR art. 6, stk. 1, litra b), opfylde bogføringsloven for handler (litra c) og beskytte
			tjenesten mod misbrug (litra f). Vi bruger ikke dine data til reklamer og sælger dem ikke.
		</p>
		<h2>Cookies</h2>
		<p>
			Vi bruger kun to nødvendige cookies: én der holder dig logget ind og én med dit sprogvalg. Ingen sporing, ingen
			tredjepartscookies.
		</p>
		<h2>Hvor data ligger</h2>
		<p>
			Alt hostes i EU. Underdatabehandlere: hosting <span class="todo">[udbyder, land]</span>, Stripe (betalinger),
			MitID-mægler <span class="todo">[navn]</span>, e-mail <span class="todo">[udbyder]</span>.
		</p>
		<h2>Opbevaring</h2>
		<p>
			Dine data gemmes, så længe du har en konto. Sletter du kontoen, fjernes profil, indhold og uploads straks.
			Handelsoplysninger gemmes i 5 år efter bogføringsloven, uden kobling til din profil.
		</p>
		<h2>Dine rettigheder</h2>
		<p>
			Du kan til enhver tid downloade dine data og slette din konto under Indstillinger. Du kan også bede om
			berigtigelse eller begrænsning og klage til Datatilsynet (datatilsynet.dk).
		</p>
	{:else}
		<p>
			Data controller: <span class="todo">[Company name, CVR no., address]</span>. Contact:
			<span class="todo">[privacy@zencial.net]</span>.
		</p>
		<h2>What we store</h2>
		<ul>
			<li>Account: email, username, name, password (hashed with argon2id) and language.</li>
			<li>What you share: posts, comments, reactions, messages, photos, videos, events and listings.</li>
			<li>Connections: friends, communities and RSVPs.</li>
			<li>
				MitID (if you choose it): only that you're verified and an anonymous key from the MitID broker. Never your CPR
				number.
			</li>
			<li>Orders: amount, status and Stripe references. Card details are handled only by Stripe.</li>
		</ul>
		<h2>Why</h2>
		<p>
			To provide the service (GDPR Art. 6(1)(b)), to meet Danish bookkeeping law for orders (c), and to protect the
			service from abuse (f). We don't use your data for ads and don't sell it.
		</p>
		<h2>Cookies</h2>
		<p>
			Only two essential cookies: one keeps you logged in, one remembers your language. No tracking, no third-party
			cookies.
		</p>
		<h2>Where data lives</h2>
		<p>
			Everything is hosted in the EU. Processors: hosting <span class="todo">[provider, country]</span>, Stripe
			(payments), MitID broker <span class="todo">[name]</span>, email <span class="todo">[provider]</span>.
		</p>
		<h2>Retention</h2>
		<p>
			We keep your data while you have an account. Deleting your account removes your profile, content and uploads
			immediately. Order records are kept for 5 years under Danish bookkeeping law, unlinked from your profile.
		</p>
		<h2>Your rights</h2>
		<p>
			You can download your data and delete your account at any time in Settings. You can also ask for correction or
			restriction, and complain to the Danish Data Protection Agency (datatilsynet.dk).
		</p>
	{/if}
</LegalPage>
