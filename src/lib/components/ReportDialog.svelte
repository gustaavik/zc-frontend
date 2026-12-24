<script lang="ts">
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import { Button, Dialog, Field } from '#lib/ui/index.ts';

	let {
		open = $bindable(false),
		subjectType,
		subjectId,
		hint
	}: { open: boolean; subjectType: string; subjectId: string; hint?: string } = $props();
	let reason = $state('');
	let busy = $state(false);
	let error = $state('');
	const formId = $props.id();

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			await api('/reports', { method: 'POST', body: { subject_type: subjectType, subject_id: subjectId, reason } });
			open = false;
			reason = '';
			toast(m.report_sent());
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<Dialog bind:open title={m.report_title()}>
	<form id={formId} onsubmit={submit}>
		<Field label={m.report_reason()} {hint} {error}>
			{#snippet children(a)}
				<textarea {...a} bind:value={reason} required maxlength="1000"></textarea>
			{/snippet}
		</Field>
	</form>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (open = false)}>{m.cancel()}</Button>
		<Button variant="primary" type="submit" form={formId} loading={busy}>{m.send()}</Button>
	{/snippet}
</Dialog>
