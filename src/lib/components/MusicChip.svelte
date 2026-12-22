<!-- A song: cover, title and artist, with play/pause for its 30-second preview. Only one song plays on the page at a time.
     `children` goes at the end, for a remove or choose button. -->
<script module lang="ts">
	let current: HTMLAudioElement | null = null;
</script>

<script lang="ts">
	import { Music, Pause, Play } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { onDestroy } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Track } from '#lib/types.ts';

	let { track, children }: { track: Track; children?: Snippet } = $props();
	let audio: HTMLAudioElement | null = null;
	let playing = $state(false);

	function toggle() {
		if (playing) return audio?.pause();
		if (!audio) {
			audio = new Audio(`/api/music/${track.id}/preview`);
			audio.onplay = () => (playing = true);
			audio.onpause = audio.onended = () => (playing = false);
		}
		if (current && current !== audio) current.pause();
		current = audio;
		audio.play().catch(() => (playing = false));
	}

	onDestroy(() => audio?.pause());
</script>

<div class="music">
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
