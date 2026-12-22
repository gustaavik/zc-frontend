<!-- Search the music catalogue and pick a song for a post. Each result can be previewed before choosing. -->
<script lang="ts">
	import { api, errorText } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Track } from '#lib/types.ts';
	import { Button, Dialog, SearchField } from '#lib/ui/index.ts';
	import MusicChip from './MusicChip.svelte';

	let { open = $bindable(false), onpick }: { open: boolean; onpick: (t: Track) => void } = $props();
	let q = $state('');
	let results = $state<Track[] | null>(null);
	let error = $state('');

	// Search as the user types, after a pause; a late answer for an older query is dropped.
	$effect(() => {
		const query = q.trim();
		if (!query) return void (results = null);
		const t = setTimeout(async () => {
			try {
				const r = await api<Track[]>(`/music/search?q=${encodeURIComponent(query)}`);
				if (q.trim() === query) [results, error] = [r, ''];
			} catch (err) {
				error = errorText(err);
			}
		}, 300);
		return () => clearTimeout(t);
	});
</script>

<Dialog bind:open title={m.add_music()}>
	<SearchField bind:value={q} placeholder={m.search_music()} label={m.search_music()} />
	{#if error}
		<p class="error" role="alert">{error}</p>
	{:else if results?.length === 0}
		<p class="none">{m.music_none()}</p>
	{:else if results}
		<ul>
			{#each results as t (t.id)}
				<li>
					<MusicChip track={t}>
						<Button
							variant="ghost"
							size="sm"
							type="button"
							onclick={() => {
								onpick(t);
								open = false;
							}}
						>
							{m.choose_song()}
						</Button>
					</MusicChip>
				</li>
			{/each}
		</ul>
	{/if}
</Dialog>

<style>
	ul {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		max-height: 60dvh;
		margin-top: var(--s3);
		overflow-y: auto;
	}
	.none,
	.error {
		margin-top: var(--s3);
		color: var(--text-3);
		font-size: var(--fs-sm);
	}
	.error {
		color: var(--danger);
	}
</style>
