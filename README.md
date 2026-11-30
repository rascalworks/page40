# PAGE40

A 40-column UK teletext service for the web: React 19 + TypeScript + Vite in front, a Hono
Worker on Cloudflare behind, with Workers Static Assets, one Workers KV key and a 30-minute
Cron Trigger.

PAGE40 is an original service in the Level 1 teletext style (40x24 grid, eight colours,
double height, sextant mosaics, fastext). It does not copy any broadcaster's pages, name or
logo, and is not affiliated with the BBC. News pages show RSS headlines and summaries with a
source credit.

## Quick start (local, no Cloudflare account needed)

```bash
npm install
npm run setup -- --fill   # creates the gitignored .dev.vars and wrangler.jsonc from the .example files
npm run dev               # Vite on :5173, wrangler dev on :8787 (proxied at /api)
```

Open the Vite URL. With local KV empty, the Worker serves the built-in seed catalogue
(clearly marked DEMO DATA on P100 and P888). To pull real feeds into local KV:

```bash
curl -X POST localhost:8787/api/refresh      # allowed without a token because PAGE40_ENV=local
```

`npm run seed` writes the seed bundle to `seed/bundle.json`; `npm run seed:kv` also loads it
into the local KV under `page40:bundle`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite + `wrangler dev` together |
| `npm run build` | Type-checks client and Worker (`tsc`), then `vite build` to `./dist` |
| `npm run deploy:dry` | Build, then `wrangler deploy --dry-run` (bundles, uploads nothing) |
| `npm test` | Vitest: formatter, canvas, parsers, fallbacks, Worker routes |
| `npm run check:lines` | Validates every row of every page and subpage is at most 40 cells (seed) |
| `npm run check:lines -- --live` | Same against a fresh build from the real feeds in `.dev.vars` |
| `npm run check:lines -- --print` | Also dumps every page as plain text |

## Keys

Digits type a page (100-899). `R` `G` `Y` `C` follow the fastext links. Left/Right step
subpages. `P` or Space pauses rotation. `I` index, `K` remote keypad, `S` settings,
Backspace clears the number being typed. Click any page number on screen to jump there.
Settings (saved in `localStorage`): page hunt delay vs instant, CRT effect vs flat pixels,
auto-rotate subpages every 12 s.

## Magazine

| Pages | Content | Source |
|---|---|---|
| 100 | Index: PAGE40 mosaic masthead, top headlines, directory | built |
| 101, 102 | UK and World headline indexes | BBC News RSS |
| 103-111, 112-120 | UK and World stories | BBC News RSS |
| 150 / 151-155 | Technology index / stories | BBC News RSS |
| 156 / 157-160 | Science index / stories | BBC News RSS |
| 200 / 202-220 | Business index / stories | BBC News RSS |
| 201 | Currency and crypto snapshot | Frankfurter, CoinGecko |
| 300 / 303-312 | Sport index / stories | BBC Sport RSS |
| 301 / 313-322 | Football index / stories | BBC Sport RSS |
| 302 / 323-330 | Formula 1 index / stories | BBC Sport RSS |
| 400 | Six-city overview | Open-Meteo |
| 401 | Mosaic UK map with temperatures | Open-Meteo |
| 402-407 | London, Manchester, Cardiff, Edinburgh, Belfast, Birmingham | Open-Meteo |
| 408 | Three-day outlook table | Open-Meteo |
| 500 / 501-512 | Entertainment index / stories | BBC News RSS |
| 519, 520 | Highlights and "On the box" (curated copy in `src/worker/content/curated.ts`) | built |
| 888 | Engine room: last build, feed health, keys | built |

If a feed fails, its section reuses the pages from the last good bundle (flagged `stale`), or
shows a "temporarily unavailable" page. Other sections are unaffected.

## How it works

- **Single bundle.** The cron job fetches every source in parallel, builds the whole catalogue,
  validates it (no row over 40 cells, no broken fastext links) and writes **one** JSON value to
  KV key `page40:bundle` (about 115-130 KB today). An invalid build is not written.
- **`GET /api/bundle`** returns that value with `Cache-Control: public, max-age=1800, s-maxage=1800`
  and stores it in the edge cache via the Cache API. The browser loads it once and re-checks every
  30 minutes; page flips never touch the network.
- **`POST /api/refresh`** rebuilds on demand. If the `ADMIN_TOKEN` secret is set it requires
  `Authorization: Bearer <token>`. If it is not set, refresh is allowed only when
  `PAGE40_ENV=local` (as in `.dev.vars.example`) and returns 403 everywhere else.
- **Static assets.** `assets.run_worker_first` is `["/api/*"]`, so the UI and SPA routes are
  served by the asset layer without a Worker invocation.
- **Grid.** The client renders exactly 40x24 cells of whole-pixel size (cell 4:5, screen 4:3),
  scaled to the window. Text never reflows.
- **Font.** Bedstead 3.261 (CC0), bundled as `public/fonts/bedstead.woff2`; see
  `public/fonts/README.md`.

## Layout

```
src/client/    React grid engine (components/Screen.tsx), keyboard + remote (App.tsx, components/Remote.tsx),
               settings, CRT styles (styles/crt.css)
src/worker/    Hono router (index.ts), KV store, refresh/cron, config loader
  feeds/       fast-xml-parser RSS, Open-Meteo, FX/crypto parsers, parallel collector with per-feed health
  pages/       40x22 canvas, layouts, catalogue builder, weather map, masthead
  text/        sanitiser and 40-column word-wrap
src/shared/    bundle types and the magazine map
scripts/       setup, seed generator, 40-column checker
```

## Configuration (ADR-0001)

No URLs, ids or secrets in code. Everything lives in gitignored files:

- `.dev.vars` (local) from `.dev.vars.example`
- `wrangler.jsonc` (deploy config, KV id, production vars) from `wrangler.jsonc.example`
- feed endpoint values: `docs/FEEDS.md`
- `ADMIN_TOKEN`: `npx wrangler secret put ADMIN_TOKEN`

### Deploying (not done for you)

1. `npx wrangler kv namespace create PAGE40_KV` and put the id in `wrangler.jsonc`.
2. `npx wrangler secret put ADMIN_TOKEN` (optional but recommended).
3. `npm run build && npx wrangler deploy`.
4. Hit `POST /api/refresh` once, or wait for the next quarter-hour cron.

## License

Copyright 2026 RascalWorks. Licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE)
(noncommercial use only). The bundled Bedstead font in `public/fonts/bedstead.woff2` is CC0;
see `public/fonts/README.md`.
