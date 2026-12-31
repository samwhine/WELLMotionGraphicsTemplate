import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { loopStep, wrapIndex } from "../../_shared/collage-motion";

export const collageTriptych: TemplateDef = defineTemplate({
  id: "triptych",
  omitFields: ["color"],
  name: "Triptych",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "Three vertical panels alternate moving forward one column: the photos slide up from column to column with subtle breaks. Set hold, speed, title and subtitle. 3–10 photos.",
  minPhotos: 3,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 3, false, ["photoStagger"]),
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Three sides of the story" },
    { key: "subtitle", label: "Subtitle (optional)", type: "text", group: "Content", placeholder: "One moment, three points of view" },
    { key: "hold", label: "Hold per column (sec)", type: "slider", group: "Motion", min: 0.4, max: 3, step: 0.05 },
    { key: "transDur", label: "Shear speed (sec)", type: "slider", group: "Motion", min: 0.2, max: 1.2, step: 0.05 },
    { key: "showBadges", label: "Panel number", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 26,
    gap: 18,
    hold: 0.9,
    transDur: 0.55,
    title: "Three sides of the story",
    subtitle: "One moment, three points of view",
    showBadges: true,
    border: false,
    kenBurns: true,
    spring: "lembut",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 10);
    const n = photos.length;
    if (n === 0) return;

    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const hold = Math.max(0.05, num(params, "hold", 0.9));
    const trans = Math.max(0.05, num(params, "transDur", 0.55));
    const title = str(params, "title", "").trim();
    const subtitle = str(params, "subtitle", "").trim();
    const showBadges = bool(params, "showBadges", true);
    const showBorder = bool(params, "border", false);
    const gap = Math.max(0, num(params, "gap", 18)) * u;
    const radius = Math.max(0, num(params, "radius", 26)) * u;
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;
    const kbZoom = 1 + 0.05 * kb;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(64 * u * fs, area.h * 0.095, area.w * 0.08);
    const subtitleSize = titleSize * 0.4;
    const headBand = title ? titleSize * (subtitle ? 2.28 : 1.45) : 0;
    const stage = { x: area.x, y: area.y + headBand, w: area.w, h: area.h - headBand };

    const colW = (stage.w - gap * 2) / 3;
    const stagger = trans * 0.24;

    for (let j = 0; j < 3; j++) {
      const x = stage.x + j * (colW + gap);
      const step = loopStep(local - j * stagger, hold, trans);
      const fromPhoto = photos[wrapIndex(step.from + j, n)];
      const toPhoto = photos[wrapIndex(step.to + j, n)];
      const cR = Math.max(0, Math.min(radius, colW / 2, stage.h / 2));

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = 30 * u;
      ctx.shadowOffsetY = 14 * u;
      fillRR(ctx, x, stage.y, colW, stage.h, cR, theme.dark ? "#10131b" : "#e9e7e2");
      ctx.restore();

      ctx.save();
      roundRectPath(ctx, x, stage.y, colW, stage.h, cR);
      ctx.clip();
      if (step.from === step.to || step.p >= 0.999) {
        drawPhotoCover(ctx, assets.getImage(toPhoto.src), x, stage.y, colW, stage.h, {
          zoom: (toPhoto.zoom ?? 1) * kbZoom,
          panX: toPhoto.panX,
          panY: toPhoto.panY,
        });
      } else {
        const p = clamp01(step.p);
        drawPhotoCover(ctx, assets.getImage(fromPhoto.src), x, stage.y - p * stage.h, colW, stage.h, {
          zoom: fromPhoto.zoom ?? 1,
          panX: fromPhoto.panX,
          panY: fromPhoto.panY,
        });
        drawPhotoCover(ctx, assets.getImage(toPhoto.src), x, stage.y + (1 - p) * stage.h, colW, stage.h, {
          zoom: (toPhoto.zoom ?? 1) * kbZoom,
          panX: toPhoto.panX,
          panY: toPhoto.panY,
        });
        const seam = Math.sin(p * Math.PI);
        ctx.fillStyle = `rgba(0,0,0,${0.28 * seam})`;
        ctx.fillRect(x, stage.y + (1 - p) * stage.h - 5 * u, colW, 10 * u);
      }

      // Bottom scrim keeps the panel number legible over any photo.
      if (showBadges) {
        const scrim = ctx.createLinearGradient(0, stage.y + stage.h * 0.74, 0, stage.y + stage.h);
        scrim.addColorStop(0, "rgba(0,0,0,0)");
        scrim.addColorStop(1, "rgba(0,0,0,0.42)");
        ctx.fillStyle = scrim;
        ctx.fillRect(x, stage.y + stage.h * 0.74, colW, stage.h * 0.26);
      }

      // Inner rim.
      roundRectPath(ctx, x + 0.75 * u, stage.y + 0.75 * u, colW - 1.5 * u, stage.h - 1.5 * u, Math.max(0, cR - 0.75 * u));
      ctx.strokeStyle = withAlpha("#ffffff", 0.32);
      ctx.lineWidth = Math.max(1, 1.5 * u);
      ctx.stroke();

      // Optional crisp white gallery frame.
      if (showBorder) {
        const inset = Math.max(4 * u, Math.min(colW, stage.h) * 0.028);
        roundRectPath(ctx, x + inset, stage.y + inset, colW - inset * 2, stage.h - inset * 2, Math.max(0, cR - inset * 0.6));
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(2, 4.5 * u);
        ctx.stroke();
      }

      // Panel badge.
      if (showBadges) {
        const activeIndex = wrapIndex((step.p >= 0.5 ? step.to : step.from) + j, n);
        const badgeSize = Math.min(22 * u * fs, colW * 0.085);
        drawText(ctx, `${String(activeIndex + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`, x + colW * 0.5, stage.y + stage.h - Math.max(22 * u, badgeSize * 1.1), {
          size: badgeSize,
          weight: 650,
          color: "rgba(255,255,255,0.9)",
          align: "center",
          baseline: "middle",
          maxWidth: colW - 24 * u,
        });
      }
      ctx.restore();
    }

    if (title) {
      const midY = area.y + titleSize * 0.56;
      fillRR(ctx, area.x, midY - titleSize * 0.36, Math.max(4 * u, titleSize * 0.08), titleSize * 0.72, 3 * u, theme.accent);
      drawText(ctx, title, area.x + 20 * u + titleSize * 0.08, midY, {
        size: titleSize,
        weight: 750,
        color: theme.text,
        baseline: "middle",
        maxWidth: Math.max(40, area.w - 30 * u),
      });
      if (subtitle) {
        drawText(ctx, subtitle, area.x + 20 * u + titleSize * 0.08, midY + titleSize * 0.94, {
          size: subtitleSize,
          weight: 500,
          color: withAlpha(theme.text, 0.62),
          baseline: "middle",
          maxWidth: Math.max(40, area.w - 30 * u),
        });
      }
    }
  },
});
