import { api } from '#lib/api.ts';
import type { Event } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const tab = url.searchParams.get('tab') ?? 'upcoming';
	const q = { upcoming: '', mine: 'mine=1', past: 'past=1' }[tab] ?? '';
	return { tab, events: await api<Event[]>(`/events?limit=50&${q}`, { fetch }) };
};
