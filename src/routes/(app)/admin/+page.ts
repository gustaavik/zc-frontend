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
	subject: { text: string; author: string; link: string | null } | null;
};

export const load: PageLoad = async ({ fetch, parent }) => {
	if (!(await parent()).me.is_admin) error(403, 'forbidden');
	return { reports: await api<Report[]>('/admin/reports', { fetch }) };
};
