<!-- The friendship action for a profile. Optimistic: the button changes at once and rolls back if the request fails. -->
<script lang="ts">
	import { Check, UserPlus, X } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Friendship } from '#lib/types.ts';
	import { Button, Dialog } from '#lib/ui/index.ts';

	let { userId, state: initial, size = 'md' }: { userId: string; state: Friendship; size?: 'sm' | 'md' } = $props();
	let rel = $state(untrack(() => initial));
	let confirming = $state(false);

	async function add() {
		const prev = rel;
		rel = prev === 'incoming' ? 'friends' : 'outgoing';
		try {
			rel = (await api<{ friendship: Friendship }>(`/friends/${userId}`, { method: 'POST' })).friendship;
			toast(rel === 'friends' ? m.friend_accepted() : m.friend_added());
		} catch (err) {
			rel = prev;
			toast(errorText(err), { tone: 'error' });
		}
	}
	async function remove() {
		const prev = rel;
		confirming = false;
		rel = 'none';
		try {
			await api(`/friends/${userId}`, { method: 'DELETE' });
		} catch (err) {
			rel = prev;
			toast(errorText(err), { tone: 'error' });
		}
	}
</script>

{#if rel === 'none'}
	<Button variant="primary" {size} onclick={add}><UserPlus size={16} /> {m.add_friend()}</Button>
{:else if rel === 'incoming'}
	<Button variant="primary" {size} onclick={add}><Check size={16} /> {m.accept()}</Button>
	<Button {size} onclick={remove}>{m.decline()}</Button>
{:else if rel === 'outgoing'}
	<Button variant="soft" {size} onclick={remove} title={m.cancel()}>{m.request_sent()} <X size={14} /></Button>
{:else if rel === 'friends'}
	<Button {size} onclick={() => (confirming = true)} title={m.unfriend()}
		><Check size={16} /> {m.friends_label()}</Button
	>
	<Dialog bind:open={confirming} title={m.unfriend()}>
		<p>{m.confirm_delete()}</p>
		{#snippet footer()}
			<Button variant="ghost" onclick={() => (confirming = false)}>{m.cancel()}</Button>
			<Button variant="danger" onclick={remove}>{m.unfriend()}</Button>
		{/snippet}
	</Dialog>
{/if}
