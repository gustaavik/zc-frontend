import { api } from '#lib/api.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => ({
	// The API enforces the invite anyway; this only decides whether to show the field.
	inviteOnly: (await api<{ invite_only: boolean }>('/auth/signup', { fetch }).catch(() => ({ invite_only: false })))
		.invite_only,
	invite: url.searchParams.get('invite') ?? ''
});
