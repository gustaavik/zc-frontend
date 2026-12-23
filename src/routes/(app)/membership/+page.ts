import { api } from '#lib/api.ts';
import type { Membership } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({ membership: await api<Membership>('/me/membership', { fetch }) });
