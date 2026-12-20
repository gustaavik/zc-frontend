<script lang="ts">
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Dialog from './Dialog.svelte';

	let {
		open = $bindable(false),
		subjectType,
		subjectId
	}: { open: boolean; subjectType: string; subjectId: string } = $props();
	let reason = $state('');
	let done = $state(false);
	let error = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		try {
			await api('/reports', { method: 'POST', body: { subject_type: subjectType, subject_id: subjectId, reason } });
			done = true;
		} catch (err) {
			error = errorText(err);
		}
	}
</script>

<Dialog bind:open title={m.report_title()}>
	{#if done}
		<p>{m.report_sent()}</p>
		<div class="row end">
			<button class="btn" onclick={() => ((open = false), (done = false), (reason = ''))}>{m.ok()}</button>
		</div>
	{:else}
		<form class="stack" onsubmit={submit}>
			<label>{m.report_reason()}<textarea bind:value={reason} required maxlength="1000"></textarea></label>
			{#if error}
				<p class="error">{error}</p>
			{/if}
			<div class="row end">
				<button type="button" class="btn ghost" onclick={() => (open = false)}>{m.cancel()}</button>
				<button class="btn primary">{m.send()}</button>
			</div>
		</form>
	{/if}
</Dialog>

<style>
	.end {
		justify-content: flex-end;
		margin-top: var(--s4);
	}
</style>
