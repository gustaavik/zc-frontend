import { api } from '#lib/api.ts';
import { type Community, type Membership, supporterCommunity } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const [membership, community] = await Promise.all([
		api<Membership>('/me/membership', { fetch }),
		api<Community>(`/communities/${supporterCommunity}`, { fetch }).catch(() => null)
	]);
	return { membership, community };
};
