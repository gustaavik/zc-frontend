import { beforeAll, describe, expect, test } from 'bun:test';

// A fake browser and API: one localStorage shared by "devices", key pairs stored per user.
const store = new Map<string, string>();
globalThis.localStorage = {
	getItem: (k: string) => store.get(k) ?? null,
	setItem: (k: string, v: string) => store.set(k, v),
	removeItem: (k: string) => store.delete(k)
} as unknown as Storage;
const server: Record<string, { public_key: string }> = {};
let as = ''; // who the fake API thinks is logged in
globalThis.fetch = (async (url: string, init?: RequestInit) => {
	if (url === '/api/e2e/key' && init?.method === 'PUT') {
		server[as] = JSON.parse(String(init.body));
		return new Response(null, { status: 204 });
	}
	if (url === '/api/e2e/key')
		return server[as] ? Response.json(server[as]) : Response.json({ error: 'not_found' }, { status: 404 });
	if (url === '/api/conversations/c1/keys')
		return Response.json({ alice: server.alice.public_key, bob: server.bob.public_key });
	throw new Error(`unexpected fetch ${url}`);
}) as typeof fetch;

const { create, decrypt, e2e, encrypt, gcm, init, publicKeys, unlock } = await import('../src/lib/e2e.svelte.ts');

async function login(user: string) {
	as = user;
	await init(user);
}

describe('e2e messages', () => {
	let msg: Awaited<ReturnType<typeof encrypt>>;

	beforeAll(async () => {
		for (const [user, pass] of [
			['alice', 'correct horse battery'],
			['bob', 'bob passphrase!!']
		]) {
			await login(user);
			expect(e2e.status).toBe('none');
			await create(pass);
			expect(e2e.status).toBe('ready');
		}
		await login('alice');
		msg = await encrypt('c1', await publicKeys('c1'), { body: 'hej verden' });
	});

	test('wrapped keys have the size the server checks', () => {
		expect(atob(msg.keys.bob).length).toBe(1120 + 32 + 16);
	});

	test('every member, the sender included, can decrypt', async () => {
		expect((await decrypt('c1', 'alice', msg.ciphertext, msg.keys.alice))?.body).toBe('hej verden');
		await login('bob');
		expect((await decrypt('c1', 'alice', msg.ciphertext, msg.keys.bob))?.body).toBe('hej verden');
	});

	test('a moved, re-attributed or misdelivered message fails', async () => {
		await login('bob');
		expect(await decrypt('c2', 'alice', msg.ciphertext, msg.keys.bob)).toBeNull();
		expect(await decrypt('c1', 'bob', msg.ciphertext, msg.keys.bob)).toBeNull();
		expect(await decrypt('c1', 'alice', msg.ciphertext, msg.keys.alice)).toBeNull();
	});

	test('a new device unlocks only with the passphrase', async () => {
		await login('bob');
		store.delete('e2e:alice');
		await login('alice');
		expect(e2e.status).toBe('locked');
		expect(await unlock('wrong')).toBe(false);
		expect(await unlock('correct horse battery')).toBe(true);
		expect((await decrypt('c1', 'alice', msg.ciphertext, msg.keys.alice))?.body).toBe('hej verden');
	});

	test('a remembered seed is dropped once the key was replaced elsewhere', async () => {
		await login('alice');
		const old = store.get('e2e:alice') ?? '';
		await create('new passphrase!!');
		await login('bob');
		store.set('e2e:alice', old);
		await login('alice');
		expect(e2e.status).toBe('locked');
		expect(store.has('e2e:alice')).toBe(false);
	});
});

test('AES-GCM params omit additionalData when there is none (Chromium rejects undefined)', () => {
	const iv = new Uint8Array(12);
	expect('additionalData' in gcm(iv)).toBe(false);
	expect(gcm(iv, new Uint8Array(1)).additionalData).toBeDefined();
});

describe('e2e reactions', () => {
	test('members open a reaction sealed with the message key; moved or re-attributed ones fail', async () => {
		const { openReaction, sealReaction } = await import('../src/lib/e2e.svelte.ts');
		await login('alice');
		const msg = await encrypt('c1', await publicKeys('c1'), { body: 'hej' });
		await login('bob');
		const ct = await sealReaction('c1', 'm1', msg.keys.bob, '👨‍👩‍👧‍👦');
		expect(ct).not.toBeNull();
		expect(atob(ct ?? '').length).toBe(12 + 64 + 16); // the size the server checks
		await login('alice');
		await unlock('new passphrase!!'); // the test above replaced and locked alice's key
		expect(await openReaction('c1', 'm1', 'bob', msg.keys.alice, ct ?? '')).toBe('👨‍👩‍👧‍👦');
		expect(await openReaction('c1', 'm2', 'bob', msg.keys.alice, ct ?? '')).toBeNull();
		expect(await openReaction('c1', 'm1', 'alice', msg.keys.alice, ct ?? '')).toBeNull();
	});
});

test('an attachment type that could run scripts is not passed on', async () => {
	const { safeType } = await import('../src/lib/e2e.svelte.ts');
	for (const t of ['image/webp', 'image/jpeg', 'image/gif', 'video/mp4', 'video/quicktime'])
		expect(safeType(t)).toBe(t);
	for (const t of ['text/html', 'image/svg+xml', 'application/xhtml+xml', 'image/png\ntext/html', 'IMAGE/SVG+XML', ''])
		expect(safeType(t)).toBe('application/octet-stream');
});
