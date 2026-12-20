<script lang="ts">
	import { Check } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Friendship } from '#lib/types.ts';

	let { userId, state: initial }: { userId: string; state: Friendship } = $props();
	let rel = $state(untrack(() => initial));
	let busy = $state(false);

	async function add() {
		busy = true;
		rel = (await api<{ friendship: Friendship }>(`/friends/${userId}`, { method: 'POST' })).friendship;
		busy = false;
	}
	async function remove() {
		if (rel === 'friends' && !confirm(m.unfriend() + '?')) return;
		busy = true;
		await api(`/friends/${userId}`, { method: 'DELETE' });
		rel = 'none';
		busy = false;
	}
</script>

{#if rel === 'none'}
	<button class="btn primary" onclick={add} disabled={busy}>{m.add_friend()}</button>
{:else if rel === 'incoming'}
	<button class="btn primary" onclick={add} disabled={busy}>{m.accept()}</button>
	<button class="btn" onclick={remove} disabled={busy}>{m.decline()}</button>
{:else if rel === 'outgoing'}
	<button class="btn" onclick={remove} disabled={busy} title={m.cancel()}>{m.request_sent()}</button>
{:else if rel === 'friends'}
	<button class="btn" onclick={remove} disabled={busy} title={m.unfriend()}>
		<Check size={16} /> {m.friends_label()}
	</button>
{/if}
