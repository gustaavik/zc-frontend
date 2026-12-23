/**
 * End-to-end encryption for private messages.
 *
 * Each user has one X-Wing key pair (ML-KEM-768 + X25519, post-quantum hybrid). The 32-byte seed is
 * sealed with AES-GCM under argon2id(passphrase) and kept on the server, so any device can unlock it;
 * the server never sees the passphrase or the seed. Each message gets a fresh 32-byte key K that
 * encrypts the payload (AES-256-GCM, conversation and sender ids as associated data); K is wrapped for every
 * member, the sender included, by encapsulating to their public key.
 *
 * shortcut: no signatures or forward secrecy. The server can't read messages, but it could hand out
 * a false public key or inject a message. Add ML-DSA signing plus safety numbers to close that.
 */
import { argon2idAsync } from '@noble/hashes/argon2.js';
import { ml_kem768_x25519 as xwing } from '@noble/post-quantum/hybrid.js';
import { ApiError, api, mediaUrl, upload } from '#lib/api.ts';
import { disablePush } from '#lib/push.ts';
import { disconnect } from '#lib/realtime.svelte.ts';

type KeyPair = { public_key: string; sealed_key: string; salt: string };

/** What a message's ciphertext holds. */
export type Payload = { body: string; file?: { id: string; key: string; type: string } };

export const e2e = $state<{ status: 'loading' | 'none' | 'locked' | 'ready' }>({ status: 'loading' });

let me = '';
type Bytes = Uint8Array<ArrayBuffer>;
let seed: Bytes | null = null;
let pair: KeyPair | null = null;

const enc = new TextEncoder();
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const b64 = (b: Uint8Array) => b.toBase64();
const unb64 = (s: string) => Uint8Array.fromBase64(s);
const cat = (a: Uint8Array, b: Uint8Array): Bytes => {
	const out = new Uint8Array(a.length + b.length);
	out.set(a);
	out.set(b, a.length);
	return out;
};
const aes = (raw: Bytes) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

// Chromium rejects additionalData: undefined ("Not a BufferSource"), so leave the key out when there's none.
export const gcm = (iv: Bytes, aad?: Bytes): AesGcmParams =>
	aad ? { name: 'AES-GCM', iv, additionalData: aad } : { name: 'AES-GCM', iv };

/** iv || AES-GCM(raw, data). */
async function seal(raw: Bytes, data: Bytes, aad?: Bytes, iv = random(12)) {
	const ct = await crypto.subtle.encrypt(gcm(iv, aad), await aes(raw), data);
	return cat(iv, new Uint8Array(ct));
}
async function unseal(raw: Bytes, box: Bytes, aad?: Bytes) {
	const iv = box.subarray(0, 12);
	return new Uint8Array(await crypto.subtle.decrypt(gcm(iv, aad), await aes(raw), box.subarray(12)));
}

// RFC 9106's second recommended setting: 64 MiB, 3 passes. The server holds the sealed seed, so this is all that stands between it and the key.
const kek = (pass: string, salt: Uint8Array) => argon2idAsync(pass, salt, { t: 3, m: 65536, p: 1, dkLen: 32 });

// Unwrapped message keys by wrapped key, so a message's reactions don't redo the decapsulation.
const keyCache = new Map<string, Promise<Bytes | null>>();

const storeKey = () => `e2e:${me}`;
function remember(s: Bytes) {
	seed = s;
	keyCache.clear();
	localStorage.setItem(storeKey(), b64(s));
	e2e.status = 'ready';
}

/** Loads the user's key state; a remembered seed only counts if it still matches the server's key. */
export async function init(user: string) {
	if (me === user && e2e.status === 'ready') return;
	me = user;
	try {
		pair = await api<KeyPair>('/e2e/key');
	} catch (err) {
		if (!(err instanceof ApiError && err.status === 404)) throw err;
		e2e.status = 'none';
		return;
	}
	const saved = localStorage.getItem(storeKey());
	if (saved && b64(xwing.keygen(unb64(saved)).publicKey) === pair.public_key) return remember(unb64(saved));
	localStorage.removeItem(storeKey());
	e2e.status = 'locked';
}

/** Creates a new key pair. Replacing an old one leaves messages sent to it unreadable. */
export async function create(pass: string) {
	const s = random(32);
	const salt = random(16);
	const sealed = await seal(await kek(pass, salt), s);
	await api('/e2e/key', {
		method: 'PUT',
		body: { public_key: b64(xwing.keygen(s).publicKey), sealed_key: b64(sealed), salt: b64(salt) }
	});
	remember(s);
}

/** Opens the sealed key; false for a wrong passphrase. */
export async function unlock(pass: string) {
	if (!pair) return false;
	try {
		remember(await unseal(await kek(pass, unb64(pair.salt)), unb64(pair.sealed_key)));
		return true;
	} catch {
		return false;
	}
}

/** Drops every remembered key from this browser (on logout). */
export function forget() {
	for (const k of Object.keys(localStorage)) if (k.startsWith('e2e:')) localStorage.removeItem(k);
	seed = null;
	keyCache.clear();
	e2e.status = 'loading';
}

/** Wipes this browser's key and push subscription first, so they go even when the API can't be reached. */
export async function logout() {
	forget();
	disconnect();
	await disablePush().catch(() => {}); // while still logged in, or the next person here gets this user's notifications
	api('/auth/logout', { method: 'POST' })
		.catch(() => {})
		.finally(() => (location.href = '/login'));
}

