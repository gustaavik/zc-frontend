# Zencial web

SvelteKit 3 (Svelte 5, adapter-node) with bun. Danish and English via Paraglide (`messages/da.json`, `messages/en.json`; Danish is the default).

```sh
bun install
bun run dev      # http://localhost:5173, proxies /api (and the WebSocket) to the Go API on :8080
bun run check    # types
bun run format   # Biome: tabs, single quotes, 120 columns (biome.json); `format:check` for CI
bun run build    # production build in build/, run with `bun build/index.js`
```

Server-side loads call the API directly at `API_URL` (default `http://localhost:8080`, `http://api:8080` in Docker), forwarding the session cookie.
Language follows the `zc_locale` cookie and the account setting.
