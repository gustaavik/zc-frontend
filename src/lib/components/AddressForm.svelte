<!-- The address fields below the country, for checkout, selling and settings. The API validates them. -->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { Address } from '#lib/types.ts';
	import { Field } from '#lib/ui/index.ts';

	let { value = $bindable() }: { value: Address } = $props();
</script>

<Field label={m.address_name()}>
	{#snippet children(a)}
		<input {...a} bind:value={value.name} required maxlength="100" autocomplete="name">
	{/snippet}
</Field>
<Field label={m.address_line1()}>
	{#snippet children(a)}
		<input {...a} bind:value={value.line1} required maxlength="100" autocomplete="address-line1">
	{/snippet}
</Field>
<Field label={m.address_line2()}>
	{#snippet children(a)}
		<input {...a} bind:value={value.line2} maxlength="100" autocomplete="address-line2">
	{/snippet}
</Field>
<div class="place">
	<Field label={m.address_postal()}>
		{#snippet children(a)}
			<input
				{...a}
				bind:value={value.postal_code}
				required
				maxlength="6"
				inputmode="numeric"
				autocomplete="postal-code"
			>
		{/snippet}
	</Field>
	<Field label={m.address_city()}>
		{#snippet children(a)}
			<input {...a} bind:value={value.city} required maxlength="100" autocomplete="address-level2">
		{/snippet}
	</Field>
</div>
<Field label={m.address_phone()} hint={m.address_phone_hint()}>
	{#snippet children(a)}
		<input {...a} type="tel" bind:value={value.phone} required maxlength="20" autocomplete="tel">
	{/snippet}
</Field>

<style>
	.place {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: var(--s4);
	}
</style>
