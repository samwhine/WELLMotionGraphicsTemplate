import { clamp01 } from "../../../engine/easing";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { strokeRR } from "../../../engine/draw";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot, type PhotoTransition } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageAccordion: TemplateDef = defineTemplate({
  id: "accordion",
  omitFields: ["color", "fontSize"],
  name: "Accordion",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Vertical photo panels alternately widen and narrow like an accordion. One photo is always in the spotlight, taking turns every few seconds.",
  minPhotos: 2,
  maxPhotos: 5,
  schema: [
    ...photoFields(5, 2, true, ["photoStagger"]),
    { key: "cycle", label: "Change highlight every (seconds)", type: "slider", group: "Motion", min: 0.5, max: 3, step: 0.05 },
    { key: "border", label: "Thin white border", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 5,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 30,
    gap: 14,
    cycle: 1.1,
    border: false,
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u } = c;
    const photos = photosOf(params).slice(0, 5);
    const n = photos.length;
    if (n === 0) return;
    const gap = Math.max(0, num(params, "gap", 14)) * u;
    const radius = Math.max(0, num(params, "radius", 30)) * u;
    const spring = str(params, "spring", "lembut");
    const transition = str(params, "photoTransition", "zoom") as PhotoTransition;
    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const cycle = Math.max(0.25, num(params, "cycle", 1.1));
    const margin = Math.min(safe.w, safe.h) * 0.045;
    const areaX = safe.x + margin;
    const areaY = safe.y + margin;
    const areaW = safe.w - margin * 2;
    const areaH = safe.h - margin * 2;
    const totalW = areaW - gap * (n - 1);

    const pos = n > 1 ? (local / cycle) % n : 0;
    const weights = photos.map((_, i) => {
      if (n === 1) return 1;
      const raw = Math.abs(i - pos);
      const d = Math.min(raw, n - raw);
      return 1 + 2.4 * (1 - clamp01(d / 0.9));
    });
    const sum = weights.reduce((a, b) => a + b, 0);

    let x = areaX;
    photos.forEach((photo, i) => {
      const w = (weights[i] / sum) * totalW;
      const p = springProgress(local, 0.05 + i * 0.07, spring, 0.75);
      if (p > 0.001) {
        drawPhotoInSlot(ctx, assets, photo, x, areaY, w, areaH, p, transition, radius);
        if (bool(params, "border", false)) strokeRR(ctx, x, areaY, w, areaH, radius, "rgba(255,255,255,0.4)", Math.max(1.5, 2 * u));
      }
      x += w + gap;
    });
  },
});
