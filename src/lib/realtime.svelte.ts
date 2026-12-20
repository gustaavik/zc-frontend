import type { Message } from '#lib/types.ts';

/** Live counters and message stream, fed by one WebSocket per tab. */
export const live = $state({ notifications: 0, messages: 0 });

type Listener = (msg: Message) => void;
const listeners = new Set<Listener>();

/** Subscribe to incoming messages; returns an unsubscribe function. */
export function onMessage(fn: Listener) {
	listeners.add(fn);
	return () => listeners.delete(fn);
}

let socket: WebSocket | null = null;
let retry = 1000;

export function connect(me: string) {
	if (socket) return;
	const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`;
	socket = new WebSocket(url);
	socket.onopen = () => (retry = 1000);
	socket.onmessage = (e) => {
		const ev = JSON.parse(e.data);
		if (ev.type === 'notification') live.notifications++;
		if (ev.type === 'message') {
			if (ev.message.sender.id !== me) live.messages++;
			listeners.forEach((fn) => fn(ev.message));
		}
	};
	socket.onclose = () => {
		socket = null;
		setTimeout(() => connect(me), (retry = Math.min(retry * 2, 30000)));
	};
}

export function disconnect() {
	if (!socket) return;
	socket.onclose = null;
	socket.close();
	socket = null;
}
