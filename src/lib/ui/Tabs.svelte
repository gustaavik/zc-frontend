<!-- Tabs as links (give href) or as buttons (give onselect and use each item's key). One indicator slides to the current tab. -->
<script lang="ts">
	type Tab = { label: string; current: boolean; href?: string; key?: string; count?: number };
	let {
		items,
		label,
		variant = 'underline',
		noscroll = false,
		onselect
	}: {
		items: Tab[];
		label?: string;
		variant?: 'underline' | 'pill';
		noscroll?: boolean;
		onselect?: (key: string) => void;
	} = $props();

	let bar: HTMLElement;
	let x = $state(0);
	let w = $state(0);
	let ready = $state(false);

	function measure() {
		const el = bar?.querySelector<HTMLElement>('[data-current]');
		if (!el) return void (w = 0);
		x = el.offsetLeft;
		w = el.offsetWidth;
		if (!ready) requestAnimationFrame(() => (ready = true)); // no slide on first paint
	}
	$effect(() => {
		void items.map((t) => t.current + t.label);
		measure();
	});
</script>

<svelte:window onresize={measure} />

<nav class={['ui-tabs', variant]} aria-label={label} bind:this={bar}>
	{#each items as t (t.href ?? t.key)}
		{#if t.href}
			<a
				href={t.href}
				aria-current={t.current ? 'page' : undefined}
				data-current={t.current || undefined}
				data-sveltekit-noscroll={noscroll || undefined}
			>
				{t.label}{#if t.count}
					<span class="count">{t.count}</span>
				{/if}
			</a>
		{:else}
			<button
				type="button"
				aria-pressed={t.current}
				data-current={t.current || undefined}
				onclick={() => onselect?.(t.key!)}
			>
				{t.label}{#if t.count}
					<span class="count">{t.count}</span>
				{/if}
			</button>
		{/if}
	{/each}
	<span
		class={['ind', ready && 'anim']}
		style:transform="translateX({x}px)"
		style:width="{w}px"
		aria-hidden="true"
	></span>
</nav>

<style>
	.ui-tabs {
		position: relative;
		display: flex;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.ui-tabs a,
	.ui-tabs button {
		position: relative;
		z-index: 1;
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 6px;
		border: 0;
		background: none;
		color: var(--text-3);
		font: 600 var(--fs-sm) / 1 var(--font);
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition: color var(--t-base) var(--ease-out);
	}
	.ui-tabs a:hover,
	.ui-tabs button:hover {
		color: var(--text);
	}
	[data-current] {
		color: var(--text) !important;
	}
	.count {
		min-width: 20px;
		padding: 3px 6px;
		border-radius: var(--r-pill);
		background: var(--signal);
		color: var(--on-signal);
		font-size: 11px;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.ind {
		position: absolute;
		left: 0;
		pointer-events: none;
	}
	.anim {
		transition:
			transform var(--t-slow) var(--ease-out),
			width var(--t-slow) var(--ease-out); /* absolutely positioned: nothing else reflows */
	}

	.underline {
		gap: var(--s6);
		border-bottom: 1px solid var(--border);
	}
	.underline a,
	.underline button {
		height: 48px;
	}
	.underline .ind {
		bottom: -1px;
		height: 2px;
		background: var(--brand);
	}

	.pill {
		gap: 2px;
		width: fit-content;
		max-width: 100%;
		padding: 4px;
		border-radius: var(--r-pill);
		background: var(--surface-2);
	}
	.pill a,
	.pill button {
		height: 36px;
		padding: 0 var(--s4);
	}
	.pill .ind {
		top: 4px;
		bottom: 4px;
		border-radius: var(--r-pill);
		background: var(--surface);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
	}
</style>
