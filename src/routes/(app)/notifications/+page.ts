import { api } from '#lib/api.ts';
import type { Notification } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({
	notifications: await api<Notification[]>('/notifications?limit=50', { fetch })
});
