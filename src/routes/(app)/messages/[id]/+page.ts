import { api } from '#lib/api.ts';
import type { Conversation, Message } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const [conversation, messages] = await Promise.all([
		api<Conversation>(`/conversations/${params.id}`, { fetch }),
		api<Message[]>(`/conversations/${params.id}/messages?limit=50`, { fetch })
	]);
	return { conversation, messages: messages.reverse() };
};
