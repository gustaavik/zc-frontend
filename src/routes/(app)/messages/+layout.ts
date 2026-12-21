import { api } from '#lib/api.ts';
import type { Conversation } from '#lib/types.ts';
import type { LayoutLoad } from './$types';

// The inbox list sits beside every thread, so the layout loads it
export const load: LayoutLoad = async ({ fetch }) => ({
	conversations: await api<Conversation[]>('/conversations', { fetch })
});
