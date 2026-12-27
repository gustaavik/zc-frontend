<!-- An admin suspends, warns or renames someone. All email the person the reason and the note. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import { reasonLabel, reasons } from '#lib/moderation.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import { Button, Dialog, Field } from '#lib/ui/index.ts';

	let {
		open = $bindable(false),
		kind,
		user,
		ondone
	}: {
		open: boolean;
		kind: 'suspend' | 'warn' | 'rename';
		user: { id: string; handle: string; display_name?: string };
		ondone: (handle: string) => unknown; // the new one after a rename
	} = $props();
	const blank = () => ({
		reason: 'name',
		days: 0,
		note: '',
		handle: user.handle,
		display_name: user.display_name ?? ''
	});
	let f = $state(untrack(blank));
	let busy = $state(false);
	let error = $state('');
	const formId = $props.id();
	const name = $derived(`@${user.handle}`);
	const text = $derived(
		{
			suspend: { title: m.access_revoke_title({ name }), about: m.access_revoke_text(), act: m.access_revoke() },
			warn: { title: m.mod_warn_title({ name }), about: m.mod_warn_text(), act: m.mod_warn() },
			rename: { title: m.mod_rename_title({ name }), about: m.mod_rename_text(), act: m.mod_rename() }
		}[kind]
	);
	const unchanged = $derived(
		kind === 'rename' && f.handle === user.handle && f.display_name.trim() === user.display_name
	);

	// Each opening starts clean, or a note could go to the wrong person
	$effect(() => {
		if (open) {
			f = untrack(blank);
			error = '';
		}
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const { reason, note, days, handle, display_name } = f;
			if (kind === 'warn') await api(`/admin/users/${user.id}/warn`, { method: 'POST', body: { reason, note } });
			else if (kind === 'rename')
				await api(`/admin/users/${user.id}/rename`, { method: 'POST', body: { reason, note, handle, display_name } });
			else await api(`/admin/users/${user.id}/revoke`, { method: 'POST', body: { reason, note, days } });
			open = false;
			toast({ suspend: m.access_revoked, warn: m.mod_warned, rename: m.mod_renamed }[kind]());
			await ondone(handle);
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<Dialog bind:open title={text.title}>
	<p>{text.about}</p>
	<form id={formId} onsubmit={submit}>
		{#if kind === 'rename'}
			<Field label={m.display_name()}>
				{#snippet children(a)}
					<input {...a} bind:value={f.display_name} maxlength="80" required autocomplete="off">
				{/snippet}
			</Field>
			<Field label={m.handle()} hint={m.handle_hint()}>
				{#snippet children(a)}
					<input
						{...a}
						bind:value={f.handle}
						maxlength="30"
						required
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
					>
				{/snippet}
			</Field>
		{/if}
		<Field label={m.mod_reason()} hint={kind === 'suspend' && f.reason === 'name' ? m.mod_name_hint() : undefined}>
			{#snippet children(a)}
				<select {...a} bind:value={f.reason}>
					{#each reasons as r}
						<option value={r}>{reasonLabel(r)}</option>
					{/each}
				</select>
			{/snippet}
		</Field>
		{#if kind === 'suspend' && f.reason !== 'name'}
			<Field label={m.mod_length()}>
				{#snippet children(a)}
					<select {...a} bind:value={f.days}>
						<option value={7}>{m.mod_length_days({ days: 7 })}</option>
						<option value={30}>{m.mod_length_days({ days: 30 })}</option>
						<option value={0}>{m.mod_length_open()}</option>
					</select>
				{/snippet}
			</Field>
		{/if}
		<Field label={m.mod_note()} hint={m.mod_note_hint()} {error}>
			{#snippet children(a)}
				<textarea {...a} bind:value={f.note} maxlength="1000" required={f.reason === 'other'}></textarea>
			{/snippet}
		</Field>
	</form>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (open = false)}>{m.cancel()}</Button>
		<Button variant="danger" type="submit" form={formId} loading={busy} disabled={unchanged}>
			{text.act}
		</Button>
	{/snippet}
</Dialog>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
</style>
