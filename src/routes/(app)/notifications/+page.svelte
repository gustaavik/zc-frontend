<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import NotificationList from '#lib/components/NotificationList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { live } from '#lib/realtime.svelte.ts';
	import { Card, PageHeader } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let seen = $state(false);
	const pending = $derived(new Set(data.incoming.map((u) => u.id)));

	// Marked read on arrival; the unread bar fades a moment later so the reader still sees what's new
	onMount(() => {
		api('/notifications/read', { method: 'POST' }).then(
			() => (live.notifications = 0),
			() => {}
		);
		const t = setTimeout(() => (seen = true), 2500);
		return () => clearTimeout(t);
	});
</script>

<svelte:head><title>{m.notifications_title()} · Zencial</title></svelte:head>

<PageHeader title={m.notifications_title()} />

<Card flush>
	<div class="pad"><NotificationList items={data.notifications} {pending} {seen} grouped /></div>
</Card>

<style>
	.pad {
		padding-top: var(--s2);
	}
</style>
