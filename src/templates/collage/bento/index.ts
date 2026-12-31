import { clamp01 } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot, type PhotoTransition } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { bentoLayout, photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageBento: TemplateDef = defineTemplate({
  id: "bento",
  omitFields: ["color", "fontSize"],
  name: "Bento",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Asymmetric bento collage for 2–6 photos with spring entry animation.",
  minPhotos: 2,
  maxPhotos: 6,
  schema: [
    ...photoFields(6, 2),
    { key: "caption", label: "Caption", type: "text", group: "Content" },
    { key: "border", label: "Thin white border", type: "boolean", group: "Style" },
  ],
  defaults: { ...photoBaseDefaults(5, { duration: 4.5, enter: "fade", photoTransition: "zoom", radius: 34, gap: 14 }), caption: "", border: false },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u } = c;
    const photos = photosOf(params).slice(0, 6);
    if (photos.length === 0) return;
    const gap = num(params, "gap", 16) * u;
    const radius = num(params, "radius", 28) * u;
    const stagger = num(params, "photoStagger", 0.1);
    const spring = str(params, "spring", "lembut");
    const transition = str(params, "photoTransition", "zoom") as PhotoTransition;
    const timing = contentTiming(c);
    const kb = bool(params, "kenBurns", false) ? clamp01(timing.local / Math.max(0.2, timing.avail)) : 0;
    const areaX = safe.x + safe.w * 0.04;
    const areaY = safe.y + safe.h * 0.06;
    const areaW = safe.w * 0.92;
    const areaH = safe.h * 0.88;
    const rects = bentoLayout(photos.length, areaX, areaY, areaW, areaH, gap);
    rects.forEach((r, i) => {
      const delay = 0.06 + i * stagger;
      const p = springProgress(timing.local, delay, spring, 0.85);
      if (p <= 0.001) return;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.88 + 0.12 * p, 0.88 + 0.12 * p);
      ctx.translate(-cx, -cy);
      const photo = photos[i];
      drawPhotoInSlot(
        ctx,
        assets,
        { ...photo, zoom: (photo.zoom ?? 1) * (1 + 0.07 * kb) },
        r.x,
        r.y,
        r.w,
        r.h,
        p,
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
