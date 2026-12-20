<script lang="ts">
	import { ImagePlus, X } from '@lucide/svelte';
	import { page } from '$app/state';
	import { api, errorText, upload } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Media, Post } from '#lib/types.ts';
	import Avatar from './Avatar.svelte';

	let {
		targetType = 'profile',
		targetId = '',
		placeholder = m.composer_placeholder(),
		onposted
	}: {
		targetType?: Post['target_type'];
		targetId?: string;
		placeholder?: string;
		onposted: (p: Post) => void;
	} = $props();

	type Pending = { key: number; name: string; preview: string; progress: number; media?: Media; error?: string };
	let body = $state('');
	let files = $state<Pending[]>([]);
	let busy = $state(false);
	let error = $state('');
	let key = 0;

	const uploading = $derived(files.some((f) => !f.media && !f.error));
	const canPost = $derived(!busy && !uploading && (body.trim() !== '' || files.some((f) => f.media)));

	function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		for (const file of Array.from(input.files ?? []).slice(0, 10 - files.length)) {
			const p: Pending = {
				key: key++,
				name: file.name,
				preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
				progress: 0
			};
			files.push(p);
			const item = files[files.length - 1];
			upload(file, (x) => (item.progress = x))
				.then((media) => (item.media = media))
				.catch((err) => (item.error = errorText(err)));
		}
		input.value = '';
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		try {
			const post = await api<Post>('/posts', {
				method: 'POST',
				body: {
					target_type: targetType,
					target_id: targetId,
					body,
					media_ids: files.flatMap((f) => (f.media ? [f.media.id] : []))
				}
			});
			body = '';
			files = [];
			onposted(post);
		} catch (err) {
			error = errorText(err);
		} finally {
			busy = false;
		}
	}
</script>

<form class="composer card" onsubmit={submit}>
	<div class="head">
		{#if page.data.me}
			<Avatar user={page.data.me} size={40} />
		{/if}
		<textarea bind:value={body} {placeholder} rows="1" aria-label={placeholder} maxlength="10000"></textarea>
		<button class="btn soft post-btn" disabled={!canPost}>{busy ? m.posting() : m.post()}</button>
	</div>

	{#if files.length}
		<ul class="files">
			{#each files as f (f.key)}
				<li>
					{#if f.preview}
						<img src={f.preview} alt="">
					{:else}
						<span class="vid">{f.name}</span>
					{/if}
					{#if f.error}
						<span class="state err">{f.error}</span>
					{:else if !f.media}
						<span class="state">{m.uploading({ pct: Math.round(f.progress * 100) })}</span>
					{/if}
					<button
						type="button"
						class="rm"
						aria-label={m.remove()}
						onclick={() => (files = files.filter((x) => x.key !== f.key))}
					>
						<X size={14} />
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	<div class="chips">
		<label class="btn ghost sm attach">
			<ImagePlus size={18} class="ic" />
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
	</div>
	{#if error}
		<p class="error">{error}</p>
	{/if}
</form>

<style>
	.composer {
		display: flex;
		flex-direction: column;
		gap: var(--s3);
		padding: var(--s4);
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: var(--s3);
	}
	textarea {
		flex: 1;
		min-height: 40px;
		padding: 9px 14px;
		border-radius: var(--r-sm);
		resize: none;
		field-sizing: content;
		font-size: 15px;
	}
	.post-btn {
		height: 40px;
		padding: 0 var(--s5);
	}
	.post-btn:disabled {
		opacity: 0.6;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		padding-top: var(--s3);
		border-top: 1px solid var(--line);
	}
	.chips :global(.ic) {
		color: var(--accent);
	}
	.attach {
		flex-direction: row;
		font-weight: 500;
		cursor: pointer;
	}
	.files {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.files li {
		position: relative;
		width: 92px;
		height: 92px;
		border-radius: var(--r-sm);
		overflow: hidden;
		background: var(--sunk);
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
	.state {
		position: absolute;
		inset: auto 0 0;
		padding: 2px 6px;
		background: rgb(0 0 0 / 0.6);
		color: #fff;
		font-size: 11px;
	}
	.state.err {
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
</style>
