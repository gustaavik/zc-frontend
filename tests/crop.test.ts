import { expect, test } from 'bun:test';
import { area, editOf, MAX_ZOOM, move, turn, whole, zoomTo } from '../src/lib/crop.ts';

test('the outline keeps its shape and stays inside the photo', () => {
	for (const [w, h] of [
		[4000, 3000],
		[900, 1600],
		[50, 50]
	])
		for (const ratio of [1, 0.8, 16 / 9, 5 / 2])
			for (const zoom of [1, 2.5, MAX_ZOOM])
				for (const turns of [0, 1, 2, 3])
					for (const [dx, dy] of [
						[9, 9],
						[-9, -9],
						[0, 0]
					]) {
						const r = area(w, h, ratio, move(w, h, ratio, { ...whole, zoom, turns }, dx, dy));
						const [W, H] = turns % 2 ? [h, w] : [w, h];
						expect(r.width / r.height).toBeCloseTo(ratio);
						expect(Math.min(r.x, r.y)).toBeGreaterThanOrEqual(0);
						expect(r.x + r.width).toBeLessThanOrEqual(W + 1e-6);
						expect(r.y + r.height).toBeLessThanOrEqual(H + 1e-6);
					}
});

test('dragging right shows more of the left, and a drag past the edge does not have to be undone first', () => {
	const zoomed = { ...whole, zoom: 2 };
	expect(area(100, 100, 1, move(100, 100, 1, zoomed, 0.1, 0)).x).toBeCloseTo(20);
	const edge = move(100, 100, 1, zoomed, 5, 0);
	expect(area(100, 100, 1, move(100, 100, 1, edge, -0.1, 0)).x).toBeCloseTo(5);
});

test('turning keeps the same spot, and four turns change nothing', () => {
	const v = { turns: 0, zoom: 2, cx: 0.25, cy: 0.4 };
	expect(turn(v)).toMatchObject({ turns: 1, cx: 0.6, cy: 0.25 }); // top left ends up top right
	const back = turn(turn(turn(turn(v))));
	expect(back.turns).toBe(0);
	expect([back.cx, back.cy]).toEqual([expect.closeTo(0.25), expect.closeTo(0.4)]);
	expect(zoomTo(v, 99).zoom).toBe(MAX_ZOOM);
	expect(zoomTo(v, 0).zoom).toBe(1);
});

test('the server gets the same part as fractions of the turned photo', () => {
	expect(editOf(4000, 3000, 1, { turns: 1, zoom: 2, cx: 0, cy: 1 })).toEqual({
		turns: 1,
		x: 0,
		y: 0.625,
		width: 0.5,
		height: 0.375
	});
});
