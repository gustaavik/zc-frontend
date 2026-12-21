// App-wide toasts. `toast('Posted')`, or with an undo: `toast('Deleted', { action: { label, run } })`.
type Toast = { id: number; text: string; tone: 'info' | 'error'; action?: { label: string; run: () => void } };

export const toasts = $state<Toast[]>([]);
let next = 0;
const timers = new Map<number, ReturnType<typeof setTimeout>>();

export function dismiss(id: number) {
	clearTimeout(timers.get(id));
	timers.delete(id);
	const i = toasts.findIndex((t) => t.id === id);
	if (i >= 0) toasts.splice(i, 1);
}

/** Starts (or restarts, after hover) the auto-close timer. */
export function arm(id: number, ms = 4500) {
	clearTimeout(timers.get(id));
	timers.set(
		id,
		setTimeout(() => dismiss(id), ms)
	);
}
export const hold = (id: number) => clearTimeout(timers.get(id));

export function toast(text: string, opts: { tone?: Toast['tone']; action?: Toast['action'] } = {}) {
	const t = { id: next++, text, tone: opts.tone ?? 'info', action: opts.action };
	toasts.push(t);
	if (toasts.length > 3) dismiss(toasts[0].id);
	arm(t.id, opts.action ? 6500 : 4500);
	return t.id;
}
