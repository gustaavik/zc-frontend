<script lang="ts">
	import { ExternalLink, Flag, ShieldCheck, Trash2, X } from '@lucide/svelte';
	import { invalidateAll } from '$app/navigation';
	import { api, errorText } from '#lib/api.ts';
	import Time from '#lib/components/Time.svelte';
	import { flip, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import { Badge, Button, Card, EmptyState, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let busy = $state('');

	async function resolve(id: string, action: 'remove' | 'dismiss') {
		busy = id + action;
		try {
			await api(`/admin/reports/${id}`, { method: 'POST', body: { action } });
			await invalidateAll();
			toast(action === 'remove' ? m.deleted() : m.saved());
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = '';
		}
	}
</script>

<svelte:head><title>{m.admin_title()} · Zencial</title></svelte:head>

<PageHeader title={m.admin_title()} sub="{m.admin_reports()}: {data.reports.length}" />

<div class="list">
	{#each data.reports as r (r.id)}
		<div animate:flip out:slide>
			<Card tag="article">
				<div class="meta">
					<Badge tone="neutral">{r.subject_type}</Badge>
					<span><Flag size={13} /> {m.admin_reported_by({ name: r.reporter.display_name })}</span>
					<span><Time iso={r.created_at} /></span>
				</div>
				<p class="reason">“{r.reason}”</p>
				{#if r.subject}
					<blockquote>
						<p class="who">@{r.subject.author}</p>
						<p class="text">{r.subject.text}</p>
						{#if r.subject.link}
							<a href={r.subject.link}><ExternalLink size={14} /> {m.open()}</a>
						{/if}
					</blockquote>
				{:else}
					<p class="gone">{m.err_not_found()}</p>
				{/if}
				<div class="acts">
					<Button variant="danger" loading={busy === r.id + 'remove'} onclick={() => resolve(r.id, 'remove')}>
						<Trash2 size={16} /> {m.admin_remove()}
					</Button>
					<Button variant="ghost" loading={busy === r.id + 'dismiss'} onclick={() => resolve(r.id, 'dismiss')}>
						<X size={16} /> {m.admin_dismiss()}
					</Button>
				</div>
			</Card>
		</div>
	{:else}
		<Card><EmptyState icon={ShieldCheck} text={m.nothing_here()} /></Card>
	{/each}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--s4);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s3);
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.meta span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.reason {
		margin: var(--s3) 0;
		font-size: var(--fs-lg);
		font-weight: 600;
	}
	blockquote {
		margin: 0;
		padding: var(--s3) var(--s4);
		border-left: 3px solid var(--signal);
		border-radius: var(--r-sm);
		background: var(--surface-2);
	}
	.who {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.text {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	blockquote a {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: var(--s2);
		color: var(--brand);
		font-size: var(--fs-sm);
		font-weight: 600;
	}
	.gone {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.acts {
		display: flex;
		gap: var(--s2);
		margin-top: var(--s4);
	}
</style>
