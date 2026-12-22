<!-- A song: cover, title and artist, with play/pause for its 30-second preview, which loops. Only one song plays on the page
     at a time. With `from`, only the 15 seconds from there play, looped. Posts' songs (`autoplay`) also get a mute toggle that holds for every song and is remembered in localStorage.
     With `autoplay`, the song starts by itself while its post is the one in focus: mostly on screen and nearest the middle.
     Browsers only allow sound after the visitor has clicked or tapped the page once; muted, it plays straight away.
     `children` goes at the end, for a remove or choose button. -->
<script module lang="ts">
	type Chip = { play: () => void; stop: () => void; seen: boolean };
	let current: HTMLAudioElement | null = null;
	let muted = $state(false); // read from localStorage after mount, so server and browser render the same

	function toggleMute() {
		muted = !muted;
		localStorage.setItem('music-muted', muted ? '1' : '0');
		if (current) current.muted = muted;
	}
	const chips = new Map<Element, Chip>(); // post element → its song
	let active: Chip | undefined;
	let io: IntersectionObserver | undefined;

	// The post in focus: at least 60% of it on screen (or 60% of the screen, for tall posts), centre nearest the middle.
	function refocus(entries: IntersectionObserverEntry[]) {
		for (const e of entries) {
			const chip = chips.get(e.target);
			if (chip)
				chip.seen =
					e.intersectionRect.height > 0 &&
					e.intersectionRect.height >= 0.6 * Math.min(e.boundingClientRect.height, innerHeight);
		}
		let next: Chip | undefined;
		let best = Infinity;
		for (const [el, chip] of chips) {
			if (!chip.seen) continue;
			const r = el.getBoundingClientRect();
			const d = Math.abs(r.top + r.height / 2 - innerHeight / 2);
			if (d < best) [next, best] = [chip, d];
		}
		if (next === active) return;
		active?.stop();
		active = next;
		active?.play();
	}

	function watch(el: Element, chip: Chip) {
		if (!io) {
			io = new IntersectionObserver(refocus, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
			// Autoplay was likely blocked until now: start the post in focus on the first click, tap or key press.
			for (const t of ['pointerdown', 'keydown'])
				addEventListener(t, () => active?.play(), { once: true, capture: true });
		}
		chips.set(el, chip);
		io.observe(el);
		return () => {
			io?.unobserve(el);
			chips.delete(el);
			if (active === chip) active = undefined;
		};
	}
</script>

<script lang="ts">
	import { Music, Pause, Play, Volume2, VolumeX } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Track } from '#lib/types.ts';

	let {
		track,
		from,
		autoplay = false,
		children
	}: { track: Track; from?: number; autoplay?: boolean; children?: Snippet } = $props();
	const clipSecs = 15;
	let audio: HTMLAudioElement | null = null;
	let playing = $state(false);
	let paused = false; // paused by the visitor: don't restart until the post has left the screen

	function start() {
		if (!audio) {
			audio = new Audio(`/api/music/${track.id}/preview`);
			audio.loop = true;
			audio.onplay = () => (playing = true);
			audio.onpause = audio.onended = () => (playing = false);
			audio.ontimeupdate = () => audio && outside() && (audio.currentTime = from!);
		}
		if (outside()) audio.currentTime = from!;
		if (current && current !== audio) current.pause();
		current = audio;
		audio.muted = muted;
		audio.play().catch(() => (playing = false)); // blocked until the visitor has interacted with the page
	}

	// true when a clip is set and playback has left it (timeupdate fires ~4 times a second, so it may overrun by that much)
	function outside() {
		return from !== undefined && !!audio && (audio.currentTime < from || audio.currentTime >= from + clipSecs);
	}

	// Moving the composer's slider jumps to the new start
	$effect(() => {
		if (from !== undefined && audio) audio.currentTime = from;
	});

	function toggle() {
		paused = playing;
		if (playing) audio?.pause();
		else start();
	}

	const chip: Chip = {
		play: () => !paused && start(),
		stop: () => {
			paused = false;
			audio?.pause();
		},
		seen: false
	};

	onMount(() => (muted = localStorage.getItem('music-muted') === '1'));
	onDestroy(() => audio?.pause());
</script>

<div class="music" {@attach (n) => (autoplay ? watch(n.closest('article') ?? n, chip) : undefined)}>
	<button
		type="button"
		class="play"
		onclick={toggle}
		aria-label={(playing ? m.pause_song : m.play_song)({ title: track.title })}
	>
		{#if track.cover}
			<img src={track.cover} alt="" loading="lazy">
		{/if}
		<span class="icon">
			{#if playing}
				<Pause size={16} fill="currentColor" />
			{:else}
				<Play size={16} fill="currentColor" />
			{/if}
		</span>
	</button>
	<span class="text">
		<strong><Music size={13} aria-hidden="true" /> {track.title}</strong>
		<span>{track.artist}</span>
	</span>
	{#if autoplay}
		<button type="button" class="mute" onclick={toggleMute} aria-pressed={muted} aria-label={m.mute_music()}>
			{#if muted}
				<VolumeX size={18} />
			{:else}
				<Volume2 size={18} />
			{/if}
		</button>
	{/if}
	{@render children?.()}
</div>

<style>
	.music {
		display: flex;
		align-items: center;
		gap: var(--s3);
		min-width: 0;
	}
	.play {
		position: relative;
		flex: none;
		width: 44px;
		height: 44px;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: var(--r-sm);
		background: var(--surface-2);
		cursor: pointer;
	}
	.play img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.icon {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(0 0 0 / 0.35);
		color: #fff;
	}
	.mute {
		display: grid;
		flex: none;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-2);
		cursor: pointer;
	}
	.mute:hover {
		background: var(--surface-2);
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		font-size: var(--fs-sm);
	}
	.text > * {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.text span {
		color: var(--text-2);
	}
</style>
