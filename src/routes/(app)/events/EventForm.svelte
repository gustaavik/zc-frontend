<script lang="ts">
	import { untrack } from 'svelte';
	import { errorText } from '#lib/api.ts';
	import ImageField from '#lib/components/ImageField.svelte';
	import { toLocalInput } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community, Event } from '#lib/types.ts';
	import { Button, Card, Field, Notice } from '#lib/ui/index.ts';

	type Values = {
		title: string;
		description: string;
		location: string;
		starts_at: string;
		ends_at: string;
		cover_id: string | null;
		community_id: string;
		visibility: 'public' | 'invite_only';
	};
	let {
		initial,
		communities = [],
		submitLabel,
		onsubmit,
		oncancel
	}: {
		initial?: Partial<Event> & { community_id?: string };
		communities?: Community[];
		submitLabel: string;
		onsubmit: (v: Record<string, unknown>) => Promise<void>;
		oncancel?: () => void;
	} = $props();

	let f = $state<Values>(
		untrack(() => ({
			title: initial?.title ?? '',
			description: initial?.description ?? '',
			location: initial?.location ?? '',
			starts_at: toLocalInput(initial?.starts_at ?? null),
			ends_at: toLocalInput(initial?.ends_at ?? null),
			cover_id: initial?.cover_id ?? null,
			community_id: initial?.community_id ?? '',
			visibility: initial?.visibility ?? 'public'
		}))
	);
	// Community events invite the community's members, others the host's friends
	const communityName = $derived(communities.find((c) => c.id === f.community_id)?.name ?? initial?.community?.name);
	const inviteHint = $derived(
		communityName ? m.event_invite_only_hint_community({ name: communityName }) : m.event_invite_only_hint()
	);
	let error = $state('');
	let busy = $state(false);
	let touched = $state<Record<string, boolean>>({});
	const errs = $derived({
		title: f.title.trim() ? '' : m.err_event_invalid(),
		starts_at: f.starts_at ? '' : m.err_event_invalid(),
		ends_at:
			f.starts_at && f.ends_at && new Date(f.ends_at) < new Date(f.starts_at) ? m.err_event_end_before_start() : ''
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		touched = { title: true, starts_at: true, ends_at: true };
		if (errs.title || errs.starts_at || errs.ends_at) {
			(e.currentTarget as HTMLFormElement).querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		error = '';
		busy = true;
		try {
			await onsubmit({
				...f,
				starts_at: new Date(f.starts_at).toISOString(),
				ends_at: f.ends_at ? new Date(f.ends_at).toISOString() : null,
				community_id: f.community_id || null
			});
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<Card>
	<form class="form" onsubmit={submit} novalidate>
		<ImageField bind:value={f.cover_id} label={m.cover()} wide />
		<Field label={m.title()} error={touched.title ? errs.title : ''}>
			{#snippet children(a)}
				<input {...a} bind:value={f.title} maxlength="120" onblur={() => (touched.title = true)}>
			{/snippet}
		</Field>
		<div class="two">
			<Field label={m.starts()} error={touched.starts_at ? errs.starts_at : ''}>
				{#snippet children(a)}
					<input {...a} type="datetime-local" bind:value={f.starts_at} onblur={() => (touched.starts_at = true)}>
				{/snippet}
			</Field>
			<Field label={m.ends()} error={touched.ends_at ? errs.ends_at : ''}>
				{#snippet children(a)}
					<input
						{...a}
						type="datetime-local"
						bind:value={f.ends_at}
						min={f.starts_at}
						onblur={() => (touched.ends_at = true)}
					>
				{/snippet}
			</Field>
		</div>
		<Field label={m.location()}>
			{#snippet children(a)}
				<input {...a} bind:value={f.location} maxlength="200">
			{/snippet}
		</Field>
		<Field label={m.description()}>
			{#snippet children(a)}
				<textarea {...a} bind:value={f.description} maxlength="5000" rows="5"></textarea>
			{/snippet}
		</Field>
		<Field label={m.visibility()} hint={f.visibility === 'invite_only' ? inviteHint : undefined}>
			{#snippet children(a)}
				<select {...a} bind:value={f.visibility}>
					<option value="public">{m.public()}</option>
					<option value="invite_only">{m.event_invite_only()}</option>
				</select>
			{/snippet}
		</Field>
		{#if communities.length}
			<Field label={m.community_optional()}>
				{#snippet children(a)}
					<select {...a} bind:value={f.community_id}>
						<option value="">{m.none()}</option>
						{#each communities as c (c.id)}
							<option value={c.id}>{c.name}</option>
						{/each}
					</select>
				{/snippet}
			</Field>
		{/if}
		{#if error}
			<Notice tone="error">{error}</Notice>
		{/if}
		<div class="acts">
			{#if oncancel}
				<Button variant="ghost" type="button" onclick={oncancel}>{m.cancel()}</Button>
			{/if}
			<Button variant="primary" loading={busy}>{submitLabel}</Button>
		</div>
	</form>
</Card>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--s5);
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
