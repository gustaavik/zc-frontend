<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Listing } from '#lib/types.ts';
	import ListingForm from '../ListingForm.svelte';
</script>

<div class="page-head"><h1>{m.new_listing()}</h1></div>
<ListingForm
	submitLabel={m.create()}
	onsubmit={async (v) => {
		const l = await api<Listing>('/listings', { method: 'POST', body: v });
		goto(`/marketplace/${l.id}`);
	}}
/>
