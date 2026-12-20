import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const api = process.env.API_URL ?? 'http://localhost:8080';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter()
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			// Language lives in a cookie (and the user's profile), not the URL.
			strategy: ['cookie', 'preferredLanguage', 'baseLocale'],
			cookieName: 'zc_locale',
			emitTsDeclarations: true
		})
	],
	// In production Traefik sends /api to the Go service; in dev Vite does.
	server: { proxy: { '/api': { target: api, ws: true } } }
});
