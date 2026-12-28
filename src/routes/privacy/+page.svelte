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
			<a href="mailto:legal@zencial.net">legal@zencial.net</a>.
		</p>
		<h2>Hvad vi gemmer</h2>
		<ul>
			<li>Konto: e-mail, brugernavn, navn, adgangskode (krypteret med argon2id) og sprogvalg.</li>
			<li>Invitation: hvilken invitationskode du oprettede din konto med. Administratorer kan se det.</li>
			<li>
				Indhold du selv deler: opslag, kommentarer, reaktioner, beskeder, billeder, videoer, begivenheder og annoncer.
			</li>
			<li>
				Relationer: venner, fællesskaber, tilmeldinger og hvem du har blokeret. Den du blokerer, får det ikke at vide.
			</li>
			<li>
				Moderation: anmeldelser af dig eller dit indhold samt advarsler, navneændringer (med dit tidligere navn) og
				suspenderinger med begrundelse. Kun administratorer kan se det, og det slettes med din konto.
			</li>
			<li>
				MitID (hvis du vælger det): kun at du er bekræftet og en anonym nøgle fra MitID-mægleren. Aldrig dit CPR-nummer.
			</li>
			<li>Handler: beløb, status og Stripe-referencer. Kortoplysninger håndteres alene af Stripe.</li>
			<li>
				Støttemedlemskab, hvis du køber det: status, periode og Stripe-referencer. Stripe får din e-mail for at sende
				kvitteringer. Viser du mærket, kan andre se, at du er støttemedlem. Medlemmerne af støttemedlemmernes fællesskab
				kan se dig der, også hvis du skjuler mærket, indtil du forlader det.
			</li>
			<li>
				Afstemninger: hvad du stemte og hvornår, indtil afstemningen eller din konto slettes. Andre brugere ser kun,
				hvor mange stemmer hvert svar har fået.
			</li>
			<li>
				Adresse, hvis du køber eller sender varer: navn, adresse, land og mobilnummer samt pakkens sporingsnummer. Vi
				gemmer den kun til næste gang, hvis du vælger det, eller når du sælger med forsendelse.
			</li>
			<li>
				Brug: hvor mange minutter om dagen du er online. Vi bruger det kun til samlede tal for, hvor mange der bruger
				Zencial og hvor længe, og administratorer ser aldrig tal for den enkelte.
			</li>
		</ul>
		<h2>Hvorfor</h2>
		<p>
			For at levere tjenesten (GDPR art. 6, stk. 1, litra b), opfylde bogføringsloven for handler og medlemskaber (litra
			c) og beskytte tjenesten mod misbrug og forstå, hvordan den bruges, så vi kan forbedre den (litra f). Vi bruger
			ikke dine data til reklamer og sælger dem ikke.
		</p>
		<h2>Cookies</h2>
		<p>
			Vi bruger kun nødvendige cookies: én der holder dig logget ind, én med dit sprogvalg og, mens du logger ind med
			Google eller Apple eller bruger MitID, én der i højst 10 minutter sikrer, at det er dig, der vender tilbage. Ingen
			sporing, ingen tredjepartscookies.
		</p>
		<h2>Hvor data ligger</h2>
		<p>
			Servere, database og uploads ligger i EU hos <span class="todo">[udbyder, land]</span>. Databehandlere: Cloudflare
			(beskytter og leverer siden; amerikansk selskab, overførsel efter EU-US Data Privacy Framework), Brevo (e-mails,
			Frankrig), Stripe (betalinger) og MitID-mægleren <span class="todo">[navn]</span>.
		</p>
		<p>
			Logger du ind med Google eller Apple, modtager vi din e-mail og dit navn fra dem; de behandler selv login efter
			deres egne vilkår. Slår du notifikationer til, sender vi dem krypteret via din browsers push-tjeneste (Google,
			Mozilla eller Apple), som ser, at der kommer en besked, men ikke hvad der står i den. I mobilappen går
			notifikationer gennem Expo (amerikansk selskab) og derfra Apple eller Google. De kan se notifikationens tekst, fx
			"Ny besked fra Anna", men aldrig indholdet af dine private beskeder.
		</p>
		<p>
			Når en handel sendes, giver vi købers og sælgers navn, adresse, e-mail og mobilnummer til Shipmondo (fragtbooking,
			Danmark) og det valgte fragtfirma, GLS eller PostNord, så pakken kan leveres, og de kan give besked om den. Købers
			og sælgers navn og adresse står på pakkens label, så de kan se hinandens. Vi bruger landet til at afgøre, om du
			kan handle online.
		</p>
		<p>
			Musik på opslag kommer fra Deezer (Frankrig). Når du søger efter en sang, sender vores server søgeordet til
			Deezer, uden at sige hvem du er. Når du ser et opslag med en sang, henter din browser omslaget og lydklippet
			direkte fra Deezer, som derfor ser din IP-adresse; det sker efter Deezers egne vilkår.
		</p>
		<h2>Opbevaring</h2>
		<p>
			Dine data gemmes, så længe du har en konto. Sletter du kontoen, skjules den straks, og profil, indhold og uploads
			slettes efter 7 dage, eller før, hvis du skriver til os. Oplysninger om handler og medlemsbetalinger gemmes i 5 år
			efter bogføringsloven, uden kobling til din profil. Adresser på en handel slettes 90 dage efter, at den er
			afsluttet, og din gemte adresse, når du sletter den under Indstillinger. Sikkerhedskopier slettes efter 14 dage,
			serverlogs (med IP-adresser) efter højst 30 dage og brugsdata (minutter online) efter 30 dage.
		</p>
		<h2>Dine rettigheder</h2>
		<p>
			Du kan til enhver tid downloade dine data og <a href="/delete-account">slette din konto</a> under Indstillinger.
			Du kan også bede om berigtigelse eller begrænsning og klage til Datatilsynet (datatilsynet.dk).
		</p>
	{:else}
		<p>
			Data controller: <span class="todo">[Company name, CVR no., address]</span>. Contact:
			<a href="mailto:legal@zencial.net">legal@zencial.net</a>.
		</p>
		<h2>What we store</h2>
		<ul>
			<li>Account: email, username, name, password (hashed with argon2id) and language.</li>
			<li>Invite: which invite code you created your account with. Admins can see it.</li>
			<li>What you share: posts, comments, reactions, messages, photos, videos, events and listings.</li>
			<li>Connections: friends, communities, RSVPs and who you've blocked. The person you block isn't told.</li>
			<li>
				Moderation: reports about you or your content, and warnings, name changes (with your previous name) and
				suspensions with the reason. Only admins can see it, and it's deleted with your account.
			</li>
			<li>
				MitID (if you choose it): only that you're verified and an anonymous key from the MitID broker. Never your CPR
				number.
			</li>
			<li>Orders: amount, status and Stripe references. Card details are handled only by Stripe.</li>
			<li>
				Supporter membership, if you buy one: status, period and Stripe references. Stripe gets your email to send
				receipts. If you show the badge, others can see that you're a supporter. Members of the supporters' community
				can see you there, even if you hide the badge, until you leave it.
			</li>
			<li>
				Polls: what you voted for and when, until the poll or your account is deleted. Other users only see how many
				votes each answer has.
			</li>
			<li>
				Address, if you buy or send items: name, address, country and mobile number, and the parcel's tracking number.
				We only keep it for next time if you choose to, or when you sell with shipping.
			</li>
			<li>
				Usage: how many minutes a day you're online. We only use it for overall numbers on how many people use Zencial
				and for how long, and admins never see figures for individual people.
			</li>
		</ul>
		<h2>Why</h2>
		<p>
			To provide the service (GDPR Art. 6(1)(b)), to meet Danish bookkeeping law for orders and memberships (c), and to
			protect the service from abuse and understand how it's used so we can improve it (f). We don't use your data for
			ads and don't sell it.
		</p>
		<h2>Cookies</h2>
		<p>
			Only essential cookies: one keeps you logged in, one remembers your language and, while you sign in with Google or
			Apple or use MitID, one that for at most 10 minutes makes sure it's you coming back. No tracking, no third-party
			cookies.
		</p>
		<h2>Where data lives</h2>
		<p>
			Servers, database and uploads are in the EU with <span class="todo">[provider, country]</span>. Processors:
			Cloudflare (protects and delivers the site; a US company, transfers under the EU-US Data Privacy Framework), Brevo
			(email, France), Stripe (payments) and the MitID broker <span class="todo">[name]</span>.
		</p>
		<p>
			If you sign in with Google or Apple, they send us your email and name; they handle sign-in under their own terms.
			If you turn on notifications, we send them encrypted through your browser's push service (Google, Mozilla or
			Apple), which sees that a message arrives but not what it says. In the mobile app, notifications go through Expo
			(a US company) and on to Apple or Google. They can see the notification's text, such as "New message from Anna",
			but never what your private messages say.
		</p>
		<p>
			When an order is shipped, we give the buyer's and seller's name, address, email and mobile number to Shipmondo
			(shipping booking, Denmark) and the chosen carrier, GLS or PostNord, so the parcel can be delivered and they can
			send updates about it. The buyer's and seller's names and addresses are on the parcel's label, so they can see
			each other's. We use the country to decide whether you can order online.
		</p>
		<p>
			Music on posts comes from Deezer (France). When you search for a song, our server sends the search words to Deezer
			without saying who you are. When you view a post with a song, your browser loads the cover and the audio clip
			straight from Deezer, which therefore sees your IP address; that happens under Deezer's own terms.
		</p>
		<h2>Retention</h2>
		<p>
			We keep your data while you have an account. Deleting your account hides it immediately, and your profile, content
			and uploads are deleted after 7 days, or sooner if you write to us. Order and membership payment records are kept
			for 5 years under Danish bookkeeping law, unlinked from your profile. The addresses on an order are deleted 90
			days after it ends, and your saved address when you delete it in Settings. Backups are deleted after 14 days,
			server logs (with IP addresses) after 30 days at most, and usage data (minutes online) after 30 days.
		</p>
		<h2>Your rights</h2>
		<p>
			You can download your data and <a href="/delete-account">delete your account</a> at any time in Settings. You can
			also ask for correction or restriction, and complain to the Danish Data Protection Agency (datatilsynet.dk).
		</p>
	{/if}
</LegalPage>
