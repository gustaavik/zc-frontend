import { api } from '#lib/api.ts';
import type { Community, Event, Listing, Post, UserRef } from '#lib/types.ts';
import type { PageLoad } from './$types';

type Member = { user: UserRef; role: string };

export const load: PageLoad = async ({ fetch, params, url }) => {
	const c = await api<Community>(`/communities/${params.slug}`, { fetch });
	const tab = url.searchParams.get('tab') ?? 'posts';
	const member = c.my_role && c.my_role !== 'pending';
	const canSee = c.visibility === 'public' || member;
	const isMod = c.my_role === 'owner' || c.my_role === 'moderator';
	const [posts, members, pending, events, listings] = await Promise.all([
		canSee && tab === 'posts'
			? api<Post[]>(`/posts?target_type=community&target_id=${c.id}`, { fetch })
			: ([] as Post[]),
		tab === 'members' ? api<Member[]>(`/communities/${c.slug}/members`, { fetch }) : ([] as Member[]),
		isMod && tab === 'members'
			? api<Member[]>(`/communities/${c.slug}/members?status=pending`, { fetch })
			: ([] as Member[]),
		canSee && tab === 'about' ? api<Event[]>(`/events?community=${c.id}`, { fetch }) : ([] as Event[]),
		canSee && tab === 'market' ? api<Listing[]>(`/listings?community=${c.id}`, { fetch }) : ([] as Listing[])
	]);
	return { c, tab, posts, members, pending, events, listings, canSee, member, isMod };
};
