# WELL Motion - Motion Graphics Template

<p>
  <img src="public/well-logo.png" alt="WELL Motion" height="44" />
</p>

A motion graphics maker that runs entirely in the browser: **117 ready-to-use templates** with a parameter editor, a Studio timeline, and video/image export. All rendering, presets, and exports run locally with Canvas 2D + WebCodecs. No backend, no account, no analytics, no permanent storage.

## Features

- **117 templates in 10 categories** (background, chart, chat, photo collage, mockup, notification, social, text & social, title, tutorial).
- **Static URL per template**: every template has its own `/template/<id>/` page; browser Back returns to the previous template, then the gallery.
- **Gallery** with search, category filters, and a JSON preset panel (save / load / download `.wellpreset.json`).
- **Parameter editor** with context-aware fields, undo/redo, reset, and a global font picker (19 local `@fontsource` fonts, default "Follow the template").
- **Export**: PNG frame, PNG sequence (ZIP), JPG, MP4 (H.264), WebM (VP9 alpha), feed carousel (PNG/JPG ZIP), plus result verification with Mediabunny.
- **Studio**: multi-track timeline, video/audio/image import, text, transform + keyframes, export.
- **`/check` page**: WebCodecs encoder, font, icon, Glisse, Motion, and registry diagnostics.
- **iOS/HIG look**: light theme by default, automatic dark mode via `prefers-color-scheme`.
- **No uploads**: loaded photos/videos/audio stay in browser memory.
- **Green screen or transparent backgrounds**: every template can export on a green screen (`bg: green screen`, #00B140) or transparent alpha; iOS templates can also drop the phone screen and show only the banner / alert / control center.

## Run locally

Requires Node.js 20+ and npm (tested with Node 24).

```bash
npm install
npm run dev
```

Open http://localhost:4870.

Static build (output goes to `out/`):

```bash
npm run build
npm run start        # static server for out/ -> http://127.0.0.1:4871
```

## Scripts

| Script | Command | Description |
| --- | --- | --- |
| `dev` | `next dev -p 4870` | Dev server on port 4870 |
| `build` | `next build` | Static export to `out/` (117 template pages) |
| `start` | `node scripts/serve-out.mjs` | Static server for `out/` (default 4871) |
| `lint` | `eslint .` | Lint |
| `typecheck` | `tsc --noEmit` | Strict type check |
| `test` | `vitest run` | Unit tests |
| `test:e2e` | `playwright test` | Playwright E2E (Chromium) |

E2E needs the Playwright browser: `npx playwright install chromium`. The E2E server runs at `127.0.0.1:4871` (`reuseExistingServer: false`).

## Routes

| Path | Contents |
| --- | --- |
| `/` | Landing page |
| `/templates/` | Gallery of 117 templates |
| `/template/<id>/` | Template editor (static page, 117 pages) |
| `/studio` | Studio timeline |
| `/check` | Browser diagnostics |

## Template categories

| Category | Count | Label |
| --- | ---: | --- |
| `background` | 5 | Background |
| `chart` | 6 | Chart |
| `chat` | 3 | Chat |
| `collage` | 25 | Photo collage |
| `mockup` | 4 | Mockup |
| `notification` | 15 | Notification |
| `social` | 36 | Social |
| `text-social` | 9 | Text & social |
| `title` | 10 | Title |
| `tutorial` | 4 | Tutorial |
| **Total** | **117** | |

## Project structure

```text
src/
├─ app/            Next.js App Router (pages, layout, globals.css)
├─ components/     UI: gallery, editor, control panel, stage, Studio, export dialog
├─ engine/         Render & export engine (no React dependency)
│                  draw, theme, easing, spring, random, schema, preset,
│                  export (Mediabunny), assets, inspect, timeline, fonts, icons
├─ lib/            Utilities, hooks, navigation (History API)
├─ state/          Editor & UI stores (zustand)
└─ templates/
   ├─ registry.ts  Single registry of 117 templates
   ├─ <category>/<id>/index.ts   One template, one folder
   └─ _shared/     Shared helpers (ios-kit, chat, design-kit, social-kit,
                   match-cut, collage-*, counter-*, chart-utils, ...)
tests/
├─ unit/           Vitest: easing, spring, collage, photo limits, determinism,
│                  schema/option audit for 117 templates, fonts, match-cut, ...
└─ e2e/            Playwright: 117 templates, gallery/editor, routes, fonts, export,
                   Studio, collage upload, /check
docs/              TEMPLATE_API.md, COLLAGE_TEMPLATES.md, NEW_TEMPLATES_92.md, PREMIUM_CHECKLIST.md
scripts/           serve-out.mjs (static server for out/)
public/            Logo & favicon
```

A new template is a folder at `src/templates/<category>/<id>/index.ts` registered through the registry. The render API is documented in [`docs/TEMPLATE_API.md`](docs/TEMPLATE_API.md).

## Browser limits & notes

- Chromium/Chrome desktop is recommended. Video export requires WebCodecs; unsupported options are disabled with a reason in the export dialog.
- H.264 (MP4) depends on the encoder available in the browser; WebM VP9 alpha is available in Chromium.
- Duration limits: templates up to 60 seconds, Studio up to 3 minutes.
- All data (photos/videos/audio/presets) stays in browser memory; reloading the page starts over. No localStorage, backend, or analytics.
- Green screen templates (`green-counter`, `green-counter-pop`, `green-counter-digits`) can be keyed; pick `bg: transparent` for alpha export.

## Other documents

- [`PROGRESS.md`](PROGRESS.md) - status notes, decisions, and what is still unverified.
- [`docs/TEMPLATE_API.md`](docs/TEMPLATE_API.md) - how to build a new template (RenderContext, `defineTemplate`).
- [`docs/COLLAGE_TEMPLATES.md`](docs/COLLAGE_TEMPLATES.md) - collage template details.
- [`docs/NEW_TEMPLATES_92.md`](docs/NEW_TEMPLATES_92.md) - extra template batch details.
- [`docs/PREMIUM_CHECKLIST.md`](docs/PREMIUM_CHECKLIST.md) - premium quality checklist.
- [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) - third-party licenses.
