import { clamp01 } from "../../../engine/easing";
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
  categoryLabel: "Foto: kolase",
  description: "Kolase bento asimetris untuk 2–6 foto dengan animasi masuk spring.",
  minPhotos: 2,
  maxPhotos: 6,
  schema: photoFields(6, 2),
  defaults: photoBaseDefaults(5, { duration: 4.5, enter: "fade", photoTransition: "zoom", radius: 34, gap: 14 }),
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
  },
});
