import { error } from '@sveltejs/kit';
import type { Edit } from '#lib/crop.ts';
import { m } from '#lib/paraglide/messages.js';
import { shrink } from '#lib/shrink.ts';
import type { Media } from '#lib/types.ts';

export class ApiError extends Error {
	constructor(
		public status: number,
		public code: string
	) {
		super(code);
	}
}

type Opts = { method?: string; body?: unknown; fetch?: typeof fetch };

/** Calls the Go API. Pass SvelteKit's `fetch` from load functions: failures there throw SvelteKit's `error`,
 * so a missing listing shows the 404 page instead of a 500. */
export async function api<T = unknown>(
	path: string,
	{ method = 'GET', body, fetch: f = fetch }: Opts = {}
): Promise<T> {
	const res = await f('/api' + path, {
		method,
		headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body)
	});
	if (!res.ok) {
		const data = await res.json().catch(() => ({}));
		const code: string = data.error ?? 'server_error';
		if (f !== fetch) error(res.status, code, { code });
		throw new ApiError(res.status, code);
	}
	return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Uploads a file with progress (0–1), converted in the browser first if that makes it smaller.
 * `encrypted` stores it untouched, for files encrypted in the browser. The server makes the `edit`. */
export async function upload(
	file: File,
	onProgress?: (p: number) => void,
	encrypted = false,
	edit?: Edit
): Promise<Media> {
	const query = encrypted
		? '?encrypted=1'
		: edit
			? `?${new URLSearchParams(edit as unknown as Record<string, string>)}`
			: '';
	// Files under 1 MB gain nothing, and a photo would lose quality twice.
	if (encrypted || file.size < 1 << 20) return send(file, onProgress, query);
	const half = file.type.startsWith('video/') ? 0.5 : 0; // converting a photo is too quick to show
	const small = await shrink(file, (p) => onProgress?.(p * half)).catch(() => file);
	return send(small, (p) => onProgress?.(half + p * (1 - half)), query);
}

/** XHR because fetch can't report upload progress. */
function send(file: Blob, onProgress?: (p: number) => void, query = ''): Promise<Media> {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('POST', '/api/media' + query);
		xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
		xhr.onload = () => {
			let data: (Media & { error?: string }) | undefined;
			try {
				data = JSON.parse(xhr.responseText);
			} catch {} // an error page from a proxy, such as during a release
			if (data && xhr.status < 300) resolve(data);
			else reject(new ApiError(xhr.status, data?.error ?? 'server_error'));
		};
		xhr.onerror = () => reject(new ApiError(0, 'network'));
		const form = new FormData();
		form.append('file', file);
		xhr.send(form);
	});
}

export const mediaUrl = (id: string, variant?: 'poster') => `/api/media/${id}${variant ? '/' + variant : ''}`;

/** Turns an API error code into a sentence in the current language. */
export function errorText(e: unknown): string {
	const code = e instanceof ApiError ? e.code : 'server_error';
	const fn = (m as unknown as Record<string, (() => string) | undefined>)['err_' + code];
	return fn ? fn() : m.err_server_error();
}
