/** Converts photos and videos in the browser before upload: a smaller upload, and hardly any work left for the server.
 * The server checks everything again, so any failure here only means it gets the original. */

import { ApiError } from '#lib/api.ts';
import type { Rect } from '#lib/crop.ts';

const LONG_SIDE = 1280; // video, as in the server's ToMP4
const BITRATE = 3_000_000;

let queue: Promise<unknown> = Promise.resolve();

/** Returns a smaller copy without EXIF, GPS and the like. GIFs and other files come back as they are.
 * Throws when this browser can't convert the file. One at a time: ten videos at once would run a phone out of memory. */
export function shrink(file: File, onProgress?: (p: number) => void): Promise<Blob> {
	return enqueue(() => {
		if (file.type.startsWith('video/')) return video(file, onProgress);
		if (file.type.startsWith('image/') && file.type !== 'image/gif') return photo(file);
		return file;
	});
}

/** Turns a photo clockwise by quarter turns and cuts out a part of the turned photo. Throws when this browser can't. */
export async function adjust(file: File, turns: number, part: Rect): Promise<File> {
	const blob = await enqueue(() => photo(file, turns, part));
	return new File([blob], file.name, { type: blob.type });
}

function enqueue(work: () => Blob | Promise<Blob>): Promise<Blob> {
	const job = queue.then(work);
	queue = job.catch(() => {});
	return job;
}

/** Browsers that resist fingerprinting (LibreWolf, Tor) give a page random or white pixels instead of its canvas. */
function canRead() {
	const ctx = new OffscreenCanvas(8, 1).getContext('2d');
	if (!ctx) return false;
	ctx.fillStyle = '#808080';
	ctx.fillRect(0, 0, 8, 1);
	// Others only add a little noise, which doesn't show in a photo
	return ctx.getImageData(0, 0, 8, 1).data.every((v, i) => i % 4 === 3 || Math.abs(v - 128) < 16);
}

async function photo(file: File, turns = 0, part?: Rect): Promise<Blob> {
	if (!canRead()) throw new ApiError(0, 'canvas_blocked');
	const img = await createImageBitmap(file);
	const [w, h] = turns % 2 ? [img.height, img.width] : [img.width, img.height];
	const { x, y, width, height } = part ?? { x: 0, y: 0, width: w, height: h };
	const scale = Math.min(1, 2048 / Math.max(width, height));
	const canvas = new OffscreenCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('no canvas');
	ctx.scale(canvas.width / width, canvas.height / height);
	ctx.translate(w / 2 - x, h / 2 - y);
	ctx.rotate((turns * Math.PI) / 2);
	ctx.drawImage(img, -img.width / 2, -img.height / 2);
	img.close();
	const webp = await canvas.convertToBlob({ type: 'image/webp', quality: 0.85 });
	// Safari can't write WebP and gives a PNG instead, which is huge for a photo.
	if (webp.type === 'image/webp' || file.type === 'image/png') return webp;
	return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
}

async function video(file: File, onProgress?: (p: number) => void): Promise<Blob> {
	const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality } = await import(
		'mediabunny'
	);
	const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
	try {
		const target = new BufferTarget();
		const conversion = await Conversion.init({
			input,
			output: new Output({ format: new Mp4OutputFormat(), target }),
			tracks: 'primary',
			tags: {}, // the default copies them, GPS position included
			showWarnings: false,
			video: async (track) => {
				const [w, h] = [await track.getDisplayWidth(), await track.getDisplayHeight()];
				const { averageBitrate } = await track.computePacketStats();
				const large = Math.max(w, h) > LONG_SIDE;
				// Without a quality or a size, H.264 is copied instead of encoded again.
				return {
					codec: 'avc',
					...(large && (w > h ? { width: LONG_SIDE } : { height: LONG_SIDE })),
					...((large || averageBitrate > BITRATE * 1.5 || (await track.getCodec()) !== 'avc') && {
						quality: new Quality({ bitrate: Math.min(BITRATE, averageBitrate) })
					})
				};
			},
			audio: { codec: 'aac' }
		});
		// Never drop the sound because this browser can't write AAC.
		if (!conversion.isValid || conversion.discardedTracks.length) throw new Error("can't convert this video");
		if (onProgress) conversion.onProgress = onProgress;
		await conversion.execute();
		if (!target.buffer) throw new Error('no output');
		return new Blob([target.buffer], { type: 'video/mp4' });
	} finally {
		input.dispose();
	}
}
