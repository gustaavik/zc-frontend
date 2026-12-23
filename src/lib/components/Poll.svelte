<!-- A post's poll. Results show once you've voted or it has ended; until then you can change your vote. -->
<script lang="ts">
	import { Check } from '@lucide/svelte';
	import { api, errorText } from '#lib/api.ts';
	import { dateTime } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from '#lib/toasts.svelte.ts';
	import type { Post } from '#lib/types.ts';

	let { post = $bindable(), poll }: { post: Post; poll: NonNullable<Post['poll']> } = $props();
	let busy = $state(false);

	const pct = (i: number) => (poll.votes && poll.total ? Math.round((poll.votes[i] / poll.total) * 100) : 0);

	async function vote(choice: number) {
		if (busy || choice === poll.my_choice) return;
		busy = true;
		try {
			post = await api<Post>(`/posts/${post.id}/vote`, { method: 'PUT', body: { choice } });
		} catch (err) {
			toast(errorText(err), { tone: 'error' });
		} finally {
			busy = false;
		}
	}
</script>

<div class="poll" role="group" aria-label={post.body}>
	{#each poll.options as option, i (i)}
		<button
			class={['option', poll.my_choice === i && 'mine']}
			style:--pct="{pct(i)}%"
			aria-pressed={poll.my_choice === i}
			disabled={poll.closed}
			onclick={() => vote(i)}
		>
			<span class="label">{option}</span>
			{#if poll.my_choice === i}
				<Check size={16} aria-label={m.poll_my_vote()} />
			{/if}
			{#if poll.votes}
				<span class="num">{pct(i)}% ({poll.votes[i]})</span>
			{/if}
		</button>
	{/each}
	<p class="meta">
		{m.poll_votes({ count: poll.total })}
		·
		{(poll.closed ? m.poll_ended : m.poll_ends)({ date: dateTime(poll.ends_at) })}
	</p>
	{#if !poll.closed}
		<p class="meta">{poll.my_choice === null ? m.poll_hint() : m.poll_change_hint()}</p>
	{/if}
</div>

<style>
	.poll {
		display: flex;
		flex-direction: column;
		gap: var(--s2);
		padding: 0 var(--s5) var(--s3);
	}
	.option {
		display: flex;
		align-items: center;
		gap: var(--s2);
		min-height: 44px;
		padding: var(--s2) var(--s3);
		border: 1px solid var(--border);
		border-radius: var(--r-sm);
		background: linear-gradient(var(--brand-soft), var(--brand-soft)) no-repeat left / var(--pct) 100%;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background-size var(--t-base) var(--ease-out),
			border-color var(--t-fast) var(--ease-out);
	}
	.option:hover:enabled,
	.mine {
		border-color: var(--brand);
	}
	.option:disabled {
		cursor: default;
	}
	.label {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.mine .label {
		font-weight: 600;
	}
	.num {
		font-size: var(--fs-sm);
		font-variant-numeric: tabular-nums;
	}
	.meta {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	@media (max-width: 420px) {
		.poll {
			padding-inline: var(--s4);
		}
	}
</style>
