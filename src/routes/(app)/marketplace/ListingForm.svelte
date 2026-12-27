<script lang="ts">
	import { Crop, ImagePlus, X } from '@lucide/svelte';
	import { onMount, untrack } from 'svelte';
	import { api, errorText, mediaUrl, upload } from '#lib/api.ts';
	import { categories, categoryLabel, conditionLabel, conditions } from '#lib/categories.ts';
	import AddressForm from '#lib/components/AddressForm.svelte';
	import CountrySelect from '#lib/components/CountrySelect.svelte';
	import ImageEditor from '#lib/components/ImageEditor.svelte';
	import MoveButtons from '#lib/components/MoveButtons.svelte';
	import { type Edit, feedRatio } from '#lib/crop.ts';
	import { toMinor } from '#lib/format.ts';
	import { flip, pop } from '#lib/motion.ts';
	import { canOrderIn } from '#lib/orders.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { reorder, sortable } from '#lib/reorder.ts';
	import type { Address, Community, Listing, Media } from '#lib/types.ts';
	import { Button, Card, Chip, Field, Notice, Skeleton } from '#lib/ui/index.ts';

	let {
		initial,
		communities = [],
		communityId = '',
		submitLabel,
		onsubmit,
		oncancel
	}: {
		initial?: Listing;
		communities?: Community[]; // only when creating: a listing's groups can't change
		communityId?: string;
		submitLabel: string;
		onsubmit: (v: Record<string, unknown>) => Promise<void>;
		oncancel?: () => void;
	} = $props();

	let f = $state(
		untrack(() => ({
			title: initial?.title ?? '',
			description: initial?.description ?? '',
			price: initial ? String(initial.price_minor / 100) : '',
			currency: initial?.currency ?? 'DKK',
			category: initial?.category ?? 'other',
			condition: initial?.condition ?? 'used',
			location: initial?.location ?? '',
			parcel_size: initial?.parcel_size ?? ''
		}))
	);
	// Shipping needs an address in Scandinavia; it is asked for once and then saved on the account.
	let saved = $state<Address | null>(null);
	let country = $state('');
	let address = $state<Address>({ name: '', line1: '', line2: '', postal_code: '', city: '', country: '', phone: '' });
	const needsAddress = $derived(f.parcel_size !== '' && canOrderIn(country) && saved?.country !== country);
	onMount(async () => {
		saved = await api<Address | null>('/me/address').catch(() => null);
		country ||= saved?.country ?? '';
	});
	let groups = $state<string[]>(untrack(() => (communityId ? [communityId] : [])));
	const toggle = (id: string) => (groups = groups.includes(id) ? groups.filter((g) => g !== id) : [...groups, id]);
	let photos = $state<Media[]>(untrack(() => [...(initial?.media ?? [])]));
	const picked = new Map<string, File>(); // by media id, as picked: editing again starts from here
	let editing = $state(false);
	let edited = $state.raw<{ id: string; file: File }>();
	let uploading = $state(0);
	let busy = $state(false);
	let error = $state('');
	let touched = $state<Record<string, boolean>>({});

	const priceMinor = $derived(toMinor(f.price));
	const errs = $derived({
		title: !f.title.trim() ? m.err_listing_invalid() : '',
		price: priceMinor === null ? m.err_listing_invalid() : ''
	});

	async function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const files = Array.from(input.files ?? []).slice(0, 10 - photos.length);
		input.value = '';
		uploading += files.length;
		await Promise.all(
			files.map((file) =>
				upload(file)
					.then((x) => {
						picked.set(x.id, file);
						photos.push(x);
					})
					.catch((err) => (error = errorText(err)))
					.finally(() => uploading--)
			)
		);
	}

	const move = (from: number, to: number) => (photos = reorder(photos, from, to));

	async function replace(out: File, edit?: Edit) {
		if (!edited) return;
		const { id, file } = edited;
		uploading++;
		try {
			const x = await upload(out, undefined, false, edit);
			picked.set(x.id, file);
			const i = photos.findIndex((p) => p.id === id);
			if (i >= 0) photos[i] = x; // unless it was removed meanwhile
		} catch (err) {
			error = errorText(err);
		}
		uploading--;
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		touched = { title: true, price: true };
		if (errs.title || errs.price) {
			(e.currentTarget as HTMLFormElement).querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		error = '';
		busy = true;
		try {
			const { price, ...rest } = f;
			if (country && !canOrderIn(country)) rest.parcel_size = '';
			if (needsAddress) saved = await api<Address>('/me/address', { method: 'PUT', body: { ...address, country } });
			await onsubmit({ ...rest, price_minor: priceMinor!, media_ids: photos.map((x) => x.id), community_ids: groups });
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<Card>
	<form class="form" onsubmit={submit} novalidate>
		<div class="photos-wrap">
			<span class="lbl">{m.photos()}</span>
			<ul class="photos">
				{#each photos as { id }, i (id)}
					<li animate:flip transition:pop class={{ cover: i === 0 }} {@attach sortable(i, move)}>
						<img src={mediaUrl(id)} alt="" draggable="false">
						<button type="button" aria-label={m.remove()} onclick={() => photos.splice(i, 1)}><X size={14} /></button>
						<MoveButtons {i} count={photos.length} {move} />
						{#if picked.has(id)}
							<button
								type="button"
								class="ed"
								aria-label={m.adjust_photo()}
								title={m.adjust_photo()}
								onclick={() => {
									edited = { id, file: picked.get(id)! };
									editing = true;
								}}
							>
								<Crop size={14} />
							</button>
						{/if}
					</li>
				{/each}
				{#each { length: uploading } as _, i (i)}
					<li class="ph"><Skeleton h="100%" r="var(--r-sm)" /></li>
				{/each}
				{#if photos.length + uploading < 10}
					<li>
						<label class="add">
							<ImagePlus size={24} />
							<input
								type="file"
								accept="image/*"
								multiple
								onchange={pick}
								class="visually-hidden"
								aria-label={m.photos()}
							>
						</label>
					</li>
				{/if}
			</ul>
			<span class="hint">{m.photos_hint()}</span>
		</div>

		<Field label={m.title()} error={touched.title ? errs.title : ''}>
			{#snippet children(a)}
				<input {...a} bind:value={f.title} maxlength="120" onblur={() => (touched.title = true)}>
			{/snippet}
		</Field>
		<div class="two">
			<Field label={m.price()} error={touched.price ? errs.price : ''}>
				{#snippet children(a)}
					<input {...a} inputmode="decimal" bind:value={f.price} onblur={() => (touched.price = true)}>
				{/snippet}
			</Field>
			<Field label={m.currency()}>
				{#snippet children(a)}
					<select {...a} bind:value={f.currency}>
						<option>DKK</option>
						<option>EUR</option>
					</select>
				{/snippet}
			</Field>
			<Field label={m.category()}>
				{#snippet children(a)}
					<select {...a} bind:value={f.category}>
						{#each categories as c (c)}
							<option value={c}>{categoryLabel(c)}</option>
						{/each}
					</select>
				{/snippet}
			</Field>
			<Field label={m.condition()}>
				{#snippet children(a)}
					<select {...a} bind:value={f.condition}>
						{#each conditions as c (c)}
							<option value={c}>{conditionLabel(c)}</option>
						{/each}
					</select>
				{/snippet}
			</Field>
		</div>
		<Field label={m.location()}>
			{#snippet children(a)}
				<input {...a} bind:value={f.location} maxlength="120">
			{/snippet}
		</Field>
		<CountrySelect label={m.sell_country()} bind:value={country} />
		{#if canOrderIn(country)}
			<Field label={m.parcel_size()} hint={m.parcel_hint()}>
				{#snippet children(a)}
					<select {...a} bind:value={f.parcel_size}>
						<option value="">{m.parcel_pickup()}</option>
						<option value="s">{m.parcel_s()}</option>
						<option value="m">{m.parcel_m()}</option>
						<option value="l">{m.parcel_l()}</option>
					</select>
				{/snippet}
			</Field>
			{#if needsAddress}
				<AddressForm bind:value={address} />
				<span class="hint">{m.sell_address_hint()}</span>
			{/if}
		{:else if country}
			<Notice>{m.sell_other_country()}</Notice>
		{/if}
		{#if communities.length}
			<div class="photos-wrap" role="group" aria-labelledby="listing-groups">
				<span class="lbl" id="listing-groups">{m.communities_optional()}</span>
				<div class="chips">
					{#each communities as c (c.id)}
						<Chip selected={groups.includes(c.id)} onclick={() => toggle(c.id)}>{c.name}</Chip>
					{/each}
				</div>
				<span class="hint">{m.listing_groups_hint()}</span>
			</div>
		{/if}
		<Field label={m.description()}>
			{#snippet children(a)}
				<textarea {...a} bind:value={f.description} rows="5" maxlength="5000"></textarea>
			{/snippet}
		</Field>
		{#if error}
			<Notice tone="error">{error}</Notice>
		{/if}
		<div class="acts">
			{#if oncancel}
				<Button variant="ghost" type="button" onclick={oncancel}>{m.cancel()}</Button>
			{/if}
			<Button variant="primary" loading={busy} disabled={uploading > 0}>{submitLabel}</Button>
		</div>
	</form>
</Card>

{#if edited}
	<!-- The app shows the photos in a carousel, all in the shape of the first -->
	<ImageEditor
		bind:open={editing}
		file={edited.file}
		ratio={photos[0] && photos[0].id !== edited.id ? feedRatio(photos[0].width / photos[0].height) : undefined}
		onsave={replace}
	/>
{/if}

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
	}
	.photos-wrap {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
	}
	.lbl {
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.hint {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.photos {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: var(--s2);
	}
	.photos li {
		position: relative;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: var(--r-sm);
		background: var(--surface-2);
	}
	.photos li.cover {
		box-shadow: inset 0 0 0 3px var(--brand);
	}
	.photos img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.cover img {
		padding: 3px;
		border-radius: var(--r-sm);
	}
	.photos button {
		position: absolute;
		top: 6px;
		right: 6px;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6);
		color: #fff;
		cursor: pointer;
	}
	.photos .ed {
		right: auto;
		left: 6px;
	}
	.add {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border: 2px dashed var(--border-strong);
		border-radius: var(--r-sm);
		color: var(--text-3);
		cursor: pointer;
		transition:
			border-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out);
	}
	.add:hover,
	.add:focus-within {
		border-color: var(--brand);
		color: var(--brand);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
	.two {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: var(--s4);
	}
	.acts {
		display: flex;
		justify-content: flex-end;
		gap: var(--s2);
	}
	@media (max-width: 480px) {
		.two {
			grid-template-columns: 1fr;
		}
	}
</style>
