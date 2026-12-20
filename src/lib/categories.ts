import { m } from '#lib/paraglide/messages.js';

export const categories = [
	'electronics',
	'home',
	'clothing',
	'vehicles',
	'sports',
	'kids',
	'hobby',
	'books',
	'garden',
	'other'
] as const;
export const conditions = ['new', 'like_new', 'used', 'for_parts'] as const;

const t = (key: string) => (m as unknown as Record<string, () => string>)[key]?.() ?? key;
export const categoryLabel = (c: string) => t('cat_' + c);
export const conditionLabel = (c: string) => t('cond_' + c);
export const statusLabel = (s: string) => t('status_' + s);
