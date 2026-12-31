import { clamp01 } from "../../../engine/easing";
import { photosOf, simpleDuration, bool, num, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot, type PhotoTransition } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields, gridLayout } from "../../_shared/collage-layout";
import { defineTemplate } from "../../../engine/schema";

export const collageGrid: TemplateDef = defineTemplate({
  id: "grid",
  omitFields: ["color", "fontSize"],
  name: "Grid rapi",
  category: "collage",
  categoryLabel: "Foto: kolase",
  description: "Kolase grid rapi 1–9 foto dengan jarak, radius, crop per foto, dan animasi masuk berurutan.",
  minPhotos: 1,
  maxPhotos: 9,
  schema: photoFields(9, 1),
  defaults: photoBaseDefaults(4, { duration: 4.5, enter: "fade", photoTransition: "zoom", radius: 32 }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u } = c;
    const photos = photosOf(params).slice(0, 9);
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
    const rects = gridLayout(photos.length, areaX, areaY, areaW, areaH, gap);
    rects.forEach((r, i) => {
      const delay = 0.06 + i * stagger;
      const p = clamp01(springProgress(timing.local, delay, spring, 0.85));
      if (p <= 0.001) return;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const scale = 0.9 + 0.1 * p;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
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
        springProgress(timing.local, delay, spring, 0.8),
        transition,
        radius,
      );
      ctx.restore();
    });
  },
});
