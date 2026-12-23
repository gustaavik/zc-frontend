import { m } from '#lib/paraglide/messages.js';
import type { Carrier, OrderStatus } from '#lib/types.ts';

export const orderStatus = (s: OrderStatus) =>
	({
		pending: m.order_pending,
		paid: m.order_paid,
		shipped: m.order_shipped,
		completed: m.order_completed,
		cancelled: m.order_cancelled,
		refunded: m.order_refunded
	})[s]();

export const carrierName = (c: Carrier) => ({ gls: 'GLS', postnord: 'PostNord' })[c];

/** The countries where online ordering works. */
export const countries = { DK: m.country_dk, SE: m.country_se, NO: m.country_no };
export const canOrderIn = (country: string) => country in countries;
