/** The sums behind the image editor: which part of a photo the outline covers. The app has the same file. */

/** cx and cy are the centre of the outline, as a fraction of the photo after its quarter turns (clockwise). */
export type View = { turns: number; zoom: number; cx: number; cy: number };
export type Rect = { x: number; y: number; width: number; height: number };

export const COVER = 5 / 2; // every cover is shown in this shape
export const MAX_ZOOM = 4;
export const whole: View = { turns: 0, zoom: 1, cx: 0.5, cy: 0.5 };

/** A post's media are shown between 4:5 portrait and 1.91:1 landscape. */
export const feedRatio = (ratio: number) => Math.min(1.91, Math.max(0.8, ratio || 1));

const size = (w: number, h: number, v: View) => (v.turns % 2 ? [h, w] : [w, h]);

/** The part of a w×h photo inside an outline of this ratio, in pixels of the turned photo. It never leaves the photo. */
export function area(w: number, h: number, ratio: number, v: View): Rect {
	const [W, H] = size(w, h, v);
	const width = Math.min(W, H * ratio) / v.zoom;
	const height = width / ratio;
	const start = (centre: number, length: number, full: number) =>
		Math.max(0, Math.min(full - length, centre * full - length / 2));
	return { x: start(v.cx, width, W), y: start(v.cy, height, H), width, height };
}

/** An edit the server makes when the client can't, as for a GIF: the part is in fractions of the turned photo. */
export type Edit = Rect & { turns: number };

export function editOf(w: number, h: number, ratio: number, v: View): Edit {
	const [W, H] = size(w, h, v);
	const r = area(w, h, ratio, v);
	return { turns: v.turns, x: r.x / W, y: r.y / H, width: r.width / W, height: r.height / H };
}

/** Drags the photo by a fraction of the outline's size. */
export function move(w: number, h: number, ratio: number, v: View, dx: number, dy: number): View {
	const [W, H] = size(w, h, v);
	const r = area(w, h, ratio, v);
	return { ...v, cx: (r.x + r.width * (0.5 - dx)) / W, cy: (r.y + r.height * (0.5 - dy)) / H };
}

export const zoomTo = (v: View, zoom: number): View => ({ ...v, zoom: Math.max(1, Math.min(MAX_ZOOM, zoom)) });

/** A quarter turn clockwise around the same spot. */
export const turn = (v: View): View => ({ ...v, turns: (v.turns + 1) % 4, cx: 1 - v.cy, cy: v.cx });
