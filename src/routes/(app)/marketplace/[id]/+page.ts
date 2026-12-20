import { api } from '#lib/api.ts';
import type { Listing } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => ({
	listing: await api<Listing>(`/listings/${params.id}`, { fetch })
});
