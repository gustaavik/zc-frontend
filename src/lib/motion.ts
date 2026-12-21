// Every animation in the app goes through here, so reduced motion is honoured in one place.
import { cubicOut, backOut } from 'svelte/easing';
import { fade as sFade, fly as sFly, scale as sScale, slide as sSlide } from 'svelte/transition';
import { flip as sFlip } from 'svelte/animate';
import type { FlipParams } from 'svelte/animate';
import type { FadeParams, FlyParams, ScaleParams, SlideParams } from 'svelte/transition';

export const reduced = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const d = (ms: number) => (reduced() ? 0 : ms);

export const fade = (n: Element, p: FadeParams = {}) => sFade(n, { ...p, duration: d(p.duration ?? 160) });
export const fly = (n: Element, p: FlyParams = {}) =>
	sFly(n, { y: 8, easing: cubicOut, ...p, duration: d(p.duration ?? 220) });
export const pop = (n: Element, p: ScaleParams = {}) =>
	sScale(n, { start: 0.96, easing: cubicOut, ...p, duration: d(p.duration ?? 160) });
export const slide = (n: Element, p: SlideParams = {}) =>
	sSlide(n, { easing: cubicOut, ...p, duration: d(p.duration ?? 220) });
export const springIn = (n: Element, p: ScaleParams = {}) =>
	sScale(n, { start: 0.6, easing: backOut, ...p, duration: d(p.duration ?? 260) });
export const flip = (n: Element, a: { from: DOMRect; to: DOMRect }, p: FlipParams = {}) =>
	sFlip(n, a, { easing: cubicOut, ...p, duration: d(typeof p.duration === 'number' ? p.duration : 260) });

/** One-shot entrance for the first items of a list: fade up, 40ms apart. Later items appear at once. */
export function rise(node: HTMLElement, i = 0) {
	if (reduced() || i > 5) return;
	node.style.animation = `rise var(--t-slow) var(--ease-out) ${i * 40}ms both`;
	node.addEventListener('animationend', () => (node.style.animation = ''), { once: true });
}
