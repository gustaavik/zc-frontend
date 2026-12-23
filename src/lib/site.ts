// zencial.net is the homepage, app.zencial.net the app; one server answers both. Any other host (localhost, someone
// else's domain) only has the app.
export const SITE = 'zencial.net';
export const APP_URL = 'https://app.zencial.net';

/** Where a request for an app page on the homepage's domain belongs: links from before the app moved. */
export function movedTo(url: URL, routeId: string | null): string | undefined {
	if (url.hostname === SITE && routeId && /^\/\((app|auth)\)/.test(routeId)) return APP_URL + url.pathname + url.search;
}
