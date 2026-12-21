import { api } from '#lib/api.ts';
import type { Conversation } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({
	conversations: await api<Conversation[]>('/conversations', { fetch })
});
