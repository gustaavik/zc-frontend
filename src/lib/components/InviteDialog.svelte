<!-- Pick people to invite to an event or community, or take back an invite. -->
<script lang="ts">
	import { UserPlus } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { InviteCandidate } from '#lib/types.ts';
	import { Button, Dialog, UserRow } from '#lib/ui/index.ts';

	let {
		open = $bindable(false),
		path,
		load,
		canRemove = true,
		onremoved
	}: {
		open: boolean;
		/** Of the invites: /events/{id}/invites or /communities/{slug}/invites */
		path: string;
		load: () => Promise<InviteCandidate[]>;
		canRemove?: boolean;
		onremoved?: () => void;
	} = $props();

	let people = $state<InviteCandidate[] | null>(null);
	let picked = $state<string[]>([]);
	let busy = $state(false);

	async function reload() {
		try {
			people = await load();
		} catch (err) {
			people ??= [];
			toast(errorText(err), { tone: 'error' });
		}
	}
	$effect(() => {
		if (!open) return;
		untrack(() => {
			picked = [];
			reload();
		});
	});

	async function send() {
		busy = true;
		try {
			await api(path, { method: 'POST', body: { user_ids: picked } });
			picked = [];
			toast(m.event_invites_sent());
			await reload();
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = false;
		}
	}
	async function remove(id: string) {
		try {
			await api(`${path}/${id}`, { method: 'DELETE' });
			onremoved?.();
			await reload();
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		}
	}
</script>

<Dialog bind:open title={m.event_invite()}>
	{#if people && !people.length}
		<p class="muted">{m.nothing_here()}</p>
	{:else}
		<ul>
			{#each people ?? [] as { user, invited } (user.id)}
				<li>
					<UserRow {user}>
						{#snippet trailing()}
							{#if !invited}
								<input type="checkbox" bind:group={picked} value={user.id} aria-label={user.display_name}>
							{:else if canRemove}
								<Button size="sm" variant="ghost" onclick={() => remove(user.id)}>{m.event_uninvite()}</Button>
							{:else}
								<span class="muted">{m.invited()}</span>
							{/if}
						{/snippet}
					</UserRow>
				</li>
			{/each}
		</ul>
	{/if}
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (open = false)}>{m.cancel()}</Button>
		<Button variant="primary" loading={busy} disabled={!picked.length} onclick={send}>
			<UserPlus size={16} /> {m.event_invite()}{picked.length ? ` (${picked.length})` : ''}
		</Button>
	{/snippet}
</Dialog>

<style>
	.muted {
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		/* room for UserRow's negative side margin (hover bleed), so the scroller doesn't scroll sideways */
		margin: 0 calc(var(--s2) * -1);
		padding: 0 var(--s2);
		list-style: none;
		max-height: 60vh;
		overflow-y: auto;
	}
	input {
		width: 20px;
		height: 20px;
		accent-color: var(--brand);
	}
</style>
