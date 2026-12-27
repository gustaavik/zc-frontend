import { expect, test } from 'bun:test';
import { reorder } from '../src/lib/reorder.ts';

test('reorder moves one item and leaves the original alone', () => {
	const list = ['a', 'b', 'c'];
	expect(reorder(list, 0, 2)).toEqual(['b', 'c', 'a']);
	expect(reorder(list, 2, 0)).toEqual(['c', 'a', 'b']);
	expect(reorder(list, 1, 1)).toEqual(list);
	expect(list).toEqual(['a', 'b', 'c']);
});
