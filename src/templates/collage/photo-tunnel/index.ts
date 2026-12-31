import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { tunnelAlpha, tunnelItems, tunnelScale } from "../../_shared/collage-motion";

export const collagePhotoTunnel: TemplateDef = defineTemplate({
  id: "photo-tunnel",
  omitFields: ["color"],
  name: "Photo tunnel",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "Photos fly through the screen from a distance like a tunnel, zooming in and then passing through the camera. Set the tempo, number of lanes, and title. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["kenBurns", "gap", "photoStagger"]),
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Go inside" },
    { key: "tagline", label: "Tagline (optional)", type: "text", group: "Content", placeholder: "Every frame a doorway" },
    { key: "tempo", label: "Tempo (seconds per photo)", type: "slider", group: "Motion", min: 0.5, max: 1.6, step: 0.05 },
    { key: "lanes", label: "Number of lanes", type: "slider", group: "Motion", min: 2, max: 5, step: 1 },
    { key: "showRings", label: "Tunnel ring", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 26,
    gap: 16,
    tempo: 0.85,
    lanes: 4,
    title: "Go inside",
    tagline: "",
    showRings: true,
    border: false,
    kenBurns: false,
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
    const tempo = clamp(num(params, "tempo", 0.85), 0.35, 2);
    const lanes = clamp(Math.round(num(params, "lanes", 4)), 2, 5);
    const title = str(params, "title", "").trim();
    const tagline = str(params, "tagline", "").trim();
    const showRings = bool(params, "showRings", true);
    const showBorder = bool(params, "border", false);
    const radius = Math.max(0, num(params, "radius", 26)) * u;
    const fs = num(params, "fontSize", 100) / 100;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
    const titleBand = title || tagline ? titleSize * (title && tagline ? 2.02 : title ? 1.45 : 1.15) : 0;
    const stage = { x: area.x, y: area.y + titleBand, w: area.w, h: area.h - titleBand };
    const cx = stage.x + stage.w / 2;
    const cy = stage.y + stage.h / 2;
    const base = Math.min(stage.w, stage.h);

    // Vignette gives the stream a distant vanishing point.
    const vignette = ctx.createRadialGradient(cx, cy, base * 0.05, cx, cy, Math.max(stage.w, stage.h) * 0.72);
    vignette.addColorStop(0, withAlpha(theme.accent, theme.dark ? 0.22 : 0.12));
    vignette.addColorStop(0.55, "rgba(0,0,0,0)");
    vignette.addColorStop(1, theme.dark ? "rgba(0,0,0,0.5)" : "rgba(20,22,32,0.14)");
    ctx.save();
    ctx.fillStyle = vignette;
    ctx.fillRect(stage.x, stage.y, stage.w, stage.h);
    ctx.restore();

    // Receding rounded-rectangle rings scrolling forward from the vanishing point.
    if (showRings) {
      const ringTravel = 1.15;
      const count = 7;
      for (let k = 0; k < count; k++) {
        const p = ((k / count + local / (tempo * ringTravel) + 0.12) % 1 + 1) % 1;
        const sc = 0.2 + ease("ease-out", p) * 2.4;
        const rw = base * 0.62 * sc;
        const rh = base * 0.44 * sc;
        const alpha = clamp01(Math.sin(p * Math.PI)) * 0.34;
        if (alpha <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha *= alpha;
        roundRectPath(ctx, cx - rw / 2, cy - rh / 2, rw, rh, Math.min(rw, rh) * 0.24);
        ctx.strokeStyle = withAlpha(theme.accent, 0.55);
        ctx.lineWidth = Math.max(1, 2.2 * u * (0.5 + sc * 0.5));
        ctx.stroke();
        ctx.restore();
      }
    }

    // Start a little into the stream so frame 0 already shows a photo in flight.
    const streamTime = local + tempo * 1.15;
    const items = tunnelItems(streamTime, tempo, n, lanes, 3.1);
    const cardW0 = base * 0.5;
    const cardRatio = 1.42;

    for (const item of items) {
      const photo = photos[item.index];
      if (!photo) continue;
      const sc = tunnelScale(item.p);
      const alpha = tunnelAlpha(item.p, 0.09, 0.22);
      if (alpha <= 0.01) continue;
      const w = cardW0 * sc;
      const h = w / cardRatio;
      const seg = n > 1 ? item.index / n : 0;
      // Deterministic lateral drift so photos do not stack in a straight line.
      const drift = Math.sin(seg * Math.PI * 2 + item.lane * 1.7);
      const driftY = Math.cos(seg * Math.PI * 2 * 0.7 + item.lane);
      const spread = (1 - clamp01(item.p)) * base * 0.2;
      const x = cx + drift * spread - w / 2;
      const y = cy + driftY * spread * 0.7 - h / 2;
      const rot = drift * (1 - clamp01(item.p)) * 0.2;

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(rot);

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = Math.max(6, 26 * u * Math.min(1.6, sc));
      ctx.shadowOffsetY = Math.max(2, 12 * u * Math.min(1.6, sc));
      fillRR(ctx, -w / 2, -h / 2, w, h, Math.min(radius * Math.min(1.4, sc), h / 2), "#0d1016");
      ctx.restore();

      drawPhotoCover(ctx, assets.getImage(photo.src), -w / 2, -h / 2, w, h, {
        zoom: (photo.zoom ?? 1) * (1 + 0.05 * item.p),
        panX: photo.panX,
        panY: photo.panY,
        radius: Math.min(radius * Math.min(1.4, sc), h / 2),
      });

      // Distance haze: far photos sit darker and bluer, revealing as they approach.
      const haze = clamp01(1 - item.p * 1.35);
      if (haze > 0.005) {
        ctx.save();
        roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(radius * Math.min(1.4, sc), h / 2));
        ctx.clip();
        ctx.fillStyle = theme.dark ? `rgba(8,10,20,${haze * 0.55})` : `rgba(18,22,36,${haze * 0.4})`;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }

      roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(radius * Math.min(1.4, sc), h / 2));
      ctx.strokeStyle = withAlpha("#ffffff", 0.4);
      ctx.lineWidth = Math.max(1, 1.6 * u * Math.min(1.5, sc));
      ctx.stroke();
      if (showBorder) {
        const inset = Math.max(2, Math.min(w, h) * 0.04);
        roundRectPath(ctx, -w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2, Math.max(0, Math.min(radius * Math.min(1.4, sc), h / 2) - inset * 0.5));
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(1.5, 4 * u * Math.min(1.5, sc));
        ctx.stroke();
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
    }
    if (tagline) {
      drawText(ctx, tagline, area.x + 20 * u + titleSize * 0.08, area.y + (title ? titleSize * 1.42 : titleSize * 0.6), {
        size: Math.max(12, titleSize * 0.36),
        weight: 550,
        color: withAlpha(theme.text, 0.62),
        baseline: "middle",
        maxWidth: Math.max(40, area.w - 30 * u),
      });
    }

    // Small progress rail at the bottom.
    const railW = Math.min(area.w * 0.22, 240 * u);
    const railY = area.y + area.h - Math.min(10 * u, area.h * 0.02);
    const prog = clamp01(local / Math.max(0.2, timing.avail));
    ctx.save();
    ctx.globalAlpha *= 0.9;
    fillRR(ctx, cx - railW / 2, railY - 3 * u, railW, 6 * u, 3 * u, withAlpha(theme.text, 0.16));
    fillRR(ctx, cx - railW / 2, railY - 3 * u, Math.max(6 * u, railW * prog), 6 * u, 3 * u, theme.accent);
    ctx.restore();
  },
});
