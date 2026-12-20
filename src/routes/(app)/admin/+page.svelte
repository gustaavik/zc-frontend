<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import Time from '#lib/components/Time.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	async function resolve(id: string, action: 'remove' | 'dismiss') {
		await api(`/admin/reports/${id}`, { method: 'POST', body: { action } });
		invalidateAll();
	}
</script>

<svelte:head><title>{m.admin_title()} · Zencial</title></svelte:head>

<div class="page-head">
	<h1>{m.admin_title()}</h1>
	<span class="muted">{m.admin_reports()}: {data.reports.length}</span>
</div>

<div class="stack">
	{#each data.reports as r (r.id)}
		<article class="card pad stack">
			<p class="small muted">
				{r.subject_type} · {m.admin_reported_by({ name: r.reporter.display_name })} · <Time iso={r.created_at} />
			</p>
			<p class="reason">“{r.reason}”</p>
			{#if r.subject}
				<blockquote>
					<p class="small muted">@{r.subject.author}</p>
					<p class="text">{r.subject.text}</p>
					{#if r.subject.link}
						<a class="small" href={r.subject.link}>{m.open()} →</a>
					{/if}
				</blockquote>
			{:else}
				<p class="muted small">{m.err_not_found()}</p>
			{/if}
			<div class="row">
				<button class="btn danger" onclick={() => resolve(r.id, 'remove')}>{m.admin_remove()}</button>
				<button class="btn ghost" onclick={() => resolve(r.id, 'dismiss')}>{m.admin_dismiss()}</button>
			</div>
		</article>
	{:else}
		<p class="muted">{m.nothing_here()}</p>
	{/each}
</div>

<style>
	.reason {
		font-family: var(--serif);
		font-size: 18px;
	}
	blockquote {
		margin: 0;
		padding: var(--s3) var(--s4);
		border-left: 4px solid var(--line);
		background: var(--sunk);
	}
	.text {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
