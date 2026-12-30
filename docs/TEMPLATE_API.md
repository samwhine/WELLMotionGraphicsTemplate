# Template API (internal)

Every template lives in its own folder: `src/templates/<category>/<template-id>/index.ts` and exports one `TemplateDef` built with `defineTemplate`. A category `index.ts` imports those and exports `<category>Templates: TemplateDef[]`. The single registry is `src/templates/registry.ts` (coordinator edits it).

## Imports from `src/templates/<category>/<id>/index.ts`

```ts
import { defineTemplate, num, str, bool, strList, recordList, photosOf, fontScale, simpleDuration, textColorFromParams } from "../../../engine/schema";
// textColorFromParams does NOT exist; use textColor from theme:
import { textColor } from "../../../engine/theme";
import type { RenderContext, TemplateDef, Params, PhotoRef, Theme } from "../../../engine/types";
import { ... } from "../../../engine/draw";
import { ease, clamp01, segment, lerp, cubicBezier } from "../../../engine/easing";
import { springProgress, springValue, springConfig } from "../../../engine/spring";
import { hash01, seeded, makeRng } from "../../../engine/random";
import { contentTiming } from "../../../engine/timing";
import { drawPlatformIcon, PLATFORM_OPTIONS, type PlatformId } from "../../../engine/icons";
// shared helpers, if any, live in src/templates/_shared/<your-prefix>-<name>.ts:
import { ... } from "../../_shared/your-helper";
```

`defineTemplate({...})` adds the common parameters automatically to `schema` and `defaults`: style (light/dark/glass), accent, color (custom text color, empty = theme), fontSize (percent), bg/bg1/bg2, enter/exit/enterDur/exitDur/delay/duration/spring/easing/effects, posX/posY/scale/safeArea, ratio, fps. Do not redefine these keys. Your `schema` only lists template-specific fields; `defaults` must include a value for each of them plus any overrides (e.g. `duration`, `enter`, `spring`).

`getDuration: simpleDuration` is the standard implementation (reads `duration`).

## RenderContext

```ts
c.ctx            // CanvasRenderingContext2D at W×H (already cleared, transparent)
c.t              // seconds since clip start
c.duration       // clip duration in seconds
c.width, c.height
c.params         // Params (Record<string, unknown>)
c.theme          // { mode, surface, surface2, surfaceSolid, text, muted, accent, border, isGlass, dark, bgPreset }
c.assets         // c.assets.getImage(id) -> CanvasImageSource | null  (sample photos: "sample:1".."sample:20")
c.u              // min(W,H)/1080 (scale unit)
c.safe           // { x, y, w, h } content rect (respects safeArea)
```

The engine already draws the background and applies enter/exit, position/scale/safe-area, and global `effects` (typewriter, stagger, glitch, gradient-sweep, glass, glow, shadow, grain, vignette, motion-blur, confetti, light-sweep, sparkle, crossfade, zoom, push, page-curl). **Do not draw the background** and do not apply enter/exit yourself.

`contentTiming(c)` returns `{ local, avail, exitStart, progress }`: `local = t - delay`, `avail = time from delay until the exit starts`. Use `local` to start internal animations and finish/loop them within `avail` so nothing is still moving when the exit starts.

## Required look & feel

