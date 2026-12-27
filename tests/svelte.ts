// Lets bun test import Svelte rune modules (*.svelte.ts) by compiling them the way Vite would.
import { compile } from '@inlang/paraglide-js';
import { plugin } from 'bun';
import { compileModule } from 'svelte/compiler';

// The dev server leaves translations here that only Vite can load.
await compile({ project: './project.inlang', outdir: './src/lib/paraglide', emitTsDeclarations: true });

const ts = new Bun.Transpiler({ loader: 'ts' });

plugin({
	name: 'svelte-modules',
	setup(build) {
		build.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => ({
			contents: compileModule(ts.transformSync(await Bun.file(path).text()), { filename: path, generate: 'client' }).js
				.code,
			loader: 'js'
		}));
	}
});
