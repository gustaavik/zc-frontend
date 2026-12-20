<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Time from '#lib/components/Time.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { live } from '#lib/realtime.svelte.ts';
	import type { Notification } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	onMount(async () => {
		await api('/notifications/read', { method: 'POST' });
		live.notifications = 0;
	});

	function text(n: Notification) {
		const name = n.actor?.display_name ?? 'Zencial';
		const fn = (m as unknown as Record<string, (p: { name: string }) => string>)['notif_' + n.kind];
		return fn ? fn({ name }) : n.kind;
	}
	function href(n: Notification) {
		if (n.subject_type === 'post') return `/p/${n.subject_id}`;
		if (n.subject_type === 'order') return `/marketplace/orders/${n.subject_id}`;
		return n.actor ? `/u/${n.actor.handle}` : '/';
	}
</script>

<svelte:head><title>{m.notifications_title()} · Zencial</title></svelte:head>

<div class="page-head"><h1>{m.notifications_title()}</h1></div>

<div class="card list-divided">
	{#each data.notifications as n (n.id)}
		<a class={['n', !n.read && 'new']} href={href(n)}>
			{#if n.actor}
				<Avatar user={n.actor} size={40} />
			{/if}
			<span class="txt">
				<span>{text(n)}</span>
				<span class="small muted"><Time iso={n.created_at} /></span>
			</span>
		</a>
	{:else}
		<p class="pad muted">{m.nothing_here()}</p>
	{/each}
</div>

<style>
	.n {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3) var(--s4);
		text-decoration: none;
	}
	.n:hover {
		background: var(--sunk);
	}
	.new {
		background: var(--accent-soft);
	}
	.txt {
		display: flex;
		flex-direction: column;
	}
</style>
