<script lang="ts">
	import { ThumbsUp } from '@lucide/svelte';
	import { api } from '#lib/api.ts';
	import type { ReactionKind } from '#lib/types.ts';
	import { reactions as kinds } from './reactions.ts';

	let {
		subject,
		id,
		mine = $bindable(),
		counts = $bindable(),
		small = false
	}: {
		subject: 'post' | 'comment';
		id: string;
		mine: ReactionKind | null;
		counts: Partial<Record<ReactionKind, number>>;
		small?: boolean;
	} = $props();

	let picking = $state(false);
	let timer: ReturnType<typeof setTimeout>;

	async function set(kind: ReactionKind | null) {
		picking = false;
		const prev = mine;
		if (prev) counts[prev] = (counts[prev] ?? 1) - 1;
		if (kind) counts[kind] = (counts[kind] ?? 0) + 1;
		mine = kind;
		try {
			await api(`/reactions/${subject}/${id}`, kind ? { method: 'PUT', body: { kind } } : { method: 'DELETE' });
		} catch {
			mine = prev; // roll back the optimistic update
			if (kind) counts[kind]!--;
			if (prev) counts[prev] = (counts[prev] ?? 0) + 1;
		}
	}

	const current = $derived(kinds.find((k) => k.kind === mine));
</script>

<div
	class="wrap"
	role="group"
	onmouseenter={() => (timer = setTimeout(() => (picking = true), 350))}
	onmouseleave={() => {
		clearTimeout(timer);
		picking = false;
	}}
>
	<button
		class={['btn ghost', small && 'sm', mine && 'on']}
		aria-pressed={!!mine}
		onclick={() => set(mine ? null : 'like')}
		oncontextmenu={(e) => {
			e.preventDefault();
			picking = true;
		}}
	>
		{#if current}
			<span class="g">{current.glyph}</span> {current.label()}
		{:else}
			<ThumbsUp size={small ? 15 : 18} /> {kinds[0].label()}
		{/if}
	</button>
	{#if picking}
		<div class="picker card" role="menu">
			{#each kinds as k (k.kind)}
				<button role="menuitem" title={k.label()} aria-label={k.label()} onclick={() => set(k.kind)}>{k.glyph}</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
	}
	.on {
		color: var(--accent);
	}
	.g {
		font-size: 16px;
	}
	.picker {
		position: absolute;
		bottom: calc(100% + 4px);
		left: 0;
		z-index: 10;
		display: flex;
		padding: 4px;
		border-radius: 24px;
		box-shadow: 0 6px 20px rgb(0 0 0 / 0.12);
	}
	.picker button {
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 50%;
		background: none;
		font-size: 22px;
		cursor: pointer;
		transition: background-color 0.15s var(--ease);
	}
	.picker button:hover {
		background: var(--sunk);
	}
</style>
