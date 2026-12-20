import { api } from '#lib/api.ts';

export const pushSupported = () =>
	typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;

async function registration() {
	return navigator.serviceWorker.ready;
}

export async function pushEnabled(): Promise<boolean> {
	if (!pushSupported()) return false;
	return !!(await (await registration()).pushManager.getSubscription());
}

function b64ToBytes(s: string) {
	const pad = '='.repeat((4 - (s.length % 4)) % 4);
	const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
	return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Returns false if the user (or browser) said no. */
export async function enablePush(): Promise<boolean> {
	if ((await Notification.requestPermission()) !== 'granted') return false;
	const { key } = await api<{ key: string }>('/push/key');
	const sub = await (await registration()).pushManager.subscribe({
		userVisibleOnly: true,
		applicationServerKey: b64ToBytes(key)
	});
	await api('/push/subscribe', { method: 'POST', body: sub.toJSON() });
	return true;
}

export async function disablePush() {
	const sub = await (await registration()).pushManager.getSubscription();
	if (!sub) return;
	await api('/push/unsubscribe', { method: 'POST', body: sub.toJSON() });
	await sub.unsubscribe();
}
