import { error } from '@sveltejs/kit';
import { api, ApiError } from '#lib/api.ts';
import type { Post } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	try {
		return { post: await api<Post>(`/posts/${params.id}`, { fetch }) };
	} catch (e) {
		if (e instanceof ApiError) error(e.status, { message: e.code, code: e.code });
		throw e;
	}
};
