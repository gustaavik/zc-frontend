import { api } from '#lib/api.ts';
import type { Notification, UserRef } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const [notifications, requests] = await Promise.all([
		api<Notification[]>('/notifications?limit=50', { fetch }),
		// Only to know which friend requests still wait for an answer; the list still shows without it
		api<{ incoming: UserRef[] }>('/friends/requests', { fetch }).catch(() => ({ incoming: [] }))
	]);
	return { notifications, incoming: requests.incoming };
};
