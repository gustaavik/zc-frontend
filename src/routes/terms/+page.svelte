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
			<li>Spam, svindel og falske profiler.</li>
			<li>Salg af ulovlige varer, våben, medicin, dyr eller forfalskninger på markedspladsen.</li>
		</ul>
		<h2>Moderation</h2>
		<p>
			Alle kan anmelde indhold. Vi gennemgår anmeldelser og fjerner indhold, der bryder vilkårene eller loven (EU's
			forordning om digitale tjenester). Gentagne overtrædelser kan føre til lukning af kontoen.
		</p>
		<h2>Markedspladsen</h2>
		<p>
			Handler indgås mellem køber og sælger. Betaler du gennem Zencial, holdes pengene, til du bekræfter at have
			modtaget varen eller 7 dage efter afsendelse. Zencial tager et gebyr på <span class="todo">[5]</span> % af
			salgsprisen fra sælger.
		</p>
		<h2>Ændringer</h2>
		<p>Vi giver besked mindst 30 dage før væsentlige ændringer af vilkårene.</p>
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
			<li>Spam, scams and fake profiles.</li>
			<li>Selling illegal goods, weapons, medicine, animals or counterfeits on the marketplace.</li>
		</ul>
		<h2>Moderation</h2>
		<p>
			Anyone can report content. We review reports and remove content that breaks these terms or the law (EU Digital
			Services Act). Repeated violations can lead to account closure.
		</p>
		<h2>Marketplace</h2>
		<p>
			Sales are between buyer and seller. If you pay through Zencial, the money is held until you confirm receipt or 7
			days after shipping. Zencial charges sellers a fee of <span class="todo">[5]</span>% of the price.
		</p>
		<h2>Changes</h2>
		<p>We give at least 30 days' notice before material changes to these terms.</p>
	{/if}
</LegalPage>
