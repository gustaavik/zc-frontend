import { api } from '#lib/api.ts';
import type { Event, Post, UserRef } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const [event, posts, attendees] = await Promise.all([
		api<Event>(`/events/${params.id}`, { fetch }),
		api<Post[]>(`/posts?target_type=event&target_id=${params.id}`, { fetch }),
		api<{ user: UserRef; status: string }[]>(`/events/${params.id}/attendees`, { fetch })
	]);
	return { event, posts, attendees };
};
