import { api } from '#lib/api.ts';
import type { Post, Profile } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const profile = await api<Profile>(`/users/${params.handle}`, { fetch });
	const posts = profile.can_see_posts
		? await api<Post[]>(`/posts?target_type=profile&target_id=${profile.id}`, { fetch })
		: [];
	return { profile, posts };
};
