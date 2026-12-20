<script lang="ts">
	import { dateTime, relTime } from '#lib/format.ts';
	let { iso }: { iso: string } = $props();
</script>

<time datetime={iso} title={dateTime(iso)}>{relTime(iso)}</time>
