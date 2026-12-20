<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Event } from '#lib/types.ts';
	import EventForm from '../EventForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<div class="page-head"><h1>{m.new_event()}</h1></div>

<EventForm
	communities={data.communities}
	initial={{ community_id: data.communityId }}
	submitLabel={m.create()}
	onsubmit={async (v) => {
		const e = await api<Event>('/events', { method: 'POST', body: v });
		goto(`/events/${e.id}`);
	}}
/>
