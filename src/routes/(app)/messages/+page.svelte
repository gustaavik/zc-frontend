<script lang="ts">
	import { MessagesSquare } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { EmptyState } from '#lib/ui/index.ts';
</script>

<div class="none">
	<EmptyState icon={MessagesSquare} text={m.pick_conversation()} />
</div>

<style>
	.none {
		display: grid;
		flex: 1;
		place-items: center;
		background:
			radial-gradient(circle at 50% 40%, var(--brand-soft), transparent 60%),
			var(--surface);
	}
</style>
