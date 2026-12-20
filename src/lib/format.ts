import { getLocale } from '#lib/paraglide/runtime.js';
import { m } from '#lib/paraglide/messages.js';

const tag = () => (getLocale() === 'da' ? 'da-DK' : 'en-GB');

export function relTime(iso: string): string {
	const secs = (Date.parse(iso) - Date.now()) / 1000;
	const abs = Math.abs(secs);
	if (abs < 60) return m.just_now();
	const rtf = new Intl.RelativeTimeFormat(tag(), { numeric: 'auto', style: 'short' });
	if (abs < 3600) return rtf.format(Math.round(secs / 60), 'minute');
	if (abs < 86400) return rtf.format(Math.round(secs / 3600), 'hour');
	if (abs < 7 * 86400) return rtf.format(Math.round(secs / 86400), 'day');
	return dateShort(iso);
}

export const dateShort = (iso: string) =>
	new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export const dateTime = (iso: string) =>
	new Intl.DateTimeFormat(tag(), {
		weekday: 'short',
		day: 'numeric',
		month: 'long',
		hour: '2-digit',
		minute: '2-digit'
	}).format(new Date(iso));

export const monthDay = (iso: string) => {
	const d = new Date(iso);
	return {
		day: d.getDate(),
		month: new Intl.DateTimeFormat(tag(), { month: 'short' }).format(d).replace('.', '')
	};
};

export const price = (minor: number, currency: string) =>
	new Intl.NumberFormat(tag(), { style: 'currency', currency, maximumFractionDigits: minor % 100 ? 2 : 0 }).format(
		minor / 100
	);

/** For <input type="datetime-local">: local time without zone. */
export function toLocalInput(iso: string | null): string {
	if (!iso) return '';
	const d = new Date(iso);
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
