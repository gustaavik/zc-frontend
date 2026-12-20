import { api } from '#lib/api.ts';
import type { Event, Listing, Post, UserRef } from '#lib/types.ts';
import type { PageLoad } from './$types';

export type Results = {
	people: UserRef[];
	posts: Post[];
	communities: {
		id: string;
		slug: string;
		name: string;
		description: string;
		visibility: string;
		avatar_id: string | null;
		member_count: number;
	}[];
	events: Pick<Event, 'id' | 'title' | 'location' | 'starts_at' | 'going'>[];
	listings: Pick<Listing, 'id' | 'title' | 'price_minor' | 'currency' | 'status' | 'location' | 'media'>[];
};

export const load: PageLoad = async ({ fetch, url }) => {
	const q = url.searchParams.get('q') ?? '';
	const type = url.searchParams.get('type') ?? '';
	const results = q
		? await api<Results>(`/search?q=${encodeURIComponent(q)}${type ? `&type=${type}` : ''}`, { fetch })
		: null;
	return { q, type, results };
};
