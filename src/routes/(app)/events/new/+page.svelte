<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Event } from '#lib/types.ts';
	import { PageHeader } from '#lib/ui/index.ts';
	import EventForm from '../EventForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.new_event()} · Zencial</title></svelte:head>

<PageHeader title={m.new_event()} />
<EventForm
	communities={data.communities}
	initial={{ community_id: data.communityId }}
	submitLabel={m.create()}
	oncancel={() => history.back()}
	onsubmit={async (v) => {
		const e = await api<Event>('/events', { method: 'POST', body: v });
		toast(m.saved());
		goto(`/events/${e.id}`);
	}}
/>
