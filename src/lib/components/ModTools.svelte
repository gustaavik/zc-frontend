<!-- For admins, on someone's profile: what happened before, and what can be done now. -->
<script lang="ts">
	import { Pencil, RotateCcw, Trash2, TriangleAlert, UserX } from '@lucide/svelte';
	import { api, errorText } from '#lib/api.ts';
	import { dateShort } from '#lib/format.ts';
	import { type History, kindLabel, reasonLabel, statusLabel } from '#lib/moderation.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import { Badge, Button, Card, Dialog, Field, Skeleton } from '#lib/ui/index.ts';
	import SanctionDialog from './SanctionDialog.svelte';
	import Time from './Time.svelte';

	let {
		user,
		onremoved,
		onrenamed
	}: {
		user: { id: string; handle: string; display_name: string };
		onremoved: () => unknown;
		onrenamed: (handle: string) => unknown;
	} = $props();
	let h = $state<History | null>(null);
	let kind = $state<'suspend' | 'warn' | 'rename'>('suspend');
	let sanctioning = $state(false);
	let removing = $state(false);
	let typed = $state('');
	let busy = $state('');

	async function load() {
		try {
			h = await api<History>(`/admin/users/${user.id}`);
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		}
	}
	$effect(() => {
		load();
	});

	function ask(k: typeof kind) {
		kind = k;
		sanctioning = true;
	}

	async function done(handle: string) {
		await load();
		if (kind === 'rename') await onrenamed(handle);
	}

	async function act(key: string, path: string, done: string) {
		busy = key;
		try {
			await api(`/admin/users/${user.id}/${path}`, { method: 'DELETE' });
			removing = false;
			toast(done);
			await load();
			return true;
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
			return false;
		} finally {
			busy = '';
		}
	}
	async function removeAll() {
		if (await act('content', 'content', m.deleted())) await onremoved();
	}
</script>

<Card title={m.admin_title()}>
	{#snippet action()}
		{#if h}
			<Badge tone={h.revoked ? 'soft' : 'neutral'}>
				{!h.revoked ? m.mod_active() : h.until ? m.mod_until({ date: dateShort(h.until) }) : m.access_revoked()}
			</Badge>
		{/if}
	{/snippet}
	{#if !h}
		<Skeleton h="44px" />
	{:else}
		<div class="acts">
			{#if h.revoked}
				<Button loading={busy === 'restore'} onclick={() => act('restore', 'revoke', m.saved())}>
					<RotateCcw size={16} /> {m.access_restore()}
				</Button>
			{:else}
				<Button variant="danger" onclick={() => ask('suspend')}><UserX size={16} /> {m.access_revoke()}</Button>
			{/if}
			<Button onclick={() => ask('warn')}><TriangleAlert size={16} /> {m.mod_warn()}</Button>
			<Button onclick={() => ask('rename')}><Pencil size={16} /> {m.mod_rename()}</Button>
			<Button
				variant="danger"
				onclick={() => {
					typed = '';
					removing = true;
				}}
			>
				<Trash2 size={16} /> {m.mod_remove_all()}
			</Button>
		</div>
		<ul>
			{#each h.sanctions as x}
				<li>
					<strong>{x.until ? m.mod_until({ date: dateShort(x.until) }) : kindLabel(x.kind)}</strong>
					{#if x.reason}
						· {reasonLabel(x.reason)}
					{/if}
					<span class="meta">
						<Time iso={x.created_at} />
						{#if x.by}
							{m.mod_by({ name: x.by.display_name })}
						{/if}
					</span>
					{#if x.note}
						<p>{x.note}</p>
					{/if}
				</li>
			{/each}
			{#each h.reports as r}
				<li>
					<strong>{m.mod_report({ type: r.subject_type })}</strong>
					· {statusLabel(r.status)}
					<span class="meta"><Time iso={r.created_at} /></span>
					<p>“{r.reason}”</p>
				</li>
			{/each}
			{#if !h.sanctions.length && !h.reports.length}
				<li class="meta">{m.mod_clean()}</li>
			{/if}
		</ul>
	{/if}
</Card>

<SanctionDialog bind:open={sanctioning} {kind} {user} ondone={done} />

<Dialog bind:open={removing} title={m.mod_remove_all()}>
	<p>{m.mod_remove_all_text()}</p>
	<Field label={m.mod_remove_all_confirm({ name: user.handle })}>
		{#snippet children(a)}
			<input {...a} bind:value={typed} autocomplete="off" autocapitalize="none">
		{/snippet}
	</Field>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (removing = false)}>{m.cancel()}</Button>
		<Button variant="danger" loading={busy === 'content'} disabled={typed !== user.handle} onclick={removeAll}>
			<Trash2 size={16} /> {m.mod_remove_all()}
		</Button>
	{/snippet}
</Dialog>

<style>
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
	ul {
		margin: var(--s4) 0 0;
		padding: 0;
		list-style: none;
		font-size: var(--fs-sm);
	}
	li {
		padding: var(--s2) 0;
		border-top: 1px solid var(--border);
	}
	p {
		color: var(--text-2);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.meta {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
</style>
