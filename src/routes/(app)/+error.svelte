<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
</script>

<div class="card pad stack err">
	<h1>{page.status}</h1>
	<p>{page.status === 404 || page.status === 403 ? m.err_not_found() : m.err_server_error()}</p>
	<a class="btn" href="/">{m.nav_feed()}</a>
</div>

<style>
	.err {
		align-items: start;
		padding: var(--s6);
	}
</style>
