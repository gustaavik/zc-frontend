<!-- Picks a country where online ordering works, or "other", which the page explains. -->
<script lang="ts">
	import { countries } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { Field } from '#lib/ui/index.ts';

	let { value = $bindable(''), label }: { value: string; label: string } = $props();
</script>

<Field {label}>
	{#snippet children(a)}
		<select {...a} bind:value autocomplete="country">
			<option value="" disabled>{m.country_choose()}</option>
			{#each Object.entries(countries) as [code, name] (code)}
				<option value={code}>{name()}</option>
			{/each}
			<option value="other">{m.country_other()}</option>
		</select>
	{/snippet}
</Field>
