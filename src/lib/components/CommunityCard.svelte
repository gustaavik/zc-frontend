<script lang="ts">
	import { Lock } from '@lucide/svelte';
	import { mediaUrl } from '#lib/api.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { Community } from '#lib/types.ts';

	let { c }: { c: Community } = $props();
</script>

<a class="cc" href="/c/{c.slug}">
	<span class="logo" style:background-image={c.avatar_id ? `url(${mediaUrl(c.avatar_id)})` : undefined}>
		{#if !c.avatar_id}
			{c.name[0]}
		{/if}
	</span>
	<span class="txt">
		<strong>
			{c.name}
			{#if c.visibility === 'private'}
				<Lock size={13} aria-label={m.private()} />
			{/if}
		</strong>
		<span class="sub">{m.members_count({ count: c.member_count })}</span>
		{#if c.description}
			<span class="desc">{c.description}</span>
		{/if}
	</span>
</a>

<style>
	.cc {
		display: flex;
		align-items: center;
		gap: var(--s4);
		padding: var(--s3) var(--s5);
		text-decoration: none;
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.cc:hover {
		background: var(--surface-2);
	}
	.logo {
		display: grid;
		flex: none;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: var(--r-md);
		background: var(--brand-soft) center / cover;
		color: var(--brand);
		font-size: var(--fs-xl);
		font-weight: 750;
		transition: transform var(--t-base) var(--ease-spring);
	}
	.cc:hover .logo {
		transform: rotate(-4deg) scale(1.05);
	}
	.txt {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.35;
	}
	strong {
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 680;
	}
	.sub {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	.desc {
		overflow: hidden;
		color: var(--text-2);
		font-size: var(--fs-sm);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
