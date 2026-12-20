<!-- Avatar + name + sub line, linking somewhere. `trailing` sits at the right (a button, a badge). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import type { UserRef } from '#lib/types.ts';

	let {
		user,
		href = `/u/${user.handle}`,
		sub,
		size = 36,
		bold = false,
		trailing
	}: {
		user: Pick<UserRef, 'display_name' | 'avatar_id'> & Partial<UserRef>;
		href?: string;
		sub?: string;
		size?: number;
		bold?: boolean;
		trailing?: Snippet;
	} = $props();
</script>

<div class="user-row">
	<a class="main" {href}>
		<Avatar {user} {size} />
		<span class="txt">
			<span class={['name', bold && 'bold']}
				>{user.display_name}{#if user.verified}
					&nbsp;<Verified />
				{/if}</span
			>
			{#if sub}
				<span class="sub small muted">{sub}</span>
			{/if}
		</span>
	</a>
	{@render trailing?.()}
</div>

<style>
	.user-row {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.main {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--s3);
		min-width: 0;
		text-decoration: none;
	}
	.txt {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.3;
	}
	.name,
	.sub {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-size: 14px;
		font-weight: 500;
	}
	.bold {
		font-weight: 700;
	}
	.sub {
		font-size: 13px;
	}
</style>