- Clean, spacious, Apple-ish: one focus per frame, spacing multiples of 8, large consistent radii, soft layered shadows.
- Font: Inter (automatic via helpers). Two weights max per template. Emoji via system + Noto Color Emoji (`font` handles it).
- Neutral colors + one accent (`c.theme.accent`). Must read well in **Light, Dark and Glass** presets (`c.theme.mode === "light" | "dark" | "glass"`). Use `drawPanel` / `c.theme.surface` / `c.theme.text` / `c.theme.muted` / `textColor(c.params, c.theme)` and check contrast. Glass panels are dark translucent with white text.
- Must look good at 16:9 (1920×1080), 9:16 (1080×1920), 1:1 (1080×1080), 4:5 (1080×1350). Base layout on `c.safe` / `c.width` / `c.height`; keep all text inside bounds with `maxWidth` so nothing is clipped or overlapping.
- Motion: deterministic only — never `Math.random`, `Date.now`, CSS animations. Use `springProgress(local, delay, c.params.spring as string)` or `ease(name, p)`; stagger 40–80 ms (`0.04–0.08` s) × speed. Default `local` may be negative (during delay) — clamp or guard so nothing is drawn before its start.
- Font size param: multiply your base sizes by `num(c.params, "fontSize", 100) / 100`.
- Fill text with `drawText` / `drawParagraph` helpers; they scale to `maxWidth`.

## Drawing helpers (`src/engine/draw.ts`)

```ts
roundRectPath(ctx,x,y,w,h,r); fillRR(ctx,x,y,w,h,r,fill); strokeRR(ctx,x,y,w,h,r,stroke,lw);
fillCircle(ctx,cx,cy,r,fill); circle(ctx,cx,cy,r);
drawText(ctx,text,x,y,{size,color,weight?,align?,baseline?,maxWidth?,alpha?,tracking?,shadow?}): number
drawParagraph(ctx,text,x,y,{size,color,weight?,maxWidth,lineHeight?,align?,maxLines?,alpha?,shadow?}): number
wrapLines(ctx,text,maxWidth,size,weight?): string[]
measureWidth(ctx,text,size,weight?): number
drawPanel(ctx,x,y,w,h,theme,{radius?,shadow?,border?,tone?:"surface"|"surface2"|"accent"|"glass",alpha?})
drawGlyph(ctx,name,cx,cy,size,color,lineWidth?)   // names: upload,bell,play,pause,next,prev,phone,phone-down,heart,comment,share,send,bookmark,more,check,search,mic,camera,lock,eye,star,arrow-right,arrow-left,plus,chevron-down,volume,bell-off,user,image,smile,video,grid,home,cursor
drawAvatar(ctx,cx,cy,r,{asset?,initials?,accent?,ring?,ringWidth?})
drawPhotoCover(ctx,img,x,y,w,h,{zoom?,panX?,panY?,radius?})   // cover-fit; img may be null (gradient placeholder)
drawPhotoInSlot(ctx,assets,photo,x,y,w,h,progress,"crossfade"|"zoom"|"push"|"page-curl",radius) // from engine/transitions
drawPlatformIcon(ctx,platformId,cx,cy,size,color?)             // official simple-icons paths
withAlpha(color,a); hexToRgba(hex,a); withShadow(ctx,color,blur,offsetY,fn)
drawCheck(ctx,x,y,size,color,lw); drawDoubleCheck(ctx,x,y,size,color,lw)
```

`drawPlatformIcon` uses `Path2D` internally (fine in browser; unit tests polyfill Path2D).

## Field helpers

```ts
num(p,key,fallback); str(p,key,fallback); bool(p,key,fallback); strList(p,key); recordList(p,key); photosOf(p,key="photos"); fontScale(p)
```

List params (e.g. `items`) are an array of records; schema field: `{ key, label, type: "list", group, itemFields: ParamField[], defaultItem, minItems?, maxItems?, itemLabelKey? }`. Photo list params: `{ key: "photos", label, type: "photos", group, maxPhotos, minPhotos }` with default built from `defaultPhotos(n)` (from schema.ts) and read with `photosOf(p)`.

## Do / Don't

- Do not edit `src/engine/**`, `src/templates/registry.ts`, or other categories. Only your own template folders plus `_shared/<your-prefix>-*.ts` if needed.
- No React, no DOM APIs other than canvas 2D, no network, no external images.
- Every template must have a complete, good-looking default without touching any setting.
- Run `npx tsc --noEmit` and fix all errors in your files before finishing. Do not run git commands.
