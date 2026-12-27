<script lang="ts">
	import { Camera, ImagePlus } from '@lucide/svelte';
	import { errorText, mediaUrl, upload } from '#lib/api.ts';
	import { COVER, type Edit } from '#lib/crop.ts';
	import { fade } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import ImageEditor from './ImageEditor.svelte';

	// value: media id ('' clears). A round picture, unless it is a cover (wide) or a group's picture (square).
	let {
		value = $bindable(),
		label,
		wide = false,
		square = false
	}: { value: string | null; label: string; wide?: boolean; square?: boolean } = $props();
	let progress = $state<number | null>(null);
	let error = $state('');
	let picked = $state.raw<File>();
	let editing = $state(false);
	const id = $props.id();

	async function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		// A GIF would stop moving, and most browsers can't read a HEIC: the server takes both as they are.
		const readable =
			file.type !== 'image/gif' &&
			(await createImageBitmap(file).then(
				(img) => (img.close(), true),
				() => false
			));
		if (!readable) return send(file);
		picked = file;
		editing = true;
	}

	async function send(file: File, edit?: Edit) {
		error = '';
		progress = 0;
		try {
			value = (await upload(file, (p) => (progress = p), false, edit)).id;
		} catch (err) {
			error = errorText(err);
		}
		progress = null;
	}
</script>

<div class="field">
	<span class="lbl" id="{id}-l">{label}</span>
	<label
		class={['drop', wide && 'wide', square && 'square', value && 'has']}
		style:background-image={value ? `url(${mediaUrl(value)})` : undefined}
	>
		{#if progress !== null}
			<span class="prog" style:--p={progress} transition:fade></span>
		{:else}
			<span class="hint">
				{#if value}
					<Camera size={20} /> {m.change()}
				{:else}
					<ImagePlus size={24} />
				{/if}
			</span>
		{/if}
		<input type="file" accept="image/*" onchange={pick} class="visually-hidden" aria-labelledby="{id}-l">
	</label>
	{#if value}
		<button type="button" class="clear" onclick={() => (value = '')}>{m.remove()}</button>
	{/if}
	{#if error}
		<p class="error" role="alert">{error}</p>
	{/if}
</div>

{#if picked}
	<ImageEditor
		bind:open={editing}
		file={picked}
		ratio={wide ? COVER : 1}
		round={!wide && !square}
		onsave={(file, edit) => void send(file, edit)}
	/>
{/if}

<style>
	.field {
		display: flex;
		flex-direction: column;
		align-items: start;
		gap: 6px;
	}
	.lbl {
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.drop {
		position: relative;
		display: grid;
		place-items: center;
		width: 104px;
		height: 104px;
		overflow: hidden;
		border: 2px dashed var(--border-strong);
		border-radius: 50%;
		background: var(--surface-2) center / cover border-box;
		color: var(--text-3);
		cursor: pointer;
		transition:
			border-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out);
	}
	.drop:hover {
		border-color: var(--brand);
		color: var(--brand);
	}
	.drop:focus-within {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}
	.drop.has {
		border-style: solid;
		border-color: transparent;
	}
	.wide {
		width: 100%;
		height: auto;
		aspect-ratio: 5 / 2;
		border-radius: var(--r-md);
	}
	.square {
		border-radius: var(--r-lg);
	}
	.hint {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: var(--fs-xs);
		font-weight: 600;
	}
	.has .hint {
		padding: 6px 12px;
		border-radius: var(--r-pill);
		background: rgb(0 0 0 / 0.55);
		color: #fff;
		opacity: 0;
		transition: opacity var(--t-base) var(--ease-out);
	}
	.has:hover .hint,
	.has:focus-within .hint {
		opacity: 1;
	}
	.prog {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: conic-gradient(var(--brand) calc(var(--p) * 1turn), var(--border) 0);
		mask: radial-gradient(circle, transparent 14px, #000 15px);
	}
	.clear {
		padding: 0;
		border: 0;
		background: none;
		color: var(--text-3);
		font-size: var(--fs-xs);
		font-weight: 600;
		cursor: pointer;
	}
	.clear:hover {
		color: var(--danger);
	}
	.error {
		color: var(--danger);
		font-size: var(--fs-xs);
	}
</style>
