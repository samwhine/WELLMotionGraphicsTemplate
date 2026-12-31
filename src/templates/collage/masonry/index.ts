import { clamp01 } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot, type PhotoTransition } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageMasonry: TemplateDef = defineTemplate({
  id: "masonry",
  omitFields: ["color", "fontSize"],
  name: "Masonry",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Three-column masonry collage with cell height following number of photos, distance, radius, crop per photo, and sequential entry animation.",
  minPhotos: 2,
  maxPhotos: 9,
  schema: [
    ...photoFields(9, 2),
    { key: "caption", label: "Caption", type: "text", group: "Content" },
    { key: "border", label: "Thin white border", type: "boolean", group: "Style" },
  ],
  defaults: { ...photoBaseDefaults(5, { duration: 4.5, enter: "fade", exit: "fade", photoTransition: "zoom", radius: 24, gap: 16 }), caption: "", border: false },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u } = c;
    const photos = photosOf(params).slice(0, 9);
    const n = photos.length;
    if (n === 0) return;
    const gap = Math.max(0, num(params, "gap", 16)) * u;
    const radius = Math.max(0, num(params, "radius", 24)) * u;
    const stagger = Math.max(0.01, num(params, "photoStagger", 0.1));
    const spring = str(params, "spring", "lembut");
    const transition = str(params, "photoTransition", "zoom") as PhotoTransition;
    const timing = contentTiming(c);
    const kb = bool(params, "kenBurns", false) ? clamp01(timing.local / Math.max(0.2, timing.avail)) : 0;
    const margin = Math.min(safe.w, safe.h) * 0.045;
    const areaX = safe.x + margin;
    const areaY = safe.y + margin;
    const areaW = safe.w - margin * 2;
    const areaH = safe.h - margin * 2;

    const cols = Math.min(3, n);
    const colCounts = new Array<number>(cols).fill(0);
    for (let i = 0; i < n; i++) colCounts[i % cols]++;
    const colW = (areaW - gap * (cols - 1)) / cols;

    const rects: { x: number; y: number; w: number; h: number }[] = [];
    const colY = new Array<number>(cols).fill(areaY);
    for (let i = 0; i < n; i++) {
      const col = i % cols;
      const count = colCounts[col];
      const h = (areaH - gap * (count - 1)) / count;
      rects[i] = { x: areaX + col * (colW + gap), y: colY[col], w: colW, h };
      colY[col] += h + gap;
    }

    rects.forEach((r, i) => {
      const delay = 0.06 + i * stagger;
      const p = clamp01(springProgress(timing.local, delay, spring, 0.85));
      if (p <= 0.001) return;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const scale = 0.92 + 0.08 * p;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
      const photo = photos[i];
      drawPhotoInSlot(
        ctx,
        assets,
        { ...photo, zoom: (photo.zoom ?? 1) * (1 + 0.06 * kb) },
        r.x,
        r.y,
        r.w,
        r.h,
        springProgress(timing.local, delay, spring, 0.8),
        transition,
        radius,
      );
      ctx.restore();
    });
    // Premium finishing: hairline border and caption pill.
    const caption = str(params, "caption", "").trim();
    if (bool(params, "border", false)) {
      rects.forEach((r) => strokeRR(ctx, r.x, r.y, r.w, r.h, radius, "rgba(255,255,255,0.4)", Math.max(1.5, 2 * u)));
    }
    if (caption) {
      const capIn = clamp01(springProgress(timing.local, 0.12, spring, 0.55));
      const size = 26 * u;
      const tw = measureWidth(ctx, caption, size, 700);
      const padX = 22 * u;
      const pillW = Math.min(safe.w * 0.86, tw + padX * 2);
      const pillH = 56 * u;
      const px = safe.x + (safe.w - pillW) / 2;
      const py = safe.y + safe.h - pillH - 22 * u;
      ctx.save();
      ctx.globalAlpha *= capIn;
      fillRR(ctx, px, py, pillW, pillH, pillH / 2, "rgba(0,0,0,0.55)");
      drawText(ctx, caption, safe.x + safe.w / 2, py + pillH / 2, {
        size, weight: 700, color: "#ffffff", align: "center", baseline: "middle", maxWidth: pillW - padX * 2,
      });
      ctx.restore();
    }

  },
});
