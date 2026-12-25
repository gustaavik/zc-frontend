import { expect, test } from 'bun:test';
import { upload } from '../src/lib/api.ts';

// Bun has no video encoder and no canvas, like an old browser: the server must still get the file.
let sent: { url: string; file: File } | undefined;
globalThis.XMLHttpRequest = class {
	upload: { onprogress?: (e: object) => void } = {};
	status = 201;
	responseText = '{"id":"m1"}';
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
