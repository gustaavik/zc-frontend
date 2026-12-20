import { api } from '#lib/api.ts';
import type { Community } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => ({
	communities: (await api<Community[]>('/communities?mine=1&limit=50', { fetch })).filter(
		(c) => c.my_role !== 'pending'
	),
	communityId: url.searchParams.get('community') ?? ''
});
