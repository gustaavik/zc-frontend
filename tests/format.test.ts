import { expect, test } from 'bun:test';
import { toMinor } from '../src/lib/format.ts';

test('toMinor turns a typed price into minor units without float rounding', () => {
	expect(toMinor('19,99')).toBe(1999); // Number('19.99') * 100 is 1998.999…
	expect(toMinor(' 19.99 ')).toBe(1999);
	expect(toMinor('0.1')).toBe(10);
	expect(toMinor('5')).toBe(500);
	expect(toMinor('1999.5')).toBe(199950); // how an existing price comes back into the edit form
	for (const bad of ['', '1,999', '1.999,50', '-5', '5.', 'abc', '1e3']) expect(toMinor(bad)).toBeNull();
});
