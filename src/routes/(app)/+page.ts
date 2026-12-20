import { api } from '#lib/api.ts';
import type { Post } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const tab = url.searchParams.get('tab') === 'top' ? 'top' : 'newest';
	return { tab, posts: await api<Post[]>(`/feed?tab=${tab}`, { fetch }) };
};
