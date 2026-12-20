import { m } from '#lib/paraglide/messages.js';
import type { OrderStatus } from '#lib/types.ts';

export const orderStatus = (s: OrderStatus) =>
	({
		pending: m.order_pending,
		paid: m.order_paid,
		shipped: m.order_shipped,
		completed: m.order_completed,
		cancelled: m.order_cancelled,
		refunded: m.order_refunded
	})[s]();
