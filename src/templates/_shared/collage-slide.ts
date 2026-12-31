import { clamp01 } from "../../engine/easing";
import { drawPhotoCover, drawText, drawPanel, fillRR, roundRectPath, withAlpha } from "../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../engine/schema";
import { contentTiming } from "../../engine/timing";
import type { TemplateDef } from "../../engine/types";
import { photoBaseDefaults, photoFields } from "./collage-layout";
import { slideOffset, trackStep, type SlideDirection } from "./collage-motion";

const META: Record<SlideDirection, { id: string; name: string; description: string }> = {
  left: {
    id: "slide-left",
    name: "Left slide",
    description:
      "One photo comes out to the left, the next photo comes in from the right. Set hold per photo, transition speed, radius, frame and optional title. 2–10 photos.",
  },
  right: {
    id: "slide-right",
    name: "Slide right",
    description:
      "One photo comes out to the right, the next photo comes in from the left. Set hold per photo, transition speed, radius, frame and optional title. 2–10 photos.",
  },
  up: {
    id: "slide-up",
    name: "Top slide",
    description:
      "One photo comes in from the top, the next photo comes in from the bottom. Set hold per photo, transition speed, radius, frame and optional title. 2–10 photos.",
  },
  down: {
    id: "slide-down",
    name: "Slide down",
    description:
      "One photo comes out down, the next photo comes in from above. Set hold per photo, transition speed, radius, frame and optional title. 2–10 photos.",
  },
};