/** Public keys of the conversation's members who have one, by user id. */
export const publicKeys = (convId: string) => api<Record<string, string>>(`/conversations/${convId}/keys`);

const ZERO_IV = new Uint8Array(12);

// Binds a message to where it was posted and by whom, so the server can't move or re-attribute it.
const context = (convId: string, sender: string) => enc.encode(`${convId}:${sender}`);

/** Encrypts a payload for every member in keys (which must include the sender, us). */
export async function encrypt(convId: string, keys: Record<string, string>, payload: Payload) {
	const k = random(32);
	const json = enc.encode(JSON.stringify(payload));
	// Pad to 256-byte steps with spaces (JSON ignores them) so the length says less about the text.
	const padded = new Uint8Array(Math.ceil((json.length + 1) / 256) * 256).fill(0x20);
	padded.set(json);
	const wrapped: Record<string, string> = {};
	for (const [user, pk] of Object.entries(keys)) {
		const { cipherText, sharedSecret } = xwing.encapsulate(unb64(pk));
		// The shared secret is fresh for each wrap and used once, so a fixed IV is safe here.
		const box = await seal(sharedSecret as Bytes, k, undefined, ZERO_IV);
		wrapped[user] = b64(cat(cipherText, box.subarray(12)));
	}
	return { ciphertext: b64(await seal(k, padded, context(convId, me))), keys: wrapped };
}

/** Unwraps a message's key K from our wrapped copy; null when we can't (no key for us, or one since replaced). */
function messageKey(key: string | null): Promise<Bytes | null> {
	if (!seed || !key) return Promise.resolve(null);
	const s = seed;
	let k = keyCache.get(key);
	if (!k) {
		k = (async () => {
			try {
				const w = unb64(key);
				const ss = xwing.decapsulate(w.subarray(0, 1120), s); // the X-Wing secret key is the seed
				return await unseal(ss as Bytes, cat(ZERO_IV, w.subarray(1120)));
			} catch {
				return null;
			}
		})();
		keyCache.set(key, k);
	}
	return k;
}

/** Decrypts a message for this user; null when it can't be read (no key for us, or a key since replaced). */
export async function decrypt(
	convId: string,
	sender: string,
	ciphertext: string,
	key: string | null
): Promise<Payload | null> {
	const k = await messageKey(key);
	if (!k) return null;
	try {
		return JSON.parse(new TextDecoder().decode(await unseal(k, unb64(ciphertext), context(convId, sender))));
	} catch {
		return null;
	}
}

// A reaction is bound to its message and reactor, and can't pass for a message (whose context has no "reaction:").
const reactionContext = (convId: string, msgId: string, user: string) =>
	enc.encode(`reaction:${convId}:${msgId}:${user}`);

/** Seals our emoji with the message's own key, padded to 64 bytes (92 sealed, as the server checks). */
export async function sealReaction(convId: string, msgId: string, key: string | null, emoji: string) {
	const k = await messageKey(key);
	const e = enc.encode(emoji);
	if (!k || e.length > 32) return null;
	const padded = new Uint8Array(64).fill(0x20);
	padded.set(e);
	return b64(await seal(k, padded, reactionContext(convId, msgId, me)));
}

/** Opens a member's sealed reaction; null when it can't be read or was tampered with. */
export async function openReaction(convId: string, msgId: string, user: string, key: string | null, ct: string) {
	const k = await messageKey(key);
	if (!k) return null;
	try {
		return new TextDecoder().decode(await unseal(k, unb64(ct), reactionContext(convId, msgId, user))).trimEnd();
	} catch {
		return null;
	}
}

/** Re-encodes photos (except GIFs) to WebP at most 2048px, which also drops EXIF such as GPS. */
async function scrub(file: File): Promise<Blob> {
	if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
	const img = await createImageBitmap(file);
	const scale = Math.min(1, 2048 / Math.max(img.width, img.height));
	const canvas = new OffscreenCanvas(Math.round(img.width * scale), Math.round(img.height * scale));
	canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
	return canvas.convertToBlob({ type: 'image/webp', quality: 0.85 });
}

/** Encrypts and uploads a file; the returned description goes inside the message payload. */
export async function uploadFile(file: File, onProgress?: (p: number) => void) {
	const blob = await scrub(file);
	const k = random(32);
	const box = await seal(k, new Uint8Array(await blob.arrayBuffer()));
	const { id } = await upload(new File([box], 'blob'), onProgress, true);
	return { id, key: b64(k), type: blob.type };
}

/** The sender picks a file's type, and a blob: page runs as our own site: only types that can't hold scripts (not SVG). */
export const safeType = (type: string) =>
	/^(image\/(webp|jpeg|png|gif|avif|heic|heif)|video\/[\w.+-]+)$/.test(type) ? type : 'application/octet-stream';

const files = new Map<string, Promise<string>>();

/** Downloads and decrypts an attachment once per page load; resolves to an object URL. */
export function fileUrl(f: NonNullable<Payload['file']>) {
	let url = files.get(f.id);
	if (!url) {
		url = fetch(mediaUrl(f.id))
			.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
			.then((b) => unseal(unb64(f.key), new Uint8Array(b)))
			.then((plain) => URL.createObjectURL(new Blob([plain], { type: safeType(f.type) })));
		url.catch(() => files.delete(f.id));
		files.set(f.id, url);
	}
	return url;
}
