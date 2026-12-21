<script lang="ts">
	import { Globe, Lock } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Community } from '#lib/types.ts';
	import { Button, Card, Field, Notice, PageHeader } from '#lib/ui/index.ts';

	let f = $state({ name: '', slug: '', description: '', visibility: 'public' });
	let slugTouched = $state(false);
	let touched = $state<Record<string, boolean>>({});
	let error = $state('');
	let busy = $state(false);

	// Suggest an address from the name until the user edits it.
	const slugify = (s: string) =>
		s
			.toLowerCase()
			.replace(/æ/g, 'ae')
			.replace(/ø/g, 'oe')
			.replace(/å/g, 'aa')
			.normalize('NFKD')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
			.slice(0, 40);

	const errs = $derived({
		name: f.name.trim() ? '' : m.err_name_invalid(),
		slug: /^[a-z0-9-]{3,40}$/.test(f.slug) ? '' : m.err_slug_invalid()
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		touched = { name: true, slug: true };
		if (errs.name || errs.slug) {
			(e.currentTarget as HTMLFormElement).querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		busy = true;
		error = '';
		try {
			const c = await api<Community>('/communities', { method: 'POST', body: f });
			toast(m.saved());
			goto(`/c/${c.slug}`);
		} catch (err) {
			error = errorText(err);
			busy = false;
		}
	}
</script>

<svelte:head><title>{m.new_community()} · Zencial</title></svelte:head>

<PageHeader title={m.new_community()} />

<Card>
	<form class="form" onsubmit={submit} novalidate>
		<Field label={m.community_name()} error={touched.name ? errs.name : ''}>
			{#snippet children(a)}
				<input
					{...a}
					bind:value={f.name}
					oninput={() => !slugTouched && (f.slug = slugify(f.name))}
					onblur={() => (touched.name = true)}
					maxlength="80"
				>
			{/snippet}
		</Field>
		<Field label={m.community_slug()} hint={m.community_slug_hint()} error={touched.slug ? errs.slug : ''}>
			{#snippet children(a)}
				<div class="slug">
					<span>zencial.net/c/</span>
					<input {...a} bind:value={f.slug} oninput={() => (slugTouched = true)} onblur={() => (touched.slug = true)}>
				</div>
			{/snippet}
		</Field>
		<Field label={m.description()}>
			{#snippet children(a)}
				<textarea {...a} bind:value={f.description} maxlength="2000"></textarea>
			{/snippet}
		</Field>
		<fieldset>
			<legend>{m.visibility()}</legend>
			<div class="opts">
				<label class="opt">
					<input type="radio" bind:group={f.visibility} value="public">
					<span class="ic"><Globe size={20} /></span>
					<span><strong>{m.public()}</strong><span class="hint">{m.public_hint()}</span></span>
				</label>
				<label class="opt">
					<input type="radio" bind:group={f.visibility} value="private">
					<span class="ic"><Lock size={20} /></span>
					<span><strong>{m.private()}</strong><span class="hint">{m.private_hint()}</span></span>
				</label>
			</div>
		</fieldset>
		{#if error}
			<Notice tone="error">{error}</Notice>
		{/if}
		<div class="acts">
			<Button variant="ghost" type="button" onclick={() => history.back()}>{m.cancel()}</Button>
			<Button variant="primary" loading={busy}>{m.create()}</Button>
		</div>
	</form>
</Card>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
	}
	.slug {
		display: flex;
		align-items: center;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--r-sm);
		background: var(--surface-2);
	}
	.slug:focus-within {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 18%, transparent);
	}
	.slug span {
		padding-left: 14px;
		color: var(--text-3);
		white-space: nowrap;
	}
	.slug input {
		padding-left: 2px;
		border: 0 !important;
		background: none !important;
		box-shadow: none !important;
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 6px;
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: var(--s2);
	}
	.opt {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--s3);
		padding: var(--s4);
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		cursor: pointer;
		transition:
			border-color var(--t-fast) var(--ease-out),
			background-color var(--t-fast) var(--ease-out),
			box-shadow var(--t-fast) var(--ease-out);
	}
	.opt:hover {
		border-color: var(--border-strong);
	}
	.opt:has(:checked) {
		border-color: var(--brand);
		background: color-mix(in srgb, var(--brand-soft) 50%, transparent);
		box-shadow: inset 0 0 0 1px var(--brand);
	}
	.opt:has(:focus-visible) {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}
	.opt input {
		position: absolute;
		opacity: 0;
	}
	.ic {
		display: grid;
		flex: none;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--r-sm);
		background: var(--surface-2);
		color: var(--text-2);
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out);
	}
	.opt:has(:checked) .ic {
		background: var(--brand);
		color: var(--on-brand);
	}
	.opt strong {
		display: block;
	}
	.hint {
		display: block;
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.acts {
		display: flex;
		justify-content: flex-end;
		gap: var(--s2);
	}
</style>