/** Shared factory for the four directional full-frame collage slides. */
export function createSlideTemplate(direction: SlideDirection): TemplateDef {
  const meta = META[direction];
  return defineTemplate({
    id: meta.id,
    omitFields: ["color"],
    name: meta.name,
    category: "collage",
    categoryLabel: "Photo: collage",
    description: meta.description,
    minPhotos: 2,
    maxPhotos: 10,
    schema: [
      ...photoFields(10, 2, false, ["photoStagger"]),
      { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Our moment" },
      { key: "hold", label: "Hold per photo (sec)", type: "slider", group: "Motion", min: 0.4, max: 3, step: 0.05 },
      { key: "transDur", label: "Transition speed (sec)", type: "slider", group: "Motion", min: 0.2, max: 1.2, step: 0.05 },
      { key: "frame", label: "Card frame", type: "boolean", group: "Style" },
    ],
    defaults: photoBaseDefaults(4, {
      duration: 6,
      enter: "fade",
      exit: "fade",
      photoTransition: "zoom",
      radius: 30,
      gap: 16,
      hold: 0.95,
      transDur: 0.55,
      frame: true,
      title: "Our moment",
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
      const hold = Math.max(0.05, num(params, "hold", 0.95));
      const trans = Math.max(0.05, num(params, "transDur", 0.55));
      const title = str(params, "title", "").trim();
      const showFrame = bool(params, "frame", true);
      const radius = Math.max(0, num(params, "radius", 30)) * u;
      const gap = Math.max(0, num(params, "gap", 16)) * u;
      const fs = num(params, "fontSize", 100) / 100;
      const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;

      const margin = Math.min(safe.w, safe.h) * 0.045;
      const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };

      const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
      const countSize = Math.min(22 * u * fs, titleSize * 0.44);
      const countText = `${String(n).padStart(2, "0")}`;
      const countW = countSize * 0.62 * (countText.length + 3);
      const titleBand = title ? titleSize * 1.45 : 0;

      const stage = { x: area.x, y: area.y + titleBand, w: area.w, h: area.h - titleBand };
      const pad = showFrame ? Math.max(10 * u, Math.min(gap, 28 * u)) : 0;

      if (showFrame) {
        // Concentric corners: outer panel radius grows with the padding.
        drawPanel(ctx, stage.x, stage.y, stage.w, stage.h, theme, { radius: radius + pad, shadow: true });
      }

      const px = stage.x + pad;
      const py = stage.y + pad;
      const pw = stage.w - pad * 2;
      const ph = stage.h - pad * 2;
      const clipR = Math.max(0, radius);

      const track = trackStep(local, n, hold, trans);
      const active = track.p >= 0.5 ? track.to : track.from;
      const kbZoom = 1 + 0.06 * kb;

      ctx.save();
      roundRectPath(ctx, px, py, pw, ph, clipR);
      ctx.clip();

      if (track.from === track.to || track.p >= 0.999) {
        const photo = photos[track.to];
        drawPhotoCover(ctx, assets.getImage(photo.src), px, py, pw, ph, {
          zoom: (photo.zoom ?? 1) * kbZoom,
          panX: photo.panX,
          panY: photo.panY,
        });
      } else {
        const off = slideOffset(direction, track.p, pw, ph);
        const oldPhoto = photos[track.from];
        const newPhoto = photos[track.to];
        drawPhotoCover(ctx, assets.getImage(oldPhoto.src), px + off.outX, py + off.outY, pw, ph, {
          zoom: oldPhoto.zoom ?? 1,
          panX: oldPhoto.panX,
          panY: oldPhoto.panY,
        });
        drawPhotoCover(ctx, assets.getImage(newPhoto.src), px + off.inX, py + off.inY, pw, ph, {
          zoom: (newPhoto.zoom ?? 1) * kbZoom,
          panX: newPhoto.panX,
          panY: newPhoto.panY,
        });
        // Soft seam shadow between the outgoing and incoming frame.
        const seamAlpha = 0.32 * Math.sin(clamp01(track.p) * Math.PI);
        if (seamAlpha > 0.005) {
          ctx.save();
          if (direction === "left" || direction === "right") {
            const seamX = direction === "left" ? px + pw + off.outX : px + off.outX;
            const bw = Math.max(12 * u, pw * 0.07);
            const g = ctx.createLinearGradient(seamX - bw, 0, seamX + bw, 0);
            g.addColorStop(0, "rgba(0,0,0,0)");
            g.addColorStop(0.5, `rgba(0,0,0,${seamAlpha})`);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.fillRect(seamX - bw, py, bw * 2, ph);
          } else {
            const seamY = direction === "up" ? py + ph + off.outY : py + off.outY;
            const bh = Math.max(12 * u, ph * 0.07);
            const g = ctx.createLinearGradient(0, seamY - bh, 0, seamY + bh);
            g.addColorStop(0, "rgba(0,0,0,0)");
            g.addColorStop(0.5, `rgba(0,0,0,${seamAlpha})`);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.fillRect(px, seamY - bh, pw, bh * 2);
          }
          ctx.restore();
        }
      }

      // Inner glass rim so both framed and frameless stages keep a crisp edge.
      ctx.strokeStyle = withAlpha("#ffffff", theme.dark ? 0.2 : 0.45);
      ctx.lineWidth = Math.max(1, 1.5 * u);
      roundRectPath(ctx, px + 0.75 * u, py + 0.75 * u, pw - 1.5 * u, ph - 1.5 * u, Math.max(0, clipR - 0.75 * u));
      ctx.stroke();
      ctx.restore();

      if (title) {
        const midY = area.y + titleSize * 0.56;
        fillRR(ctx, area.x, midY - titleSize * 0.36, Math.max(4 * u, titleSize * 0.08), titleSize * 0.72, 3 * u, theme.accent);
        drawText(ctx, title, area.x + 20 * u + titleSize * 0.08, midY, {
          size: titleSize,
          weight: 750,
          color: theme.text,
          baseline: "middle",
          maxWidth: Math.max(40, area.w - countW - 44 * u),
        });
        const counter = `${String(active + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
        drawText(ctx, counter, area.x + area.w, midY + countSize * 0.08, {
          size: countSize,
          weight: 600,
          color: withAlpha(theme.text, 0.5),
          align: "right",
          baseline: "middle",
          maxWidth: countW,
        });
      }
    },
  });
}
