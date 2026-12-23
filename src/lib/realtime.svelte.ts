import { api } from '#lib/api.ts';
import type { Me, Message, Reaction } from '#lib/types.ts';

/** Live counters and message stream, fed by one WebSocket per tab. */
export const live = $state({ notifications: 0, messages: 0 });

type Listener = (msg: Message) => void;
const listeners = new Set<Listener>();

/** Subscribe to incoming messages; returns an unsubscribe function. */
export function onMessage(fn: Listener) {
	listeners.add(fn);
	return () => listeners.delete(fn);
}

export type ReactionEvent = { conversation_id: string; message_id: string; reaction: Reaction; removed: boolean };
const reactionListeners = new Set<(e: ReactionEvent) => void>();

/** Subscribe to reactions being set or removed; returns an unsubscribe function. */
export function onReaction(fn: (e: ReactionEvent) => void) {
	reactionListeners.add(fn);
	return () => reactionListeners.delete(fn);
}

const reconnectListeners = new Set<() => void>();

/** Runs fn when the socket is back after a drop, to fetch what was missed; returns an unsubscribe function. */
export function onReconnect(fn: () => void) {
	reconnectListeners.add(fn);
	return () => reconnectListeners.delete(fn);
}

/** Reads the unread counters from the API. */
export async function syncCounts() {
	const me = await api<Me>('/me').catch(() => null);
	if (me) Object.assign(live, { notifications: me.unread_notifications, messages: me.unread_messages });
}

let socket: WebSocket | null = null;
let dropped = false;
let retry = 1000;

export function connect(me: string) {
	if (socket) return;
	const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`;
	socket = new WebSocket(url);
	socket.onopen = () => {
		retry = 1000;
		if (dropped) reconnectListeners.forEach((fn) => fn());
		dropped = false;
	};
	socket.onmessage = (e) => {
		const ev = JSON.parse(e.data);
		if (ev.type === 'notification') live.notifications++;
		if (ev.type === 'message') {
			if (ev.message.sender.id !== me) live.messages++;
			listeners.forEach((fn) => fn(ev.message));
		}
		if (ev.type === 'reaction') reactionListeners.forEach((fn) => fn(ev));
	};
	socket.onclose = () => {
		socket = null;
		dropped = true;
		setTimeout(() => connect(me), (retry = Math.min(retry * 2, 30000)));
	};
}

export function disconnect() {
	if (!socket) return;
	socket.onclose = null;
	socket.close();
	socket = null;
}
