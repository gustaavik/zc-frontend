<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Listing } from '#lib/types.ts';
	import { PageHeader } from '#lib/ui/index.ts';
	import ListingForm from '../ListingForm.svelte';
</script>

<svelte:head><title>{m.new_listing()} · Zencial</title></svelte:head>

<PageHeader title={m.new_listing()} />
<ListingForm
	submitLabel={m.create()}
	oncancel={() => history.back()}
	onsubmit={async (v) => {
		const l = await api<Listing>('/listings', { method: 'POST', body: v });
		toast(m.posted());
		goto(`/marketplace/${l.id}`);
	}}
/>
