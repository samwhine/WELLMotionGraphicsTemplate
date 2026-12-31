import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, fontString, measureWidth, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageFilmstrip: TemplateDef = defineTemplate({
  id: "filmstrip",
  omitFields: ["color", "fontSize"],
  name: "The film strip runs",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Film strips of 3–12 photos run smoothly without stopping with perforation and crop per photo.",
  minPhotos: 3,
  maxPhotos: 12,
  schema: [
    ...photoFields(12, 3, false, ["radius", "photoStagger"]),
    { key: "speed", label: "Strip speed", type: "slider", group: "Motion", min: 0.4, max: 2.5, step: 0.05 },
    {
      key: "tilt",
      label: "Strip slope (degrees)",
      type: "slider",
      group: "Style",
      min: -8,
      max: 8,
      step: 0.5,
    },
    { key: "label", label: "Film label (optional)", type: "text", group: "Content", placeholder: "Summer roll · 2026" },
    { key: "border", label: "White frame line", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(6, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    radius: 10,
    gap: 18,
    speed: 1,
    tilt: -2,
    label: "",
    border: false,
    photoTransition: "crossfade",
    spring: "lembut",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, width: W } = c;
    const photos = photosOf(params).slice(0, 12);
    if (photos.length === 0) return;
    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const speed = num(params, "speed", 1);
    const kb = bool(params, "kenBurns", false) ? clamp01(timing.local / Math.max(0.2, timing.avail)) : 0;
    const gap = num(params, "gap", 18) * u;
    const label = str(params, "label", "").trim();
    const showBorder = bool(params, "border", false);

    const stripH = Math.min(safe.h * 0.56, safe.w * 0.5);
    const stripW = Math.max(W * 1.25, safe.w * 1.2);
    const holeBand = stripH * 0.11;
    const framePadY = holeBand + stripH * 0.045;
    const frameH = stripH - framePadY * 2;
    const frameW = frameH * 1.42;
    const period = frameW + gap * 2;
    const offset = (local * 130 * u * speed) % period;
    const stripRadius = 18 * u;
    const tilt = (num(params, "tilt", -2) * Math.PI) / 180;

    ctx.save();
    ctx.translate(W / 2, safe.y + safe.h * 0.47);
    ctx.rotate(tilt);

    // Film base with sprocket holes
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 40 * u;
    ctx.shadowOffsetY = 18 * u;
    fillRR(ctx, -stripW / 2, -stripH / 2, stripW, stripH, stripRadius, "#101014");
    ctx.restore();
    fillRR(ctx, -stripW / 2, -stripH / 2, stripW, stripH, stripRadius, "#101014");
    // subtle sheen on film base
    const sheen = ctx.createLinearGradient(0, -stripH / 2, 0, stripH / 2);
    sheen.addColorStop(0, "rgba(255,255,255,0.08)");
    sheen.addColorStop(0.35, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(255,255,255,0.03)");
    fillRR(ctx, -stripW / 2, -stripH / 2, stripW, stripH, stripRadius, sheen);

    // Sprocket holes (two bands)
    const holeW = frameH * 0.105;
    const holeH = holeBand * 0.52;
    const holeStep = Math.max(holeW * 2.1, 34 * u);
    const holeOffset = offset % holeStep;
    for (let band = 0; band < 2; band++) {
      const hy = band === 0 ? -stripH / 2 + holeBand * 0.28 : stripH / 2 - holeBand * 0.28 - holeH;
      for (let x = -stripW / 2 - holeStep; x < stripW / 2 + holeStep; x += holeStep) {
        fillRR(ctx, x - holeOffset, hy, holeW, holeH, holeW * 0.22, withAlpha(c.theme.bgPreset[0], 0.92));
        // Slight inner highlight
        ctx.strokeStyle = "rgba(255,255,255,0.1)";
        ctx.lineWidth = Math.max(1, u);
        roundRectPath(ctx, x - holeOffset, hy, holeW, holeH, holeW * 0.22);
        ctx.stroke();
      }
    }

    // Frames travelling leftwards
    const startShift = -(offset % period) - period;
    const endX = stripW / 2 + period;
    let k = 0;
    for (let x = startShift; x < endX; x += period, k++) {
      // Find which photo maps to this repeating slot so the visual stays continuous.
      const slot = ((k % photos.length) + photos.length) % photos.length;
      const photo = photos[slot];
      const fx = x + gap;
      const fy = -frameH / 2;
      ctx.save();
      roundRectPath(ctx, fx, fy, frameW, frameH, 6 * u);
      ctx.clip();
      drawPhotoCover(ctx, assets.getImage(photo.src), fx, fy, frameW, frameH, {
        zoom: (photo.zoom ?? 1) * (1 + 0.06 * kb),
        panX: photo.panX,
        panY: photo.panY,
        radius: 0,
      });
      // film grade: subtle contrast + vignette per frame
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + frameH);
      grad.addColorStop(0, "rgba(255,255,255,0.06)");
      grad.addColorStop(0.5, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, frameW, frameH);
      ctx.restore();
      // Frame edge highlight
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = Math.max(1, 1.2 * u);
      roundRectPath(ctx, fx, fy, frameW, frameH, 6 * u);
      ctx.stroke();
      if (showBorder) {
        const inset = Math.max(2, frameH * 0.03);
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = Math.max(1.5, frameH * 0.013);
        roundRectPath(ctx, fx + inset, fy + inset, frameW - inset * 2, frameH - inset * 2, Math.max(0, 6 * u - inset * 0.5));
        ctx.stroke();
      }
      // tiny frame number
      const numLabel = String(((slot + 1) % 100).toString().padStart(2, "0"));
      ctx.fillStyle = "rgba(255,180,90,0.75)";
      ctx.font = fontString(Math.max(10, frameH * 0.06), 600);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(numLabel, fx + frameW * 0.03, fy + frameH * 0.035);
    }
    // Strip edge border
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.lineWidth = Math.max(1, 1.5 * u);
    roundRectPath(ctx, -stripW / 2 + 1, -stripH / 2 + 1, stripW - 2, stripH - 2, stripRadius);
    ctx.stroke();
    ctx.restore();

    // Optional film label plate tucked below the strip.
    if (label) {
      const entry = clamp01(local / Math.max(0.25, Math.min(0.7, timing.avail * 0.25)));
      const entryEase = 1 - Math.pow(1 - entry, 3);
      const size = Math.min(32 * u, safe.h * 0.042);
      const padX = 20 * u;
      const tw = Math.min(safe.w * 0.72, measureWidth(ctx, label, size, 700) + padX * 2);
      const h = size * 2.15;
      const lx = safe.x + (safe.w - tw) / 2;
      const ly = safe.y + safe.h - h - Math.max(14 * u, safe.h * 0.045);
      ctx.save();
      ctx.globalAlpha *= entryEase;
      fillRR(ctx, lx, ly, tw, h, h / 2, "rgba(10,10,14,0.74)");
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = Math.max(1, 1.4 * u);
      roundRectPath(ctx, lx, ly, tw, h, h / 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,180,90,0.95)";
      ctx.beginPath();
      ctx.arc(lx + padX * 0.85, ly + h / 2, Math.max(3 * u, size * 0.15), 0, Math.PI * 2);
      ctx.fill();
      drawText(ctx, label, lx + padX * 1.55, ly + h / 2 + 1, {
        size,
        weight: 700,
        color: "#ffffff",
        baseline: "middle",
        maxWidth: tw - padX * 2,
      });
      ctx.restore();
    }
  },
});
