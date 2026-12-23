# Zencial web

[Zencial](https://zencial.net) is an open-source social network built and hosted in the EU: posts, friends, communities,
events, a marketplace and end-to-end encrypted messages, with no ad tracking and no algorithm you can't switch off.
This repo is the web app; the API is [zc-backend](https://github.com/gustaavik/zc-backend).

SvelteKit 3 (Svelte 5, adapter-node) with bun. Danish and English via Paraglide (`messages/da.json`, `messages/en.json`; Danish is the default).

```sh
bun install
bun run dev      # http://localhost:5173, proxies /api (and the WebSocket) to the Go API on :8080
bun run check    # types (after editing messages/*.json, compile them first, see below)
bun test         # unit tests in tests/ (bun:test); tests/svelte.ts lets them import *.svelte.ts modules
bun run format   # Biome: tabs, single quotes, 120 columns (biome.json); `format:check` for CI
bun run build    # production build in build/, run with `bun build/index.js`
```

Server-side loads call the API directly at `API_URL` (default `http://localhost:8080`, `http://api:8080` in the cluster), forwarding the session cookie.
Language follows the `zc_locale` cookie and the account setting.

Translations: add every string to both `messages/da.json` and `messages/en.json`. `bun run dev` and `build` compile
them; for `bun run check` on its own, run `bunx paraglide-js compile --project ./project.inlang --outdir ./src/lib/paraglide`.
API error codes are message keys too: the API's `core.Invalid("x")` is shown as `m.err_x()`.

Private messages are end-to-end encrypted in the browser (`src/lib/e2e.svelte.ts`: X-Wing post-quantum keys, AES-GCM,
private key sealed with an Argon2id passphrase). The server never sees plaintext, so anything that reads message
bodies (previews, search, attachments) has to happen here. `tests/e2e.test.ts` covers it.

The public homepage is `src/routes/home`: `http://localhost:5173/home` in dev, `zencial.net/` in production, where the app
is on `app.zencial.net` (`src/lib/site.ts`). Its screenshots are in `static/home`, one per language, with demo data.

The zencial.net server runs without `ORIGIN`, because it tells the two apart by the Host header. If you host the app
yourself on one domain, set `ORIGIN` to its public URL.

## Open source

Zencial is open source: web app at [gustaavik/zc-frontend](https://github.com/gustaavik/zc-frontend),
API at [gustaavik/zc-backend](https://github.com/gustaavik/zc-backend).
Licensed under the AGPL-3.0 with attribution terms (see [LICENSE](LICENSE)): you may use, change and host it,
but keep the copyright and "based on Zencial" notice, publish your changes, and don't present it as your own work.

Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).
