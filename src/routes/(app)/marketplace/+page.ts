import { api } from '#lib/api.ts';
import type { Listing } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const p = url.searchParams;
	const qs = new URLSearchParams();
	for (const k of ['q', 'category', 'seller']) if (p.get(k)) qs.set(k, p.get(k)!);
	for (const k of ['min', 'max']) if (p.get(k)) qs.set(k, String(Math.round(Number(p.get(k)) * 100)));
	return {
		listings: await api<Listing[]>(`/listings?${qs}`, { fetch }),
		filters: {
			q: p.get('q') ?? '',
			category: p.get('category') ?? '',
			min: p.get('min') ?? '',
			max: p.get('max') ?? '',
			seller: p.get('seller') ?? ''
		},
		query: qs.toString()
	};
};
