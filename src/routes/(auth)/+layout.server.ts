import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
	if (locals.user && url.pathname !== '/reset' && url.pathname !== '/verify') redirect(303, '/');
};
