import { api } from '#lib/api.ts';
import type { Address, Listing } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const [listing, address] = await Promise.all([
		api<Listing>(`/listings/${params.id}`, { fetch }),
		api<Address | null>('/me/address', { fetch })
	]);
	return { listing, address };
};
