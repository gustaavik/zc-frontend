<script lang="ts">
	import { untrack } from 'svelte';
	import { errorText } from '#lib/api.ts';
	import ImageField from '#lib/components/ImageField.svelte';
	import { toLocalInput } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community, Event } from '#lib/types.ts';

	type Values = {
		title: string;
		description: string;
		location: string;
		starts_at: string;
		ends_at: string;
		cover_id: string | null;
		community_id: string;
	};
	let {
		initial,
		communities = [],
		submitLabel,
		onsubmit
	}: {
		initial?: Partial<Event> & { community_id?: string };
		communities?: Community[];
		submitLabel: string;
		onsubmit: (v: Record<string, unknown>) => Promise<void>;
	} = $props();

	let f = $state<Values>(
		untrack(() => ({
			title: initial?.title ?? '',
			description: initial?.description ?? '',
			location: initial?.location ?? '',
			starts_at: toLocalInput(initial?.starts_at ?? null),
			ends_at: toLocalInput(initial?.ends_at ?? null),
			cover_id: initial?.cover_id ?? null,
			community_id: initial?.community_id ?? ''
		}))
	);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		try {
			await onsubmit({
				...f,
				starts_at: new Date(f.starts_at).toISOString(),
				ends_at: f.ends_at ? new Date(f.ends_at).toISOString() : null,
				community_id: f.community_id || null
			});
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<form class="card pad stack" onsubmit={submit}>
	<ImageField bind:value={f.cover_id} label={m.cover()} wide />
	<label>{m.title()}<input bind:value={f.title} required maxlength="120"></label>
	<div class="two">
		<label>{m.starts()}<input type="datetime-local" bind:value={f.starts_at} required></label>
		<label>{m.ends()}<input type="datetime-local" bind:value={f.ends_at} min={f.starts_at}></label>
	</div>
	<label>{m.location()}<input bind:value={f.location} maxlength="200"></label>
	<label>{m.description()}<textarea bind:value={f.description} maxlength="5000" rows="5"></textarea></label>
	{#if communities.length}
		<label>
			{m.community_optional()}
			<select bind:value={f.community_id}>
				<option value="">{m.none()}</option>
				{#each communities as c (c.id)}
					<option value={c.id}>{c.name}</option>
				{/each}
			</select>
		</label>
	{/if}
	{#if error}
		<p class="error">{error}</p>
	{/if}
	<div><button class="btn primary">{submitLabel}</button></div>
</form>

<style>
	.two {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: var(--s4);
	}
</style>
