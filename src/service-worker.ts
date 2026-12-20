/// <reference lib="webworker" />
// Only handles Web Push; no offline caching.
const sw = self as unknown as ServiceWorkerGlobalScope;

sw.addEventListener('push', (event) => {
	const data = event.data?.json() ?? {};
	event.waitUntil(
		sw.registration.showNotification(data.title ?? 'Zencial', {
			body: data.body,
			data: { url: data.url ?? '/' },
			icon: '/icon-192.png'
		})
	);
});

sw.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const url = new URL(event.notification.data?.url ?? '/', sw.location.origin).href;
	event.waitUntil(
		sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
			const tab = tabs.find((t) => t.url.startsWith(sw.location.origin));
			return tab ? tab.navigate(url).then((t) => t?.focus()) : sw.clients.openWindow(url);
		})
	);
});
