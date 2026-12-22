import { error } from '@sveltejs/kit';
import { api } from '#lib/api.ts';
import type { PageLoad } from './$types';

export type Day = { day: string; signups: number; active: number; messages: number };

type Stats = {
	users: number;
	users_7d: number;
	users_30d: number;
	active_1d: number;
	active_7d: number;
	active_30d: number;
	online_now: number;
	avg_minutes: number;
	messages: number;
	messages_7d: number;
	messages_30d: number;
	posts: number;
	posts_30d: number;
	comments: number;
	comments_30d: number;
	days: Day[];
};

export const load: PageLoad = async ({ fetch, parent }) => {
	if (!(await parent()).me.is_admin) error(403, 'forbidden');
	return { stats: await api<Stats>('/admin/analytics', { fetch }) };
};
