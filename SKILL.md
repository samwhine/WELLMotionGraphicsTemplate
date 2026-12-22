# WELLMotionGraphicsTemplate — Local Project Skills

> Installed locally for this project only (not global). Sources: miqdadbadjuber/anti-slop, pbakaus/impeccable, emilkowalski/skills, plus available OpenCode skills (animate, apple-design, choreograph, emil-design-eng, mobile-native, modern-web-guidance, ui-styling, ui-ux-pro-max, etc.). Applied per INSTALL_SKILLS.md Section A, project scope.

## Design & Anti-Slop Rules (merged)

**UI / Layout**
- No generic sparkle logos, fake terminal stats, "NEXT-GEN AI 2.0" pills, or invented numbers. Direction comes from real content only.
- No cards nested in cards, gray text on colored backgrounds, rounded-square icon tiles above every heading, or Inter-for-everything default.
- Every spacing value must be intentional; no cramped padding, no skipped heading levels.
- Mobile is not a squeezed desktop. Reflow per breakpoint, tap targets adequate, no overflow.
- Background & glow must fill the screen; animated content scales from center (transform/scale like After Effects).

**Motion / Animation**
- Use correct easing: enter = ease-out, not ease-in. Duration and curve must feel physical (spring for bouncy, ease-out for smooth).
- Coordinate multiple animating elements: what leads, what follows, what runs in parallel, what stays still.
- No animation just because. Remove motion that doesn't serve the clip (no fade-in on every section, no delay on every tooltip).
- Keep motion off the main thread where possible; Canvas 2D render loop is deterministic and frame-based.

**Copy / Content**
- Plain sentences, no hype words, no ALL CAPS headlines, no emoji bullets. Every line must say something real.
- Labels and hints are descriptive, not decorative.

**Accessibility**
- Contrast sufficient on labels, buttons, and canvas watermark.
- Focus states visible (outline-2 on focus-visible).
- Buttons and inputs inherit font; cursor pointer on interactive; disabled state clear.
- `prefers-reduced-motion` respected (transitions near-zero).

**Code Quality**
- No AI-slop comments that restate every constant. Keep comments only where they say something meaningful.
- No box-drawing section banners, no emoji in code.
- TypeScript strict: every `ProjectState` field initialized (`scale`, `seed`, `imageUrl?` optional). Imported old project JSON must backfill missing fields.
- No `any` where a type exists. `MediaRecorder`/`captureStream` guarded with feature detection.

**Security**
- No `sudo`, no install scripts run blindly, no secrets committed.
- No data sent to unknown servers. Forge/OAuth proxy code kept only if explicitly configured; otherwise stripped for self-hosted Vercel.
- `.env` values never hardcoded. Vercel deploys static SPA only; Express server is local-dev only.

**Delivery Gate (before claiming done)**
- Type-check clean (`tsc --noEmit`, ignoring pre-existing tsconfig type-install errors).
- Canvas renders at all aspect ratios (9:16, 1:1, 4:5, 16:9, 4:3) without breaking.
- Export Video (WebM) produces a playable file at project duration + fps.
- Export PNG produces a single frame.
- Import/Export `.wellmotion.json` round-trips including `scale`.
- No ports opened on the server PC; build only, no `vite --host` or `node dist/index.js` run here.

## Topics per source

| Source | Topics extracted |
|--------|-----------------|
| anti-slop | 40 rules in 3 tiers, UI/copy/human/layoutmobile/code filters, Delivery Gate, no invented direction |
| impeccable | 24 commands (bolder/quieter/distill/animate/polish/harden), 63 deterministic slop rules, PRODUCT.md/DESIGN.md context, audit P0-P3, `.impeccable/` gitignore |
| emilkowalski/skills | Animation vocabulary (ease-in/out, curve, duration), choreography, animation performance, find/remove/improve animation opportunities, break-ui, fix-layout-shift |
