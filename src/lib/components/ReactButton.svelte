<!-- Like button with a reaction picker: hover (pointer), long-press (touch), right-click or ArrowUp opens it.
     The chosen reaction pops in; the update is optimistic and rolls back if the request fails. -->
<script lang="ts">
	import { api, errorText } from '#lib/api.ts';
	import { pop } from '#lib/motion.ts';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { ReactionKind } from '#lib/types.ts';
	import { ThumbsUp } from '@lucide/svelte';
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
	let closing: ReturnType<typeof setTimeout>;
	let pressed = false;
	let picker = $state<HTMLDivElement>();

	let sending = false;
	export async function set(kind: ReactionKind | null) {
		picking = false;
		const prev = mine;
		// One request at a time: two in flight can land in either order and leave the server out of step
		if (prev === kind || sending) return;
		if (prev) counts[prev] = (counts[prev] ?? 1) - 1;
		if (kind) counts[kind] = (counts[kind] ?? 0) + 1;
		mine = kind;
		sending = true;
		try {
			await api(`/reactions/${subject}/${id}`, kind ? { method: 'PUT', body: { kind } } : { method: 'DELETE' });
		} catch (err) {
			mine = prev; // roll back the optimistic update
			if (kind) counts[kind]!--;
			if (prev) counts[prev] = (counts[prev] ?? 0) + 1;
			toast(errorText(err), { tone: 'error' });
		} finally {
			sending = false;
		}
	}

	function open() {
		picking = true;
		requestAnimationFrame(() => picker?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }));
	}

	function pickerKeys(e: KeyboardEvent) {
		const all = [...picker!.querySelectorAll<HTMLElement>('button')];
		const i = all.indexOf(document.activeElement as HTMLElement);
		if (e.key === 'ArrowRight') all[(i + 1) % all.length].focus();
		else if (e.key === 'ArrowLeft') all[(i - 1 + all.length) % all.length].focus();
		else if (e.key === 'Escape') picking = false;
		else return;
		e.preventDefault();
	}

	const current = $derived(kinds.find((k) => k.kind === mine));
</script>

<div
	class="wrap"
	role="group"
	onpointerenter={(e) => {
		if (e.pointerType !== 'mouse') return;
		clearTimeout(closing);
		if (!picking) timer = setTimeout(() => (picking = true), 400);
	}}
	onpointerleave={(e) => {
		clearTimeout(timer);
		// A short grace period, so a slightly off path to the picker doesn't close it
		if (e.pointerType === 'mouse') closing = setTimeout(() => (picking = false), 300);
	}}
	onfocusout={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && (picking = false)}
>
	<button
		class={['react', small && 'small', mine && 'on']}
		aria-pressed={!!mine}
		onpointerdown={(e) => {
			if (e.pointerType !== 'touch') return;
			pressed = false;
			timer = setTimeout(() => ((pressed = true), open()), 450);
		}}
		onpointerup={() => clearTimeout(timer)}
		onclick={(e) => {
			if (pressed) return e.preventDefault();
			set(mine ? null : 'like');
		}}
		oncontextmenu={(e) => {
			e.preventDefault();
			open();
		}}
		onkeydown={(e) => e.key === 'ArrowUp' && (e.preventDefault(), open())}
	>
		{#key mine}
			<span class={['g', mine && 'bounce']}>
				{#if current}
					{current.glyph}
				{:else}
					<ThumbsUp size={small ? 15 : 18} />
				{/if}
			</span>
		{/key}
		<span>{current ? current.label() : kinds[0].label()}</span>
	</button>
	{#if picking}
		<div
			class="picker"
			role="menu"
			tabindex="-1"
			bind:this={picker}
			onkeydown={pickerKeys}
			transition:pop={{ start: 0.85 }}
		>
			{#each kinds as k, i (k.kind)}
				<button
					role="menuitem"
					title={k.label()}
					aria-label={k.label()}
					class={{ sel: k.kind === mine }}
					style:animation-delay="{i * 30}ms"
					onclick={() => set(k.kind === mine ? null : k.kind)}
				>
					{k.glyph}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
	}
	.react {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--s2);
		height: 40px;
		padding: 0 var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: var(--text-2);
		font: 600 var(--fs-sm) var(--font);
		cursor: pointer;
		user-select: none;
		-webkit-touch-callout: none;
		transition:
			background-color var(--t-fast) var(--ease-out),
			color var(--t-fast) var(--ease-out),
			transform var(--t-fast) var(--ease-out);
	}
	.react:hover {
		background: var(--surface-2);
		color: var(--text);
	}
	.react:active {
		transform: scale(0.95);
	}
	.react.on {
		color: var(--brand);
	}
	.small {
		height: 28px;
		padding: 0 6px;
		font-size: var(--fs-xs);
		gap: 4px;
	}
	.g {
		display: inline-grid;
		place-items: center;
		font-size: 1.1em;
		line-height: 1;
	}
	.bounce {
		animation: pop 360ms var(--ease-spring);
	}
	.picker {
		position: absolute;
		bottom: calc(100% + 6px);
		left: 0;
		z-index: var(--z-sheet);
		display: flex;
		gap: 2px;
		padding: 6px;
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		transform-origin: bottom left;
	}
	/* Bridges the gap to the button, so moving the pointer up keeps it inside */
	.picker::after {
		content: "";
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		height: 10px;
	}
	.picker button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: none;
		font-size: 26px;
		line-height: 1;
		cursor: pointer;
		animation: fan 260ms var(--ease-spring) both;
		transition: transform var(--t-fast) var(--ease-spring);
	}
	.picker button:hover,
	.picker button:focus-visible {
		outline: none;
		transform: translateY(-6px) scale(1.25);
	}
	.picker .sel {
		background: var(--brand-soft);
	}
	@keyframes fan {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.6);
		}
	}
</style>
