import { redirect } from '@sveltejs/kit';
import type { Handle, HandleFetch } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { APP_URL, movedTo } from '#lib/site.ts';

// Server-side calls go straight to the API on the internal network.
const API = process.env.API_URL ?? 'http://localhost:8080';

const handleSite: Handle = ({ event, resolve }) => {
	const to = movedTo(event.url, event.route.id);
	if (to) redirect(307, to, { external: [APP_URL] });
	return resolve(event);
};

const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) =>
		resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html.replace('%paraglide.lang%', locale).replace('%paraglide.dir%', getTextDirection(locale))
			}
		)
	);

const handleUser: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	if (event.cookies.get('zc_session')) {
		const res = await event.fetch('/api/me').catch(() => null);
		// Only a 401 means logged out; anything else is trouble on our side, and we can't tell who this is.
		if (res?.status !== 401) event.locals.user = res?.ok ? await res.json() : undefined;
	}
	return resolve(event);
};

export const handle = sequence(handleSite, handleParaglide, handleUser);

export const handleFetch: HandleFetch = ({ event, request, fetch }) => {
	const url = new URL(request.url);
	if (url.origin === event.url.origin && url.pathname.startsWith('/api/')) {
		const headers = new Headers(request.headers);
		const cookie = event.request.headers.get('cookie');
		if (cookie) headers.set('cookie', cookie);
		headers.delete('origin');
		return fetch(
			new Request(API + url.pathname + url.search, {
				method: request.method,
				headers,
				body: request.body,
				duplex: 'half'
			} as RequestInit)
		);
	}
	return fetch(request);
};
