<!-- Renders the toast queue. Mounted once in the root layout. Toasts slide in, stack with a reflow animation, pause on hover and can be swiped away. -->
<script lang="ts">
	import { CircleAlert, X } from '@lucide/svelte';
	import { arm, dismiss, hold, toasts } from '#lib/toasts.svelte.ts';
	import { flip, fly } from '#lib/motion.ts';
	import { m } from '#lib/paraglide/messages.js';

	let drag = $state<{ id: number; x0: number; dx: number } | null>(null);
</script>

<ol class="toaster" aria-live="polite" aria-label={m.notifications_title()}>
	{#each toasts as t (t.id)}
		<li
			class={['toast', t.tone]}
			role={t.tone === 'error' ? 'alert' : 'status'}
			animate:flip
			in:fly={{ y: 24 }}
			out:fly={{ x: drag?.id === t.id ? 300 : 0, y: drag?.id === t.id ? 0 : 12, duration: 180 }}
			style:transform={drag?.id === t.id ? `translateX(${drag.dx}px)` : undefined}
			style:opacity={drag?.id === t.id ? 1 - Math.abs(drag.dx) / 300 : undefined}
			onpointerenter={() => hold(t.id)}
			onpointerleave={() => arm(t.id, 2500)}
			onpointerdown={(e) => {
				if ((e.target as HTMLElement).closest('button')) return;
				drag = { id: t.id, x0: e.clientX, dx: 0 };
				(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			}}
			onpointermove={(e) => drag?.id === t.id && (drag.dx = Math.max(0, e.clientX - drag.x0))}
			onpointerup={() => {
				if (drag && drag.dx > 80) dismiss(t.id);
				else drag = null;
			}}
		>
			{#if t.tone === 'error'}
				<CircleAlert size={18} />
			{/if}
			<span class="text">{t.text}</span>
			{#if t.action}
				<button
					class="act"
					onclick={() => {
						t.action!.run();
						dismiss(t.id);
					}}
				>
					{t.action.label}
				</button>
			{/if}
			<button class="x" aria-label={m.close()} onclick={() => dismiss(t.id)}><X size={16} /></button>
		</li>
	{/each}
</ol>

<style>
	.toaster {
		position: fixed;
		right: var(--s5);
		bottom: var(--s5);
		z-index: var(--z-toast);
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: var(--s2);
		pointer-events: none;
	}
	.toast {
		display: flex;
		align-items: center;
		gap: var(--s3);
		min-height: 48px;
		max-width: min(420px, calc(100vw - 24px));
		padding: 6px 6px 6px var(--s4);
		border-radius: var(--r-md);
		background: var(--text);
		color: var(--surface);
		box-shadow: var(--shadow-pop);
		font-size: var(--fs-sm);
		font-weight: 500;
		pointer-events: auto;
		touch-action: pan-y;
		user-select: none;
	}
	.toast.error {
		background: var(--danger);
		color: #fff;
	}
	.text {
		flex: 1;
		padding: 6px 0;
	}
	.act {
		height: 36px;
		padding: 0 var(--s3);
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.act:hover,
	.x:hover {
		background: color-mix(in srgb, currentColor 14%, transparent);
	}
	.x {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--r-sm);
		background: none;
		color: inherit;
		opacity: 0.7;
		cursor: pointer;
	}
	@media (max-width: 899px) {
		.toaster {
			right: 12px;
			left: 12px;
			bottom: calc(76px + env(safe-area-inset-bottom));
			align-items: center;
		}
	}
</style>
