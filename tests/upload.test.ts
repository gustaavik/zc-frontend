import { expect, test } from 'bun:test';
import { type ApiError, upload } from '../src/lib/api.ts';

// Bun has no video encoder and no canvas, like an old browser: the server must still get the file.
let sent: { url: string; file: File } | undefined;
let answer = { status: 201, responseText: '{"id":"m1"}' };
globalThis.XMLHttpRequest = class {
	upload: { onprogress?: (e: object) => void } = {};
	status = answer.status;
	responseText = answer.responseText;
	url = '';
	onload = () => {};
	open(_: string, url: string) {
		this.url = url;
	}
	send(form: FormData) {
		sent = { url: this.url, file: form.get('file') as File };
		this.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 1 });
		this.onload();
	}
} as unknown as typeof XMLHttpRequest;

test.each(['video/mp4', 'image/heic', 'image/gif', ''])(
	'the original %s is uploaded when the browser cannot convert it',
	async (type) => {
		const bytes = new Uint8Array(2 << 20).fill(7);
		let progress = 0;
		const media = await upload(new File([bytes], 'x', { type }), (p) => (progress = p));
		expect(media.id).toBe('m1');
		expect(sent?.url).toBe('/api/media');
		expect(new Uint8Array(await (sent?.file as File).arrayBuffer())).toEqual(bytes);
		expect(progress).toBe(1);
	}
);

test('an error page from a proxy fails the upload instead of leaving it hanging', async () => {
	answer = { status: 502, responseText: '<h1>Bad Gateway</h1>' };
	const err = await upload(new File(['x'], 'x', { type: 'image/gif' })).catch((e: ApiError) => e);
	expect(err).toMatchObject({ status: 502, code: 'server_error' });
});

test('an edit goes along for the server to make', async () => {
	answer = { status: 201, responseText: '{"id":"m1"}' };
	const edit = { turns: 1, x: 0, y: 0.25, width: 1, height: 0.5 };
	await upload(new File(['x'], 'x', { type: 'image/gif' }), undefined, false, edit);
	expect(sent?.url).toBe('/api/media?turns=1&x=0&y=0.25&width=1&height=0.5');
});
