<script lang="ts">
	import AppError from './(app)/+error.svelte';
</script>

<!-- For when the app's own layout can't load, such as while the API is down. -->
<main><AppError /></main>

<style>
	main {
		max-width: 36rem;
		margin: 0 auto;
		padding: var(--s6) var(--s4);
	}
</style>
