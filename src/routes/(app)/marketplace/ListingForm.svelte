<script lang="ts">
	import { ImagePlus, X } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { errorText, mediaUrl, upload } from '#lib/api.ts';
	import { categories, categoryLabel, conditionLabel, conditions } from '#lib/categories.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Listing } from '#lib/types.ts';

	let {
		initial,
		submitLabel,
		onsubmit
	}: { initial?: Listing; submitLabel: string; onsubmit: (v: Record<string, unknown>) => Promise<void> } = $props();

	let f = $state(
		untrack(() => ({
			title: initial?.title ?? '',
			description: initial?.description ?? '',
			price: initial ? String(initial.price_minor / 100) : '',
			currency: initial?.currency ?? 'DKK',
			category: initial?.category ?? 'other',
			condition: initial?.condition ?? 'used',
			location: initial?.location ?? ''
		}))
	);
	let photos = $state<string[]>(untrack(() => initial?.media.map((x) => x.id) ?? []));
	let uploading = $state(0);
	let error = $state('');

	async function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const files = Array.from(input.files ?? []).slice(0, 10 - photos.length);
		input.value = '';
		uploading += files.length;
		await Promise.all(
			files.map((file) =>
				upload(file)
					.then((x) => photos.push(x.id))
					.catch((err) => (error = errorText(err)))
					.finally(() => uploading--)
			)
		);
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		try {
			const { price, ...rest } = f;
			await onsubmit({ ...rest, price_minor: Math.round(Number(price.replace(',', '.')) * 100), media_ids: photos });
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<form class="card pad stack" onsubmit={submit}>
	<div class="stack photos-wrap">
		<span class="lbl">{m.photos()}</span>
		<ul class="photos">
			{#each photos as id, i (id)}
				<li>
					<img src={mediaUrl(id)} alt="">
					<button type="button" aria-label={m.remove()} onclick={() => photos.splice(i, 1)}><X size={14} /></button>
				</li>
			{/each}
			{#each { length: uploading } as _, i (i)}
				<li class="ph">…</li>
			{/each}
			{#if photos.length + uploading < 10}
				<li>
					<label class="add"
						><ImagePlus size={22} /><input
							type="file"
							accept="image/*"
							multiple
							onchange={pick}
							class="visually-hidden"
						></label
					>
				</li>
			{/if}
		</ul>
		<span class="hint">{m.photos_hint()}</span>
	</div>
	<label>{m.title()}<input bind:value={f.title} required maxlength="120"></label>
	<div class="two">
		<label
			>{m.price()}<input inputmode="decimal" bind:value={f.price} required pattern={'[0-9]+([.,][0-9]{1,2})?'}></label
		>
		<label
			>{m.currency()}<select bind:value={f.currency}>
				<option>DKK</option>
				<option>EUR</option>
			</select></label
		>
		<label
			>{m.category()}<select bind:value={f.category}>
				{#each categories as c (c)}
					<option value={c}>{categoryLabel(c)}</option>
				{/each}
			</select></label
		>
		<label
			>{m.condition()}<select bind:value={f.condition}>
				{#each conditions as c (c)}
					<option value={c}>{conditionLabel(c)}</option>
				{/each}
			</select></label
		>
	</div>
	<label>{m.location()}<input bind:value={f.location} maxlength="120"></label>
	<label>{m.description()}<textarea bind:value={f.description} rows="5" maxlength="5000"></textarea></label>
	{#if error}
		<p class="error">{error}</p>
	{/if}
	<div><button class="btn primary" disabled={uploading > 0}>{submitLabel}</button></div>
</form>

<style>
	.photos-wrap {
		gap: var(--s2);
	}
	.lbl {
		font-size: 14px;
		font-weight: 500;
		color: var(--ink-2);
	}
	.photos {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
		gap: var(--s2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.photos li {
		position: relative;
		aspect-ratio: 1;
		border-radius: var(--r-sm);
		background: var(--sunk);
		overflow: hidden;
	}
	.photos li:first-child {
		outline: 2px solid var(--ink);
		outline-offset: -2px;
	}
	.photos li:last-child:has(.add) {
		outline: none;
	}
	.photos img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.photos button {
		position: absolute;
		top: 4px;
		right: 4px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6);
		color: #fff;
		cursor: pointer;
	}
	.ph {
		display: grid;
		place-items: center;
		color: var(--muted);
	}
	.add {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border: 1px dashed var(--line);
		border-radius: var(--r-sm);
		color: var(--muted);
		cursor: pointer;
	}
	.two {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: var(--s4);
	}
</style>
