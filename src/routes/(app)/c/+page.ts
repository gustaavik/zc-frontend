import { api } from '#lib/api.ts';
import type { Community } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const q = url.searchParams.get('q') ?? '';
	const [mine, discover] = await Promise.all([
		api<Community[]>('/communities?mine=1&limit=50', { fetch }),
		api<Community[]>(`/communities?q=${encodeURIComponent(q)}`, { fetch })
	]);
	return { mine, discover, q };
};
