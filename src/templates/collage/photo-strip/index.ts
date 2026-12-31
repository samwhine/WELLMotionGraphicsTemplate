import { clamp01 } from "../../../engine/easing";
import { drawText, fillRR } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot, type PhotoTransition } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collagePhotoStrip: TemplateDef = defineTemplate({
  id: "photo-strip",
  omitFields: ["color"],
  name: "Strip photo booth",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Photo booth-style photo strips: elongated white sheets of paper containing stacked photos, sliding down with a gentle sway and writing underneath.",
  minPhotos: 3,
  maxPhotos: 5,
  schema: [
    ...photoFields(5, 3),
    { key: "caption", label: "Bottom text", type: "text", group: "Content", placeholder: "WELL · 2026" },
    { key: "frame", label: "Paper frame", type: "boolean", group: "Style" },
    { key: "border", label: "Thin white border", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 5,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 8,
    gap: 14,
    caption: "WELL · 2026",
    frame: true,
    border: false,
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u } = c;
    const photos = photosOf(params).slice(0, 5);
    const n = photos.length;
    if (n === 0) return;
    const gap = Math.max(0, num(params, "gap", 14)) * u;
    const radius = Math.max(0, num(params, "radius", 8)) * u;
    const stagger = Math.max(0.01, num(params, "photoStagger", 0.1));
    const spring = str(params, "spring", "lembut");
    const transition = str(params, "photoTransition", "zoom") as PhotoTransition;
    const caption = str(params, "caption", "WELL · 2026").trim();
    const frame = bool(params, "frame", true);
    const timing = contentTiming(c);
    const fs = fontScale(params);

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const areaX = safe.x + margin;
    const areaY = safe.y + margin;
    const areaW = safe.w - margin * 2;
    const areaH = safe.h - margin * 2;

    const captionSize = 22 * u * fs;
    const captionH = caption ? captionSize * 2.4 : 0;
    const pad = 22 * u;
    const stripW = Math.min(areaW * 0.42, areaH * 0.44 + pad * 2);
    const photoW = stripW - pad * 2;
    const photoH = Math.max(8, (areaH - pad * 2 - gap * (n - 1) - captionH) / n);

    const inP = springProgress(timing.local, 0.04, spring, 0.72);
    const slide = clamp01(inP);
    const stripX = areaX + (areaW - stripW) / 2;
    const stripH = pad * 2 + photoH * n + gap * (n - 1) + captionH;
    const restY = areaY + (areaH - stripH) / 2;
    const stripY = restY - (1 - slide) * (areaH * 0.9);

    ctx.save();
    ctx.globalAlpha *= clamp01(inP * 2.4);
    ctx.translate(stripX + stripW / 2, stripY + stripH / 2);
    const tilt = (1 - slide) * 0.06 - 0.012;
    ctx.rotate(tilt);
    ctx.translate(-(stripX + stripW / 2), -(stripY + stripH / 2));

    if (frame) {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.3)";
      ctx.shadowBlur = 46 * u;
      ctx.shadowOffsetY = 18 * u;
      fillRR(ctx, stripX, stripY, stripW, stripH, 12 * u, "#ffffff");
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(60,60,67,0.12)";
      ctx.lineWidth = 1.5 * u;
      ctx.strokeRect(stripX + 0.75 * u, stripY + 0.75 * u, stripW - 1.5 * u, stripH - 1.5 * u);
      ctx.restore();
    }

    photos.forEach((photo, i) => {
      const delay = 0.12 + i * stagger;
      const p = springProgress(timing.local, delay, spring, 0.8);
      if (p <= 0.001) return;
      const py = stripY + pad + i * (photoH + gap);
      const px = stripX + pad;
      drawPhotoInSlot(ctx, assets, photo, px, py, photoW, photoH, p, transition, radius);
      if (bool(params, "border", false)) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = Math.max(1.5, 2 * u);
        ctx.beginPath();
        ctx.roundRect(px, py, photoW, photoH, radius);
        ctx.stroke();
        ctx.restore();
      }
      if (!frame) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 1.5 * u;
        ctx.strokeRect(px, py, photoW, photoH);
        ctx.restore();
      }
    });

    if (caption) {
      drawText(ctx, caption, stripX + stripW / 2, stripY + stripH - pad * 0.6 - captionH / 2, {
        size: captionSize,
        weight: 650,
        color: "rgba(60,60,67,0.62)",
        align: "center",
        baseline: "middle",
        maxWidth: photoW,
        tracking: 1.6 * u,
      });
    }
    ctx.restore();
  },
});
