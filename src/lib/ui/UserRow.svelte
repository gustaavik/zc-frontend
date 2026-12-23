<!-- Avatar + name + sub line, linking somewhere. `trailing` sits at the right (a button, a badge). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Avatar from './Avatar.svelte';
	import Supporter from '#lib/components/Supporter.svelte';
	import Verified from '#lib/components/Verified.svelte';
	import type { UserRef } from '#lib/types.ts';

	let {
		user,
		href = `/u/${user.handle}`,
		sub,
		size = 40,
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

<div class="ui-row">
	<a class="main" {href}>
		<Avatar {user} {size} />
		<span class="txt">
			<span class={['name', bold && 'bold']}
				>{user.display_name}{#if user.verified}
					<Verified />
				{/if}{#if user.supporter}
					<Supporter />
				{/if}</span
			>
			{#if sub}
				<span class="sub">{sub}</span>
			{/if}
		</span>
	</a>
	{@render trailing?.()}
</div>

<style>
	.ui-row {
		display: flex;
		align-items: center;
		gap: var(--s2);
		margin: 0 calc(var(--s2) * -1);
		padding: 6px var(--s2);
		border-radius: var(--r-sm);
		transition: background-color var(--t-fast) var(--ease-out);
	}
	.ui-row:hover {
		background: var(--surface-2);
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
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: var(--fs-sm);
		font-weight: 550;
	}
	.bold {
		font-weight: 750;
	}
	.sub {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
</style>
