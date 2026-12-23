import { expect, test } from 'bun:test';
import { movedTo } from '../src/lib/site.ts';

test('app pages on the homepage domain move to the app, with path and query', () => {
	expect(movedTo(new URL('https://zencial.net/signup?invite=X'), '/(auth)/signup')).toBe(
		'https://app.zencial.net/signup?invite=X'
	);
	expect(movedTo(new URL('https://zencial.net/p/1'), '/(app)/p/[id]')).toBe('https://app.zencial.net/p/1');
	for (const [url, id] of [
		['https://zencial.net/', '/home'],
		['https://zencial.net/privacy', '/privacy'],
		['https://zencial.net/nope', null],
		['https://app.zencial.net/p/1', '/(app)/p/[id]'],
		['http://localhost:5173/p/1', '/(app)/p/[id]']
	] as const)
		expect(movedTo(new URL(url), id)).toBeUndefined();
});
