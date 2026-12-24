<!-- An admin suspends or warns someone. Both email the person the reason and the note. -->
<script lang="ts">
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
		kind: 'suspend' | 'warn';
		user: { id: string; handle: string };
		ondone: () => unknown;
	} = $props();
	let f = $state({ reason: 'name', days: 0, note: '' });
	let busy = $state(false);
	let error = $state('');
	const formId = $props.id();
	const name = $derived(`@${user.handle}`);

	// Each opening starts clean, or a note could go to the wrong person
	$effect(() => {
		if (open) {
			f = { reason: 'name', days: 0, note: '' };
			error = '';
		}
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const { reason, note, days } = f;
			if (kind === 'warn') await api(`/admin/users/${user.id}/warn`, { method: 'POST', body: { reason, note } });
			else await api(`/admin/users/${user.id}/revoke`, { method: 'POST', body: { reason, note, days } });
			open = false;
			toast(kind === 'warn' ? m.mod_warned() : m.access_revoked());
			await ondone();
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<Dialog bind:open title={kind === 'warn' ? m.mod_warn_title({ name }) : m.access_revoke_title({ name })}>
	<p>{kind === 'warn' ? m.mod_warn_text() : m.access_revoke_text()}</p>
	<form id={formId} onsubmit={submit}>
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
		<Button variant="danger" type="submit" form={formId} loading={busy}>
			{kind === 'warn' ? m.mod_warn() : m.access_revoke()}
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
