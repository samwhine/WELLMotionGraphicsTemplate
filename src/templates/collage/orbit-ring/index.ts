import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { orbitPlacements, wrapIndex } from "../../_shared/collage-motion";

export const collageOrbitRing: TemplateDef = defineTemplate({
  id: "orbit-ring",
  omitFields: ["color"],
  name: "Ring orbits",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "The photos orbit circularly on an ellipse: the ones in the front appear larger and above the others. Set play speed, radius and title. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["gap", "photoStagger"]),
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Orbit of memories" },
    { key: "speed", label: "Orbital speed (spin)", type: "slider", group: "Motion", min: 0.3, max: 2.5, step: 0.05 },
    { key: "orbitRadius", label: "Orbital radius (%)", type: "slider", group: "Style", min: 60, max: 110, step: 2 },
    { key: "showIndex", label: "Index badge on front card", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 26,
    gap: 16,
    speed: 1,
    orbitRadius: 100,
    showIndex: true,
    border: false,
    title: "Orbit of memories",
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
    const speed = Math.max(0.1, num(params, "speed", 1));
    const orbitPct = Math.max(50, num(params, "orbitRadius", 100)) / 100;
    const title = str(params, "title", "").trim();
    const showIndex = bool(params, "showIndex", true);
    const showBorder = bool(params, "border", false);
    const radius = Math.max(0, num(params, "radius", 26)) * u;
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
    const titleBand = title ? titleSize * 1.45 : 0;
    const stage = { x: area.x, y: area.y + titleBand, w: area.w, h: area.h - titleBand };
    const cx = stage.x + stage.w / 2;
    const cy = stage.y + stage.h * 0.52;

    const frontScale = 1.14;
    const backScale = 0.62;
    const ratio = 1.32;
    const cardW = Math.min(stage.w * 0.235, stage.h * 0.38);
    const maxCardW = cardW * frontScale;
    const maxCardH = maxCardW / ratio;
    const rx = Math.min(stage.w * 0.33, stage.w / 2 - maxCardW * 0.44) * orbitPct;
    const ry = Math.min(stage.h * 0.27, stage.h / 2 - maxCardH * 0.46) * orbitPct;

    // Soft central glow inside the orbit.
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry) * 1.05);
    glow.addColorStop(0, withAlpha(theme.accent, theme.dark ? 0.22 : 0.13));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.save();
    ctx.fillStyle = glow;
    ctx.fillRect(stage.x, stage.y, stage.w, stage.h);
    ctx.restore();

    // Orbit guide: a faint ellipse with a brighter moving arc head.
    ctx.save();
    ctx.strokeStyle = withAlpha(theme.text, 0.14);
    ctx.lineWidth = Math.max(1, 2 * u);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    const phase = 0.55 + (local / Math.max(0.2, timing.avail)) * speed * Math.PI * 2;
    ctx.strokeStyle = withAlpha(theme.accent, 0.6);
    ctx.lineWidth = Math.max(1.5, 3 * u);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.5 - 0.55, Math.PI * 0.5 - 0.55 + 0.85);
    ctx.stroke();
    ctx.restore();

    const placements = orbitPlacements(n, phase, cx, cy, rx, ry, backScale, frontScale);
    for (const pl of placements) {
      const idx = wrapIndex(pl.index, n);
      const photo = photos[idx];
      if (!photo) continue;
      const w = cardW * pl.scale;
      const h = w / ratio;
      const rot = Math.sin(pl.angle) * 0.075;
      const shade = clamp01((1 - pl.depth) * 0.5);

      ctx.save();
      ctx.globalAlpha *= pl.alpha;
      ctx.translate(pl.x, pl.y);
      ctx.rotate(rot);

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = (18 + 22 * pl.depth) * u;
      ctx.shadowOffsetY = (8 + 10 * pl.depth) * u;
      ctx.fillStyle = theme.dark ? "#10131b" : "#ece9e3";
      roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(radius, h / 2));
      ctx.fill();
      ctx.restore();

      drawPhotoCover(ctx, assets.getImage(photo.src), -w / 2, -h / 2, w, h, {
        zoom: (photo.zoom ?? 1) * (1 + 0.05 * kb),
        panX: photo.panX,
        panY: photo.panY,
        radius: Math.min(radius, h / 2),
      });

      if (shade > 0.005) {
        ctx.save();
        roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(radius, h / 2));
        ctx.clip();
        ctx.fillStyle = `rgba(6,8,16,${shade})`;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }

      roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(radius, h / 2));
      ctx.strokeStyle = withAlpha("#ffffff", 0.34 + pl.depth * 0.2);
      ctx.lineWidth = Math.max(1, 1.6 * u);
      ctx.stroke();

      if (showBorder) {
        const inset = Math.max(2, Math.min(w, h) * 0.045);
        roundRectPath(ctx, -w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2, Math.max(0, Math.min(radius, h / 2) - inset * 0.5));
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(2, 4 * u);
        ctx.stroke();
      }

      // Front card gets a small index pill.
      if (showIndex && pl.depth >= 0.965) {
        const pillH = Math.max(22 * u, 32 * u * fs);
        const pillW = pillH * 2.3;
        const px = -w / 2 + w * 0.06;
        const py = -h / 2 + w * 0.06;
        ctx.save();
        ctx.globalAlpha *= 0.88;
        ctx.fillStyle = "rgba(8,10,16,0.52)";
        roundRectPath(ctx, px, py, pillW, pillH, pillH / 2);
        ctx.fill();
        drawText(ctx, `${idx + 1}/${n}`, px + pillW / 2, py + pillH / 2 + 0.5 * u, {
          size: pillH * 0.5,
          weight: 650,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
        });
        ctx.restore();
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
        maxWidth: Math.max(40, area.w - 170 * u),
      });
      drawText(ctx, `${n} photos`, area.x + area.w, midY + 1 * u, {
        size: Math.min(24 * u * fs, titleSize * 0.46),
        weight: 600,
        color: withAlpha(theme.text, 0.5),
        align: "right",
        baseline: "middle",
      });
    }
  },
});
