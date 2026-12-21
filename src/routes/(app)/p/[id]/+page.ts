import { api } from '#lib/api.ts';
import type { Post } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => ({
	post: await api<Post>(`/posts/${params.id}`, { fetch })
});
