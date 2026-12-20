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
		<strong
			>{c.name}
			{#if c.visibility === 'private'}
				<Lock size={13} aria-label={m.private()} />
			{/if}</strong
		>
		<span class="small muted"
			>{m.members_count({ count: c.member_count })}{#if c.description}
				· {c.description}
			{/if}</span
		>
	</span>
</a>

<style>
	.cc {
		display: flex;
		align-items: center;
		gap: var(--s3);
		padding: var(--s3) var(--s4);
		text-decoration: none;
	}
	.cc:hover {
		background: var(--sunk);
	}
	.logo {
		display: grid;
		flex: none;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: var(--r-sm);
		background: var(--accent-soft) center / cover;
		color: var(--accent);
		font: 500 22px var(--serif);
	}
	.txt {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.txt .small {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
