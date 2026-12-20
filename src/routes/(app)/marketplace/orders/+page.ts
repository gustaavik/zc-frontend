import { api } from '#lib/api.ts';
import type { Order } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({
	orders: await api<Order[]>('/orders', { fetch }).catch(() => [] as Order[])
});
