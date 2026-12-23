import type { Reroute } from '@sveltejs/kit/hooks';
import { SITE } from '#lib/site.ts';

export const reroute: Reroute = ({ url }) => {
	if (url.hostname === SITE && url.pathname === '/') return '/home';
};
