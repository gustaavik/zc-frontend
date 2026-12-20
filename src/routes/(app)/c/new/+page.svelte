<script lang="ts">
	import { goto } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community } from '#lib/types.ts';

	let f = $state({ name: '', slug: '', description: '', visibility: 'public' });
	let slugTouched = $state(false);
	let error = $state('');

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

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		try {
			const c = await api<Community>('/communities', { method: 'POST', body: f });
			goto(`/c/${c.slug}`);
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<div class="page-head"><h1>{m.new_community()}</h1></div>

<form class="card pad stack" onsubmit={submit}>
	<label
		>{m.community_name()}<input
			bind:value={f.name}
			oninput={() => !slugTouched && (f.slug = slugify(f.name))}
			required
			maxlength="80"
		></label
	>
	<label>
		{m.community_slug()}
		<span class="row slug"
			><span class="muted">zencial.net/c/</span><input
				bind:value={f.slug}
				oninput={() => (slugTouched = true)}
				required
				pattern={'[a-z0-9-]{3,40}'}
			></span
		>
		<span class="hint">{m.community_slug_hint()}</span>
	</label>
	<label>{m.description()}<textarea bind:value={f.description} maxlength="2000"></textarea></label>
	<fieldset class="stack">
		<legend>{m.visibility()}</legend>
		<label class="opt"
			><input type="radio" bind:group={f.visibility} value="public"><span
				><strong>{m.public()}</strong><br><span class="hint">{m.public_hint()}</span></span
			></label
		>
		<label class="opt"
			><input type="radio" bind:group={f.visibility} value="private"><span
				><strong>{m.private()}</strong><br><span class="hint">{m.private_hint()}</span></span
			></label
		>
	</fieldset>
	{#if error}
		<p class="error">{error}</p>
	{/if}
	<div><button class="btn primary">{m.create()}</button></div>
</form>

<style>
	.slug {
		gap: 0;
	}
	.slug input {
		flex: 1;
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		gap: var(--s2);
	}
	legend {
		margin-bottom: var(--s2);
		font-size: 14px;
		font-weight: 500;
		color: var(--ink-2);
	}
	.opt {
		flex-direction: row;
		align-items: start;
		gap: var(--s3);
		padding: var(--s3);
		border: 1px solid var(--line);
		border-radius: var(--r-sm);
		color: var(--ink);
		cursor: pointer;
	}
	.opt input {
		margin-top: 4px;
	}
</style>
