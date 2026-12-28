<script lang="ts">
	import LegalPage from '#lib/components/LegalPage.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
</script>

<!-- Google Play links here from the app's data safety section, so it must work without logging in. -->
<LegalPage title={m.delete_account()}>
	{#if getLocale() === 'da'}
		<p>Du kan selv slette din Zencial-konto og dine data, både på hjemmesiden og i appen.</p>
		<h2>Sådan gør du</h2>
		<ol>
			<li>
				Log ind på <a href="https://app.zencial.net/settings">app.zencial.net/settings</a>, eller åbn appen og gå til
				Mere og Indstillinger.
			</li>
			<li>Vælg "{m.delete_account()}" nederst på siden.</li>
			<li>Skriv dit brugernavn for at bekræfte.</li>
		</ol>
		<p>
			Har du åbne handler, skal de afsluttes først. Vil du have en kopi af dine data, så download den samme sted, før du
			sletter kontoen.
		</p>
		<h2>De første 7 dage</h2>
		<p>
			Din konto bliver skjult for andre med det samme, og du bliver logget ud. Vi gemmer dine data i 7 dage, hvis du
			skulle fortryde. Log ind inden da, så er kontoen tilbage. Fællesskaber, du ejer, og beskeder, du har sendt, kan
			stadig ses af andre, til kontoen slettes. Et støttemedlemskab stopper med det samme og kommer ikke tilbage.
		</p>
		<h2>Slet med det samme</h2>
		<p>
			Vil du ikke vente de 7 dage, så bed først om sletningen som beskrevet ovenfor. Skriv derefter til
			<a href="mailto:legal@zencial.net">legal@zencial.net</a> fra den e-mailadresse, kontoen er oprettet med, så
			sletter vi den uden at vente.
		</p>
		<h2>Hvis du ikke kan logge ind</h2>
		<p>
			Skriv til <a href="mailto:legal@zencial.net">legal@zencial.net</a> fra den e-mailadresse, kontoen er oprettet med,
			og bed om at få den slettet. Vi svarer senest efter en måned.
		</p>
		<h2>Hvad der bliver slettet</h2>
		<p>
			Din profil, dine opslag, beskeder, billeder og videoer slettes efter de 7 dage og kan derefter ikke gendannes.
			Fællesskaber, du ejer, slettes også. Har du en åben handel til den tid, slettes kontoen, når den er afsluttet.
		</p>
		<h2>Hvad vi gemmer lidt endnu</h2>
		<ul>
			<li>Oplysninger om handler og medlemsbetalinger i 5 år efter bogføringsloven, uden kobling til din profil.</li>
			<li>Sikkerhedskopier i op til 14 dage.</li>
			<li>Serverlogs med IP-adresser i højst 30 dage.</li>
		</ul>
		<p>Læs mere i <a href="/privacy">privatlivspolitikken</a>.</p>
	{:else}
		<p>You can delete your Zencial account and your data yourself, on the website or in the app.</p>
		<h2>How to do it</h2>
		<ol>
			<li>
				Log in at <a href="https://app.zencial.net/settings">app.zencial.net/settings</a>, or open the app and go to
				More and then Settings.
			</li>
			<li>Choose "{m.delete_account()}" at the bottom of the page.</li>
			<li>Type your username to confirm.</li>
		</ol>
		<p>
			If you have open orders, they must be finished first. If you want a copy of your data, download it in the same
			place before you delete the account.
		</p>
		<h2>The first 7 days</h2>
		<p>
			Your account is hidden from others right away and you're logged out. We keep your data for 7 days in case you
			change your mind. Log in before then and the account is back. Communities you own and messages you've sent can
			still be seen by others until the account is deleted. A supporter membership ends right away and doesn't come
			back.
		</p>
		<h2>Delete it right away</h2>
		<p>
			If you don't want to wait the 7 days, first request the deletion as described above. Then write to
			<a href="mailto:legal@zencial.net">legal@zencial.net</a> from the email address the account was created with, and
			we delete it without the wait.
		</p>
		<h2>If you can't log in</h2>
		<p>
			Write to <a href="mailto:legal@zencial.net">legal@zencial.net</a> from the email address the account was created
			with and ask us to delete it. We answer within a month.
		</p>
		<h2>What is deleted</h2>
		<p>
			Your profile, posts, messages, photos and videos are deleted after the 7 days and can't be restored after that.
			Communities you own are deleted too. If you have an open order by then, the account is deleted when it's finished.
		</p>
		<h2>What we keep a little longer</h2>
		<ul>
			<li>
				Order and membership payment records for 5 years under Danish bookkeeping law, unlinked from your profile.
			</li>
			<li>Backups for up to 14 days.</li>
			<li>Server logs with IP addresses for 30 days at most.</li>
		</ul>
		<p>Read more in the <a href="/privacy">privacy policy</a>.</p>
	{/if}
</LegalPage>
