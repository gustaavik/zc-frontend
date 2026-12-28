import { error } from '@sveltejs/kit';
import { api } from '#lib/api.ts';
import type { UserRef } from '#lib/types.ts';
import type { PageLoad } from './$types';

type Report = {
	id: string;
	subject_type: string;
	subject_id: string;
	reason: string;
	created_at: string;
	reporter: UserRef;
	subject: { text: string; author: string; link: string | null; author_id: string; revoked: boolean } | null;
};

export type Invite = {
	id: string;
	code: string;
	note: string;
	max_uses: number;
	uses: number;
	expires_at: string | null;
	revoked_at: string | null;
	created_at: string;
	signups: (UserRef & { revoked: boolean })[];
};

type Deletion = UserRef & { email: string; deletes_at: string };

type Suspended = UserRef & { reason: string; until: string | null };

export const load: PageLoad = async ({ fetch, parent }) => {
	if (!(await parent()).me.is_admin) error(403, 'forbidden');
	const [reports, invites, suspended, deletions] = await Promise.all([
		api<Report[]>('/admin/reports', { fetch }),
		api<Invite[]>('/admin/invites', { fetch }),
		api<Suspended[]>('/admin/suspended', { fetch }),
		api<Deletion[]>('/admin/deletions', { fetch })
	]);
	return { reports, invites, suspended, deletions };
};
