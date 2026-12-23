<script lang="ts">
	import { ArrowLeft } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import AddressForm from '#lib/components/AddressForm.svelte';
	import CountrySelect from '#lib/components/CountrySelect.svelte';
	import { price } from '#lib/format.ts';
	import { canOrderIn, carrierName } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Address, Carrier } from '#lib/types.ts';
	import { Button, Card, Notice, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const l = $derived(data.listing);
	let address = $state<Address>(
		untrack(() => data.address ?? { name: '', line1: '', line2: '', postal_code: '', city: '', country: '', phone: '' })
	);
	type Option = { carrier: Carrier; price_minor: number };
	let save = $state(true);
	let options = $state<Option[] | null>(null); // null while loading
	let carrier = $state<Carrier | ''>('');
	let busy = $state(false);
	let error = $state('');
	const chosen = $derived((options as Option[] | null)?.find((o) => o.carrier === carrier));

	// The route decides which carriers there are and what they cost
	$effect(() => {
		const country = address.country;
		options = null;
		error = '';
		if (!canOrderIn(country)) return;
		let stale = false;
		api<Option[]>(`/listings/${l.id}/shipping?country=${country}`)
			.then((os) => {
				if (stale) return;
				options = os;
				carrier = os[0]?.carrier ?? '';
			})
			.catch((err) => {
				if (!stale) error = errorText(err);
			});
		return () => (stale = true);
	});

	async function pay(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		busy = true;
		try {
			const { url } = await api<{ url: string }>(`/listings/${l.id}/buy`, {
				method: 'POST',
				body: { address, carrier, save_address: save }
			});
			location.href = url;
		} catch (err) {
			error = errorText(err);
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.checkout_title()} · Zencial</title></svelte:head>

<div class="checkout">
	<Button variant="ghost" size="sm" href="/marketplace/{l.id}"><ArrowLeft size={16} /> {l.title}</Button>
	<PageHeader title={m.checkout_title()} />

	{#if !l.buyable}
		<Notice>{m.err_not_buyable()}</Notice>
	{:else}
		<Card>
			<form class="form" onsubmit={pay}>
				<CountrySelect label={m.country()} bind:value={address.country} />
				{#if address.country && !canOrderIn(address.country)}
					<Notice>{m.checkout_other_country()}</Notice>
				{:else if options?.length === 0}
					<Notice>{m.checkout_no_route()}</Notice>
				{:else if options}
					<AddressForm bind:value={address} />
					<label class="check"><input type="checkbox" bind:checked={save}> {m.address_save()}</label>
					<fieldset>
						<legend>{m.checkout_carrier()}</legend>
						{#each options as o (o.carrier)}
							<label class="option">
								<input type="radio" name="carrier" value={o.carrier} bind:group={carrier}>
								<span>{carrierName(o.carrier)}</span>
								<span>{price(o.price_minor, l.currency)}</span>
							</label>
						{/each}
						<p class="hint">{m.checkout_carrier_hint()}</p>
					</fieldset>
					{#if chosen}
						<dl>
							<dt>{m.checkout_item()}</dt>
							<dd>{price(l.price_minor, l.currency)}</dd>
							<dt>{m.shipping()}</dt>
							<dd>{price(chosen.price_minor, l.currency)}</dd>
							<dt class="total">{m.checkout_total()}</dt>
							<dd class="total">{price(l.price_minor + chosen.price_minor, l.currency)}</dd>
						</dl>
					{/if}
				{/if}
				{#if error}
					<Notice tone="error">{error}</Notice>
				{/if}
				{#if options?.length}
					<Button variant="primary" full loading={busy} disabled={!chosen}>{m.checkout_pay()}</Button>
				{/if}
			</form>
		</Card>
	{/if}
</div>

<style>
	.checkout {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s4);
	}
	.checkout > :global(.ui-card) {
		width: 100%;
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
	}
	fieldset {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: var(--s2);
		padding: 0;
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.check,
	.option {
		display: flex;
		align-items: center;
		gap: var(--s3);
		cursor: pointer;
	}
	.option {
		min-height: 48px;
		padding: 0 var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-sm);
	}
	.option:has(:checked) {
		border-color: var(--brand);
		background: var(--brand-soft);
	}
	.option span:last-child {
		margin-left: auto;
	}
	.hint {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	dl {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--s2) var(--s4);
		margin: 0;
	}
	dt {
		color: var(--text-2);
	}
	dd {
		margin: 0;
		text-align: right;
	}
	.total {
		padding-top: var(--s2);
		border-top: 1px solid var(--border);
		color: var(--text);
		font-weight: 700;
	}
</style>
