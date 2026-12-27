<script lang="ts">
	import LegalPage from '#lib/components/LegalPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
</script>

<!-- Draft: have a lawyer review before launch. -->
<LegalPage title={m.terms_title()}>
	{#if getLocale() === 'da'}
		<p>
			Zencial drives af <span class="todo">[Virksomhedsnavn, CVR-nr.]</span>. Ved at oprette en konto accepterer du
			disse vilkår.
		</p>
		<h2>Din konto</h2>
		<p>Du skal være mindst 15 år. Du er ansvarlig for det, du deler, og må kun dele indhold, du har ret til.</p>
		<h2>Ikke tilladt</h2>
		<ul>
			<li>Ulovligt indhold, chikane, trusler og hadefuld tale.</li>
			<li>Seksuelt misbrug og udnyttelse af børn. Se <a href="/child-safety">{m.child_safety_title()}</a>.</li>
			<li>Spam, svindel og falske profiler.</li>
			<li>Upassende navne og brugernavne. Vi kan lukke adgangen til kontoen med det samme.</li>
			<li>Salg af ulovlige varer, våben, medicin, dyr eller forfalskninger på markedspladsen.</li>
		</ul>
		<h2>Moderation</h2>
		<p>
			Alle kan anmelde indhold med anmeld-knappen, eller uden konto ved at skrive til legal@zencial.net med link til
			indholdet og hvorfor det er ulovligt. Et menneske gennemgår hver anmeldelse; vi bruger ikke automatisk moderation.
			Fjerner vi dit indhold, får du en e-mail med begrundelsen, og den der anmeldte, får besked om afgørelsen. Bryder
			du vilkårene, kan vi advare dig, ændre dit navn, suspendere din konto for en tid eller lukke den. Du får en e-mail
			med begrundelsen. Private beskeder er end-to-end-krypterede, så vi kan kun se en besked, hvis en deltager anmelder
			den.
		</p>
		<p>
			Er du uenig i en afgørelse, så skriv til legal@zencial.net, så ser en anden på den. Du kan også gå til et
			certificeret udenretsligt tvistbilæggelsesorgan efter forordningen om digitale tjenester (art. 21) eller til
			domstolene.
		</p>
		<h2>Markedspladsen</h2>
		<p>
			Du skal være mindst 18 år for at sælge. Handler indgås mellem køber og sælger. Betaler du gennem Zencial, holdes
			pengene, til du bekræfter at have modtaget varen eller 7 dage efter afsendelse. Zencial tager et gebyr på 5 % af
			varens pris fra sælger.
		</p>
		<p>
			Du kan kun købe og sælge online med en adresse i Danmark, Sverige eller Norge (ikke Grønland og Færøerne). Varer
			kan sendes inden for hvert land og mellem Danmark og Sverige, hvor et fragtfirma er vist ved bestilling. Alle
			andre steder kan annoncer kun bruges til afhentning, som køber og sælger selv aftaler og betaler uden om Zencial.
		</p>
		<p>
			Køber betaler fragten, og prisen vises før betaling. Zencial køber fragtlabelen hos GLS eller PostNord, og sælger
			skal pakke varen forsvarligt, overholde den valgte vægt og bruge labelen. Varen regnes som afsendt, når
			fragtfirmaet har scannet pakken. Er det ikke sket inden 14 dage efter betalingen, eller 7 dage efter at labelen
			blev hentet, hvis det er senere, får køber automatisk hele beløbet tilbage, også fragten.
		</p>
		<h2>Støttemedlemskab</h2>
		<p>
			Du skal være mindst 18 år for at købe støttemedlemskab. Det giver et mærke ved dit navn og adgang til at stemme
			om, hvad vi bygger. Prisen vises inkl. moms før betaling, og medlemskabet fornyes automatisk hver måned eller
			hvert år, til du opsiger det på siden Støttemedlemskab. Opsiger du, løber det til slutningen af den periode, du
			har betalt for. Sletter du din konto, stopper det straks, uden at resten af perioden betales tilbage.
		</p>
		<p>
			Når du køber, bliver du automatisk medlem af støttemedlemmernes lukkede fællesskab på zencial.net/c/ezencials. Du
			kan forlade det og komme ind igen, så længe medlemskabet løber. Når det slutter, mister du adgangen, men dine
			opslag bliver i fællesskabet, til du sletter dem.
		</p>
		<p>
			Du har 14 dages fortrydelsesret fra den dag, du køber. Brug knappen "Fortryd aftalen her" samme sted, eller skriv
			til legal@zencial.net, så får du hele beløbet tilbage senest 14 dage efter.
		</p>
		<h2>Ændringer</h2>
		<p>Vi giver besked mindst 30 dage før væsentlige ændringer af vilkårene.</p>
		<h2>Kontakt</h2>
		<p>
			<span class="todo">[Virksomhedsnavn, adresse, CVR-nr.]</span>. Kontaktpunkt for brugere og myndigheder (art. 11 og
			12 i forordningen om digitale tjenester): legal@zencial.net, på dansk eller engelsk. Zencials kildekode er fri
			software (AGPL-3.0): https://github.com/gustaavik/zc-frontend.
		</p>
	{:else}
		<p>
			Zencial is run by <span class="todo">[Company name, CVR no.]</span>. By creating an account you accept these
			terms.
		</p>
		<h2>Your account</h2>
		<p>
			You must be at least 15. You're responsible for what you share and may only share content you have the right to.
		</p>
		<h2>Not allowed</h2>
		<ul>
			<li>Illegal content, harassment, threats and hate speech.</li>
			<li>Child sexual abuse and exploitation. See <a href="/child-safety">{m.child_safety_title()}</a>.</li>
			<li>Spam, scams and fake profiles.</li>
			<li>Inappropriate names and usernames. We can revoke access to the account right away.</li>
			<li>Selling illegal goods, weapons, medicine, animals or counterfeits on the marketplace.</li>
		</ul>
		<h2>Moderation</h2>
		<p>
			Anyone can report content with the report button, or without an account by writing to legal@zencial.net with a
			link to the content and why it's illegal. A person reviews every report; we don't use automated moderation. If we
			remove your content, you get an email with the reasons, and whoever reported it hears the outcome. If you break
			the terms, we may warn you, change your name, suspend your account for a time or close it. You get an email with
			the reason. Private messages are end-to-end encrypted, so we only see a message if someone in the conversation
			reports it.
		</p>
		<p>
			If you disagree with a decision, write to legal@zencial.net and someone else will review it. You can also turn to
			a certified out-of-court dispute settlement body under the Digital Services Act (Art. 21), or to the courts.
		</p>
		<h2>Marketplace</h2>
		<p>
			You must be at least 18 to sell. Sales are between buyer and seller. If you pay through Zencial, the money is held
			until you confirm receipt or 7 days after shipping. Zencial charges sellers a fee of 5 % of the item's price.
		</p>
		<p>
			You can only buy and sell online with an address in Denmark, Sweden or Norway (not Greenland or the Faroe
			Islands). Items can be sent within each country and between Denmark and Sweden, where a carrier is shown when
			ordering. Everywhere else, listings are for local pickup only, which buyer and seller arrange and pay for outside
			Zencial.
		</p>
		<p>
			The buyer pays for shipping, and the price is shown before payment. Zencial buys the shipping label from GLS or
			PostNord, and the seller must pack the item properly, keep to the chosen weight and use the label. The item counts
			as shipped once the carrier has scanned the parcel. If that hasn't happened within 14 days of payment, or 7 days
			after the seller got the label if that is later, the buyer is automatically refunded in full, including shipping.
		</p>
		<h2>Supporter membership</h2>
		<p>
			You must be at least 18 to buy a supporter membership. It gives you a badge by your name and a vote on what we
			build. The price is shown including VAT before you pay, and the membership renews automatically every month or
			year until you cancel it on the Supporter membership page. If you cancel, it runs until the end of the period
			you've paid for. If you delete your account it ends at once, and the rest of the period isn't refunded.
		</p>
		<p>
			When you buy, you automatically join the supporters' closed community at zencial.net/c/ezencials. You can leave it
			and join again for as long as the membership runs. When it ends you lose access, but your posts stay in the
			community until you delete them.
		</p>
		<p>
			You have a 14-day right of withdrawal from the day you buy. Use the "Withdraw from contract here" button in the
			same place, or write to legal@zencial.net, and you get the full amount back within 14 days.
		</p>
		<h2>Changes</h2>
		<p>We give at least 30 days' notice before material changes to these terms.</p>
		<h2>Contact</h2>
		<p>
			<span class="todo">[Company name, address, CVR no.]</span>. Point of contact for users and authorities (Digital
			Services Act Art. 11 and 12): legal@zencial.net, in Danish or English. Zencial's source code is free software
			(AGPL-3.0): https://github.com/gustaavik/zc-frontend.
		</p>
	{/if}
</LegalPage>
