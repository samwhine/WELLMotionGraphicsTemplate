import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageLoopMarquee: TemplateDef = defineTemplate({
  id: "loop-marquee",
  omitFields: ["color", "fontSize"],
  name: "Loop marquee",
  category: "collage",
  categoryLabel: "Foto: kolase",
  description: "Baris foto berjalan tanpa henti (1–3 baris, maks. 20 foto) untuk loop mulus.",
  minPhotos: 1,
  maxPhotos: 20,
  schema: [
    ...photoFields(20, 1, false, ["kenBurns", "photoStagger"]),
    { key: "title", label: "Judul (opsional)", type: "text", group: "Konten", placeholder: "Momen" },
    { key: "rows", label: "Jumlah baris", type: "select", group: "Gaya", options: [{ value: "1", label: "1 baris" }, { value: "2", label: "2 baris" }, { value: "3", label: "3 baris" }] },
    { key: "speed", label: "Kecepatan jalan", type: "slider", group: "Gerak", min: 20, max: 240, step: 5 },
    { key: "rowGap", label: "Jarak antar baris", type: "slider", group: "Gaya", min: 8, max: 64, step: 2 },
    { key: "alternate", label: "Arah bergantian", type: "boolean", group: "Gaya" },
  ],
  defaults: photoBaseDefaults(8, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    radius: 24,
    gap: 16,
    rowGap: 20,
    rows: "2",
    speed: 90,
    alternate: true,
    title: "",
    kenBurns: false,
    photoTransition: "zoom",
    spring: "lembut",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 20);
    const n = photos.length;
    if (n === 0) return;
    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const rows = Math.max(1, Math.min(3, parseInt(str(params, "rows", "2"), 10) || 2));
    const speed = Math.max(10, num(params, "speed", 90)) * u;
    const gap = num(params, "gap", 16) * u;
    const rowGap = num(params, "rowGap", 20) * u;
    const radius = num(params, "radius", 24) * u;
    const alternate = bool(params, "alternate", true);
    const title = str(params, "title", "");
    const fs = num(params, "fontSize", 100) / 100;

    // Gentle entrance so the loop fades/scales in without disturbing the seamless motion.
    const entry = clamp01(local / Math.max(0.25, Math.min(0.7, timing.avail * 0.25)));
    const entryEase = 1 - Math.pow(1 - entry, 3);

    const contentH = safe.h * 0.94;
    const titleH = title ? Math.min(120 * u * fs, contentH * 0.16) : 0;
    const rowsAreaH = contentH - titleH;
    const rowH = (rowsAreaH - rowGap * (rows - 1)) / rows;
    const tileW = rowH * 0.78;

    if (title) {
      drawText(ctx, title, safe.x + safe.w / 2, safe.y + titleH * 0.5, {
        size: Math.min(58 * u * fs, titleH * 0.62),
        weight: 700,
        color: theme.text,
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.84,
        alpha: entryEase,
      });
    }

    // Evenly distribute photos across rows, in order, so every row can hold at least one.
    const perRow = Math.ceil(n / rows);
    const period = perRow * (tileW + gap);

    ctx.save();
    ctx.translate(safe.x + safe.w / 2, safe.y + safe.h / 2);
    ctx.scale(0.94 + 0.06 * entryEase, 0.94 + 0.06 * entryEase);
    ctx.translate(-(safe.x + safe.w / 2), -(safe.y + safe.h / 2));
    ctx.globalAlpha *= entryEase;

    const clipX = safe.x + safe.w * 0.015;
    const clipW = safe.w * 0.97;

    for (let row = 0; row < rows; row++) {
      const rowPhotos: number[] = [];
      for (let k = 0; k < perRow; k++) {
        const idx = (row * perRow + k) % n;
        rowPhotos.push(idx);
      }
      const y = safe.y + titleH + row * (rowH + rowGap) + (safe.h - contentH) / 2;
      const dir = alternate && row % 2 === 1 ? -1 : 1;
      const phase = (local * speed * dir + row * (tileW + gap) * 0.6) % period;
      const startX = clipX - tileW - gap - (phase < 0 ? phase + period : phase) + (row % 2 === 0 ? 0 : -period * 0.25);

      ctx.save();
      // Rounded-ish center window fade: clip the row to the content width.
      ctx.beginPath();
      ctx.rect(clipX, y - 8 * u, clipW, rowH + 16 * u);
      ctx.clip();

      for (let baseX = startX; baseX < clipX + clipW + tileW; baseX += period) {
        for (let k = 0; k < perRow; k++) {
          const x = baseX + k * (tileW + gap);
          if (x > clipX + clipW + 4 || x + tileW < clipX - 4) continue;
          const photo = photos[rowPhotos[k]];
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.28)";
          ctx.shadowBlur = 24 * u;
          ctx.shadowOffsetY = 10 * u;
          drawPhotoCover(ctx, assets.getImage(photo.src), x, y, tileW, rowH, {
            zoom: photo.zoom,
            panX: photo.panX,
            panY: photo.panY,
            radius,
          });
          ctx.restore();
          // Thin glass edge
          ctx.strokeStyle = withAlpha("#ffffff", theme.mode === "light" ? 0.65 : 0.22);
          ctx.lineWidth = Math.max(1, 1.6 * u);
          ctx.beginPath();
          const r = Math.min(radius, tileW / 2, rowH / 2);
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + tileW, y, x + tileW, y + rowH, r);
          ctx.arcTo(x + tileW, y + rowH, x, y + rowH, r);
          ctx.arcTo(x, y + rowH, x, y, r);
          ctx.arcTo(x, y, x + tileW, y, r);
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  },
});
