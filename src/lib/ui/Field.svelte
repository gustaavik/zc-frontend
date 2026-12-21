<!-- A labelled form control. The label stays visible; hint and error sit under the control and are linked to it.
     Pass the control as children; it receives { id, 'aria-describedby', 'aria-invalid' } to spread on itself. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { slide } from '#lib/motion.ts';

	type A = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: 'true' };
	let { label, hint, error, children }: { label: string; hint?: string; error?: string; children: Snippet<[A]> } =
		$props();

	const id = $props.id();
	const describedby = $derived([hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined);
</script>

<div class="ui-field">
	<label for={id}>{label}</label>
	{@render children({ id, 'aria-describedby': describedby, 'aria-invalid': error ? 'true' : undefined })}
	{#if hint}
		<p class="hint" id="{id}-h">{hint}</p>
	{/if}
	{#if error}
		<p class="err" id="{id}-e" role="alert" transition:slide>{error}</p>
	{/if}
</div>

<style>
	.ui-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	label {
		color: var(--text);
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.hint {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.err {
		color: var(--danger);
		font-size: var(--fs-xs);
		font-weight: 500;
	}
</style>
