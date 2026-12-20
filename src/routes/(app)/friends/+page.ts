import { api } from '#lib/api.ts';
import type { UserRef } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url, parent }) => {
	const { me } = await parent();
	const userId = url.searchParams.get('user') ?? me.id;
	const [friends, requests] = await Promise.all([
		api<UserRef[]>(`/users/${userId}/friends`, { fetch }),
		userId === me.id ? api<{ incoming: UserRef[]; outgoing: UserRef[] }>('/friends/requests', { fetch }) : null
	]);
	return { friends, requests, own: userId === me.id };
};
