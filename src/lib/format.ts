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

/** "Today", "Yesterday", then "Monday 21 December" (with the year when it isn't this year). */
export function dayLabel(iso: string): string {
	const d = new Date(iso);
	const midnight = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
	const days = Math.round((midnight(d) - midnight(new Date())) / 86400000);
	if (days === 0 || days === -1) {
		const s = new Intl.RelativeTimeFormat(tag(), { numeric: 'auto' }).format(days, 'day');
		return s[0].toUpperCase() + s.slice(1);
	}
	return new Intl.DateTimeFormat(tag(), {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
	}).format(d);
}

export const clock = (iso: string) =>
	new Intl.DateTimeFormat(tag(), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** Same calendar day in the reader's time zone. */
export const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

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

/** "19,99" or "19.99" to minor units (1999), in whole numbers so no float rounding; null unless a plain amount. */
export function toMinor(s: string): number | null {
	const x = /^([0-9]+)(?:[.,]([0-9]{1,2}))?$/.exec(s.trim());
	return x ? Number(x[1]) * 100 + Number((x[2] ?? '').padEnd(2, '0')) : null;
}

/** For <input type="datetime-local">: local time without zone. */
export function toLocalInput(iso: string | null): string {
	if (!iso) return '';
	const d = new Date(iso);
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const count = (n: number) => new Intl.NumberFormat(tag()).format(n);
