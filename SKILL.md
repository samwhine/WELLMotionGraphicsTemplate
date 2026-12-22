# WELLMotionGraphicsTemplate — Local Project Skills

> Installed locally for this project only (not global). Sources: anti-slop, impeccable, emilkowalski/skills, plus OpenCode skills (animate, antislop-code, antislop-ui, apple-design, apple-design-hig, design-system, glisse, gestures, fix-layout-shift, hallmark, ponytail, ui-ux-pro-max, impeccable). Applied per INSTALL_SKILLS.md Section A, project scope.

## Design & Anti-Slop Rules (merged)

**UI / Layout**
- No generic sparkle logos, fake terminal stats, "NEXT-GEN AI 2.0" pills, or invented numbers. Direction comes from real content only.
- No cards nested in cards, gray text on colored backgrounds, rounded-square icon tiles above every heading, or Inter-for-everything default.
- No blue-purple gradients, no glass everywhere, no pill-everything, no emoji decoration, no eyebrow badges duplicating headlines, no fake terminal windows.
- Every spacing value intentional; no cramped padding, no skipped heading levels.
- Mobile is not a squeezed desktop. Reflow per breakpoint, tap targets >= 44x44px, no overflow.
- Background & glow fill screen; animated content scales from center (transform/scale like After Effects).
- Container capped & centered; gutters grow, measure does not (F14).
- overflow-x: clip on html & body (F4).
- :focus-visible on all interactive (F6).

**Motion / Animation (animate skill)**
- Enter/exit = ease-out; on-screen movement = ease-in-out; hover = ease; constant = linear. Never ease-in on UI.
- Duration: button 100–160ms, tooltips 125–200ms, dropdowns 150–250ms, modals/drawers 200–500ms. UI under 300ms.
- Springs for drag/gesture/momentum: damping 1.0 (critically damped) default, damping ~0.8 only for flick/momentum. bounce 0.1–0.3.
- Interruptible: animate from presentation (live) value, not target. Springs over keyframes for gesture-driven.
- Reduced motion: cross-fade, drop transform motion, never zero.
- Canvas 2D render loop is deterministic and frame-based (compositor-friendly transform/opacity only).

**Apple Design (apple-design / apple-design-hig)**
- Translucent materials (backdrop-filter) as floating functional layer; content scrolls under.
- Glass dosed: max 1–2 elements, never page-wide.
- Typography: system font, optical sizing, size-specific tracking (tighten large text -0.02em, body near 0), leading inversely proportional to size.
- Spatial consistency: enter/exit same path, anchored to trigger.
- Response on pointer-down, not release. Continuous feedback during interaction.
- Rubber-banding at edges, progressive resistance.

**Copy / Content**
- Plain sentences, no hype words, no ALL CAPS headlines, no emoji bullets. Every line must say something real.
- Labels and hints descriptive, not decorative.
- No invented metrics, testimonials, or logo walls.

**Accessibility (antislop-human / impeccable audit)**
- Contrast sufficient on labels, buttons, canvas watermark.
- Focus states visible (outline-2 on focus-visible).
- Buttons and inputs inherit font; cursor pointer on interactive; disabled state clear.
- prefers-reduced-motion, prefers-reduced-transparency, prefers-contrast respected.
- Keyboard-only navigation works.

**Code Quality (antislop-code)**
- No AI-slop comments that restate every constant. Keep comments only where they say something meaningful.
- No box-drawing section banners, no emoji in code, no changelog narration (`// Added...`), no excuse comments.
- TypeScript strict: every `ProjectState` field initialized (`scale`, `positionX`, `positionY`, `rotation`, `opacity`, `seed`, `imageUrl?` optional). Imported old project JSON must backfill missing fields.
- No `any` where a type exists. `MediaRecorder`/`captureStream` guarded with feature detection.

**Security**
- No `sudo`, no install scripts run blindly, no secrets committed.
- No data sent to unknown servers. Forge/OAuth proxy code kept only if explicitly configured; otherwise stripped for self-hosted Vercel.
- `.env` values never hardcoded. Vercel deploys static SPA only; Express server is local-dev only.

**Layout Shift (fix-layout-shift)**
- Every media element has intrinsic dimensions / aspect-ratio.
- Fallback font matched with size-adjust to prevent layout jump on font swap.
- No render-blocking third-party scripts in `<head>`.
- Reserved space for late-loading content; no hide/fade/delay to mask shifts.

**Delivery Gate (before claiming done)**
- Type-check clean (`tsc --noEmit`, ignoring pre-existing tsconfig type-install errors).
- Canvas renders at all aspect ratios (9:16, 1:1, 4:5, 16:9, 4:3) without breaking.
- Export Video (WebM) produces a playable file at project duration + fps.
- Export PNG produces a single frame.
- Import/Export `.wellmotion.json` round-trips including scale, position, rotation, opacity.
- Preset save/load/delete persists to localStorage and round-trips.
- No ports opened on the server PC; build only, no `vite --host` or `node dist/index.js` run here.

## Topics per source

| Source | Topics extracted |
|--------|-----------------|
| animate | Build sequence, easing/duration tables, springs, interruption, reduced motion, never scale(0) |
| antislop-code | Comment hygiene: no decorative separators, no restating obvious, no workflow narration, no vague TODOs |
| antislop-ui | No generic gradients, no glass everywhere, accent at key moment, no emoji, no eyebrow badges, real navigation |
| apple-design | Fluid interfaces, springs, interruptibility, velocity handoff, momentum projection, translucent materials, typography |
| apple-design-hig | HIG review lenses, platform conventions, Liquid Glass, accessibility floor |
| design-system | Three-layer tokens (primitive→semantic→component), CSS variables, slide/system export |
| glisse | Liquid Glass components, `data-glisse-backdrop`, `onValueChange`, controlled/uncontrolled |
| gestures | Track/release phases, 1:1 tracking, interruptibility, hold gestures asymmetric, touch checklist |
| fix-layout-shift | Slow/cold/two-width workflow, fix cause not symptom, catalog of causes, before/after video proof |
| hallmark | Floor rules (tokens, focus-visible, reduced motion, no emoji, no invented metrics), Picks block |
| ponytail | Smallest complete change, no over-engineer, deletion beats addition |
| ui-ux-pro-max | 141 UX guidelines, design dials, accessibility/touch/performance/style/layout/typography/color/animation |
| impeccable | Design excellence, craft floor, PRODUCT.md/DESIGN.md, critique/audit/polish commands |
