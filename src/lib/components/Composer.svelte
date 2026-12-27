<!-- Write a post: text, photos or video, a song, and a poll. The draft survives navigation; press n anywhere on the page to start writing. -->
<script lang="ts">
	import { ChartBar, Crop, ImagePlus, Music, Plus, X } from '@lucide/svelte';
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { api, errorText, mediaUrl, upload } from '#lib/api.ts';
	import { type Edit, feedRatio } from '#lib/crop.ts';
	import { flip, pop, slide } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { reorder, sortable } from '#lib/reorder.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Media, Post, Track } from '#lib/types.ts';
	import { Avatar, Button } from '#lib/ui/index.ts';
	import ImageEditor from './ImageEditor.svelte';
	import MoveButtons from './MoveButtons.svelte';
	import MusicChip from './MusicChip.svelte';
	import MusicPicker from './MusicPicker.svelte';

	let {
		targetType = 'profile',
		targetId = '',
		placeholder = m.composer_placeholder(),
		hotkey = true,
		onposted
	}: {
		targetType?: Post['target_type'];
		targetId?: string;
		placeholder?: string;
		hotkey?: boolean;
		onposted: (p: Post) => void;
	} = $props();

	type Pending = {
		key: number;
		file: File; // as picked: editing again starts from here
		preview: string;
		ratio?: number; // known once the preview shows
		progress: number;
		media?: Media;
		error?: string;
	};
	const draftKey = untrack(() => `draft:${targetType}:${targetId}`);
	let body = $state('');
	let files = $state<Pending[]>([]);
	let editing = $state(false);
	let edited = $state.raw<Pending>();
	let busy = $state(false);
	let error = $state('');
	let focused = $state(false);
	let music = $state<Track | null>(null);
	let musicStart = $state(0); // where the 15 s clip starts in the 30 s preview
	const secs = (s: number) => `0:${String(s).padStart(2, '0')}`;
	let picking = $state(false);
	let poll = $state<{ options: string[]; days: number } | null>(null);
	const answers = $derived(poll?.options.filter((o) => o.trim()) ?? []);
	let key = 0;
	let area: HTMLTextAreaElement;

	onMount(() => (body = sessionStorage.getItem(draftKey) ?? ''));
	$effect(() => {
		if (body) sessionStorage.setItem(draftKey, body);
		else sessionStorage.removeItem(draftKey);
	});

	const uploading = $derived(files.some((f) => !f.media && !f.error));
	const canPost = $derived(
		!busy &&
			!uploading &&
			(poll ? body.trim() !== '' && answers.length > 1 : body.trim() !== '' || files.some((f) => f.media))
	);
	const open = $derived(focused || body !== '' || files.length > 0 || music !== null || poll !== null);

	// Previews hold the picked file in memory until their URL is revoked
	function drop(list: Pending[]) {
		for (const f of list) if (f.preview) URL.revokeObjectURL(f.preview);
		files = files.filter((f) => !list.includes(f));
	}

	/** Puts a file at place i and uploads it. `file` is the photo as picked, `out` what is left of it after editing.
	 * With an `edit` the server has yet to make it. */
	function add(i: number, file: File, out = file, edit?: Edit) {
		files[i] = {
			key: key++,
			file,
			preview: file.type.startsWith('image/') ? URL.createObjectURL(out) : '',
			progress: 0
		};
		const item = files[i];
		upload(out, (x) => (item.progress = x), false, edit)
			.then((media) => {
				item.media = media;
				if (!edit) return;
				URL.revokeObjectURL(item.preview);
				item.preview = mediaUrl(media.id);
			})
			.catch((err) => (item.error = errorText(err)));
	}

	function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		for (const file of Array.from(input.files ?? []).slice(0, 10 - files.length)) add(files.length, file);
		input.value = '';
	}

	const move = (from: number, to: number) => (files = reorder(files, from, to));

	// A carousel shows everything in the shape of its first item
	const lead = $derived(files[0]?.ratio ?? (files[0]?.media && files[0].media.width / files[0].media.height));

	function replace(out: File, edit?: Edit) {
		const i = files.findIndex((f) => f.key === edited?.key);
		if (i < 0) return;
		URL.revokeObjectURL(files[i].preview);
		add(i, files[i].file, out, edit); // a new item, so the answer to the first upload can't end up in it
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!canPost) return;
		busy = true;
		error = '';
		try {
			const post = await api<Post>('/posts', {
				method: 'POST',
				body: {
					target_type: targetType,
					target_id: targetId,
					body,
					media_ids: files.flatMap((f) => (f.media ? [f.media.id] : [])),
					music_id: music?.id ?? null,
					music_start: music ? musicStart : 0,
					poll: poll && { options: answers, days: poll.days }
				}
			});
			body = '';
			music = null;
			poll = null;
			drop(files);
			area.blur();
			onposted(post);
			toast(m.posted());
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}

	function hot(e: KeyboardEvent) {
		if (!hotkey || e.key !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
		if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
		e.preventDefault();
		area.focus();
	}
</script>

<svelte:window onkeydown={hot} />

<form class={['composer', open && 'open']} onsubmit={submit}>
	<div class="head">
		{#if page.data.me}
			<Avatar user={page.data.me} size={44} />
		{/if}
		<textarea
			bind:this={area}
			bind:value={body}
			placeholder={poll ? m.poll_question() : placeholder}
			rows="1"
			aria-label={poll ? m.poll_question() : placeholder}
			maxlength="10000"
			onfocus={() => (focused = true)}
			onblur={() => (focused = false)}
			onkeydown={(e) => {
				if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) (e.currentTarget.form as HTMLFormElement).requestSubmit();
			}}
		></textarea>
	</div>

	{#if files.length}
		<ul class="files" transition:slide>
			{#each files as f, i (f.key)}
				<li animate:flip transition:pop {@attach sortable(i, move)}>
					{#if f.preview}
						<img
							src={f.preview}
							alt=""
							draggable="false"
							onload={(e) => {
								const img = e.currentTarget as HTMLImageElement;
								f.ratio = img.naturalWidth / img.naturalHeight;
							}}
						>
					{:else}
						<span class="vid">{f.file.name}</span>
					{/if}
					{#if f.error}
						<span class="state err">{f.error}</span>
					{:else if !f.media}
						<span
							class="prog"
							style:--p={f.progress}
							aria-label={m.uploading({ pct: Math.round(f.progress * 100) })}
						></span>
					{/if}
					{#if !f.error}
						<MoveButtons {i} count={files.length} {move} />
					{/if}
					<button type="button" class="rm" aria-label={m.remove()} onclick={() => drop([f])}>
						<X size={14} />
					</button>
					{#if f.ratio}
						<button
							type="button"
							class="rm ed"
							aria-label={m.adjust_photo()}
							title={m.adjust_photo()}
							onclick={() => {
								edited = f;
								editing = true;
							}}
						>
							<Crop size={14} />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if music}
		<div class="song" transition:slide>
			<MusicChip track={music} from={musicStart}>
				<button type="button" class="rm-song" aria-label={m.remove_music()} onclick={() => (music = null)}>
					<X size={16} />
				</button>
			</MusicChip>
			<label class="clip">
				<span>{m.music_clip({ from: secs(musicStart), to: secs(musicStart + 15) })}</span>
				<input type="range" min="0" max="15" step="1" bind:value={musicStart}>
			</label>
		</div>
	{/if}

	{#if poll}
		<div class="poll" transition:slide>
			{#each poll.options as _, i (i)}
				<div class="answer">
					<input
						bind:value={poll.options[i]}
						placeholder={m.poll_option({ n: i + 1 })}
						aria-label={m.poll_option({ n: i + 1 })}
						maxlength="100"
					>
					{#if poll.options.length > 2}
						<button type="button" class="rm-song" aria-label={m.remove()} onclick={() => poll?.options.splice(i, 1)}>
							<X size={16} />
						</button>
					{/if}
				</div>
			{/each}
			<div class="answer">
				{#if poll.options.length < 6}
					<button type="button" class="attach" onclick={() => poll?.options.push('')}>
						<Plus size={18} /> {m.poll_add_option()}
					</button>
				{/if}
				<label class="runs">
					{m.poll_runs()}
					<select bind:value={poll.days}>
						{#each [3, 7, 14, 30] as days (days)}
							<option value={days}>{m.poll_days({ count: days })}</option>
						{/each}
					</select>
				</label>
			</div>
		</div>
	{/if}

	{#if error}
		<p class="error" role="alert" transition:slide>{error}</p>
	{/if}

	<div class="bar">
		<label class="attach">
			<ImagePlus size={20} />
			<span>{m.add_media()}</span>
			<input
				type="file"
				accept="image/*,video/*"
				multiple
				onchange={pick}
				class="visually-hidden"
				disabled={files.length >= 10}
			>
		</label>
		<button type="button" class="attach" onclick={() => (picking = true)}>
			<Music size={20} />
			<span>{m.add_music()}</span>
		</button>
		<button
			type="button"
			class="attach"
			aria-pressed={poll !== null}
			onclick={() => (poll = poll ? null : { options: ['', ''], days: 7 })}
		>
			<ChartBar size={20} />
			<span>{m.add_poll()}</span>
		</button>
		<Button variant="primary" size="sm" loading={busy} disabled={!canPost}>{m.post()}</Button>
	</div>
</form>

{#if edited}
	<ImageEditor
		bind:open={editing}
		file={edited.file}
		ratio={lead && files[0].key !== edited.key ? feedRatio(lead) : undefined}
		onsave={replace}
	/>
{/if}

<MusicPicker
	bind:open={picking}
	onpick={(t) => {
		music = t;
		musicStart = 0;
	}}
/>

<style>
	.composer {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
		padding: var(--s4) var(--s4) var(--s3) var(--s5);
		border: 1px solid var(--border);
		border-radius: var(--r-md);
		background: var(--surface);
		transition:
			border-color var(--t-base) var(--ease-out),
			box-shadow var(--t-base) var(--ease-out);
	}
	.composer.open {
		border-color: color-mix(in srgb, var(--brand) 40%, var(--border));
		box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand) 8%, transparent);
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: var(--s3);
	}
	textarea {
		flex: 1;
		min-height: 44px;
		max-height: 50dvh;
		padding: 10px 2px;
		border: 0;
		background: none;
		box-shadow: none !important;
		resize: none;
		field-sizing: content;
		font-size: var(--fs-lg);
		line-height: 1.4;
	}
	textarea:focus {
		background: none;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2);
		padding-top: var(--s3);
		border-top: 1px solid var(--border);
	}
	.attach {
		display: inline-flex;
		align-items: center;
		gap: var(--s2);
		height: 36px;
		padding: 0 var(--s3);
		border-radius: var(--r-pill);
		color: var(--text-2);
		font-size: var(--fs-sm);
		font-weight: 600;
		cursor: pointer;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.attach {
		border: 0;
		background: none;
	}
	.attach[aria-pressed="true"] {
		background: var(--brand-soft);
	}
	.bar > :global(:last-child) {
		margin-left: auto;
	}
	.poll {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		padding-left: 56px;
	}
	.answer {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.answer input {
		flex: 1;
		min-width: 0;
	}
	.runs {
		display: flex;
		align-items: center;
		gap: var(--s2);
		margin-left: auto;
		color: var(--text-2);
		font-size: var(--fs-sm);
	}
	.runs select {
		width: auto;
	}
	.song {
		padding-left: 56px;
	}
	.clip {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin-top: var(--s2);
		color: var(--text-2);
		font-size: var(--fs-sm);
		font-variant-numeric: tabular-nums;
	}
	.clip span {
		flex: none;
	}
	.clip input {
		flex: 1;
		accent-color: var(--brand);
	}
	.rm-song {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-2);
		cursor: pointer;
	}
	.rm-song:hover {
		background: var(--surface-2);
	}
	.attach :global(svg) {
		color: var(--success);
	}
	.attach:hover {
		background: var(--surface-2);
	}
	.attach:focus-within {
		outline: 2px solid var(--brand);
	}
	.files {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		padding-left: 56px;
	}
	.files li {
		position: relative;
		width: 96px;
		height: 96px;
		overflow: hidden;
		border-radius: var(--r-sm);
		background: var(--surface-2);
	}
	.files img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.vid {
		display: block;
		padding: var(--s2);
		font-size: 12px;
		word-break: break-all;
	}
	/* Upload progress as a ring drawn with a conic gradient */
	.prog {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: conic-gradient(#fff calc(var(--p) * 1turn), rgb(255 255 255 / 0.3) 0);
		mask: radial-gradient(circle, transparent 12px, #000 13px);
		filter: drop-shadow(0 0 4px rgb(0 0 0 / 0.5));
	}
	.state {
		position: absolute;
		inset: auto 0 0;
		padding: 2px 6px;
		font-size: 11px;
		color: #fff;
	}
	.err {
		background: var(--danger);
	}
	.rm {
		position: absolute;
		top: 4px;
		right: 4px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6);
		color: #fff;
		cursor: pointer;
	}
	.ed {
		right: auto;
		left: 4px;
	}
	.error {
		color: var(--danger);
		font-size: var(--fs-sm);
	}
	@media (max-width: 480px) {
		.files,
		.poll,
		.song {
			padding-left: 0;
		}
	}
</style>
