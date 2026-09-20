# WELL Motion Graphics Template

A client-only, open-source motion graphics template library by **Samuel Extehines Heydemans** ([github.com/samwhine](https://github.com/samwhine)). WELL is focused entirely on reusable motion compositions: Liquid Glass UI, iOS notifications, kinetic type, social overlays, editorial systems, shapes, effects, backgrounds, data cards, and logo animation.

The visual direction is a cinematic motion lab: dark canvas, frosted materials, soft bloom, rounded Apple-style surfaces, confident typography, and smooth cubic/spring timing inspired by modern motion template libraries.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deploy to Vercel

Import this repository into Vercel as a Next.js project. Use the defaults:

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: default
- Environment variables: none required

The app is client-only. It does not require a database, account system, API key, server storage, or external asset upload. Local project drafts use browser storage, and local assets use browser object URLs.

## Motion experience

The `/motion` page is the curated template library with featured collections, search, category filters, style filters, motion metadata, and premium preview cards. `/motion/[template]` is the editable template preview with canvas formats, playback, scrubber, local project saving, and browser export controls.

Every template preview is normalized to a **minimum duration of 5 seconds**. Editors can extend or shorten the timeline from there, with smooth easing and motion-blur-ready rendering. Supported canvas formats include 9:16, 16:9, 1:1, and 4:5; export controls include 24, 30, and 60 FPS where supported.

The `/studio` route is the newer composition workspace for Liquid Glass, iOS notification, iMessage, social profile, frosted counter, browser search, and location-pill presets. It is also client-only and exports a local JSON composition draft.

## Routes

- `/` — editorial motion-library landing page
- `/motion` — template browser and collections
- `/motion/[template]` — template preview and editor controls
- `/studio` — client-only composition workspace
- `/projects` — projects saved on the current device
- `/sitemap.xml` — search-engine sitemap
- `/robots.txt` — crawler rules
- `/opengraph-image` — generated social preview image

## Adding a template

Create a `MotionTemplate` under `templates/`, add it to `templates/index.ts`, and provide its component, controls, and renderer. The registry handles search, categories, filters, preview routing, and the editor shell. Keep the renderer's natural duration at five seconds or longer; the detail editor also clamps shorter legacy templates to five seconds for consistency.

## SEO

Metadata, canonical URLs, JSON-LD, Open Graph, Twitter cards, sitemap, and robots are already configured for `https://wellmotiongraphicstemplate.vercel.app`. If a custom domain is added later, update `SITE_URL` in `app/layout.tsx`, `app/sitemap.ts`, and `app/robots.ts`. The author identity is Samuel Extehines Heydemans and the canonical creator profile is `https://github.com/samwhine`.

## Scope

This repository is intentionally a motion graphics template product, not a general video/audio/toolbox product. A future milestone can add a visual keyframe graph editor, nested compositions, masks, parenting, transform handles, transparent video/PNG-sequence export, audio sync, and more dedicated UI generators without introducing a backend.
