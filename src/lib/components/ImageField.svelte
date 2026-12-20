<script lang="ts">
	import { ImagePlus } from '@lucide/svelte';
	import { errorText, mediaUrl, upload } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';

	// value: media id ('' clears). wide: cover-style preview.
	let { value = $bindable(), label, wide = false }: { value: string | null; label: string; wide?: boolean } = $props();
	let progress = $state<number | null>(null);
	let error = $state('');

	async function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		error = '';
		progress = 0;
		try {
			value = (await upload(file, (p) => (progress = p))).id;
		} catch (err) {
			error = errorText(err);
		}
		progress = null;
		input.value = '';
	}
</script>

<div class="field">
	<span class="lbl">{label}</span>
	<label class={['drop', wide && 'wide']} style:background-image={value ? `url(${mediaUrl(value)})` : undefined}>
		{#if progress !== null}
			<span class="tag">{m.uploading({ pct: Math.round(progress * 100) })}</span>
		{:else if !value}
			<ImagePlus size={22} />
		{:else}
			<span class="tag">{m.change()}</span>
		{/if}
		<input type="file" accept="image/*" onchange={pick} class="visually-hidden">
	</label>
	{#if value}
		<button type="button" class="clear small" onclick={() => (value = '')}>{m.remove()}</button>
	{/if}
	{#if error}
		<p class="error">{error}</p>
	{/if}
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		align-items: start;
	}
	.lbl {
		font-size: 14px;
		font-weight: 500;
		color: var(--ink-2);
	}
	.drop {
		display: grid;
		place-items: center;
		width: 96px;
		height: 96px;
		border: 1px dashed var(--line);
		border-radius: 50%;
		background: var(--sunk) center / cover;
		color: var(--muted);
		cursor: pointer;
	}
	.drop.wide {
		width: 100%;
		height: 140px;
		border-radius: var(--r);
	}
	.tag {
		padding: 2px 8px;
		border-radius: var(--r-sm);
		background: rgb(0 0 0 / 0.55);
		color: #fff;
		font-size: 12px;
	}
	.clear {
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
</style>
