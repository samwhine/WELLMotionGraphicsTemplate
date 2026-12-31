import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawPhotoCover, drawText, roundRectPath, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { editorialLayout } from "../../_shared/collage-motion";

export const collageEditorial: TemplateDef = defineTemplate({
  id: "editorial-collage",
  omitFields: ["color"],
  name: "Kolase editorial",
  category: "collage",
  categoryLabel: "Foto: kolase",
  description:
    "Satu foto besar dengan judul dan subjudul di atasnya, ditemani 2–4 foto kecil miring yang muncul bergantian. Atur kemiringan dan jeda. 3–5 foto.",
  minPhotos: 3,
  maxPhotos: 5,
  schema: [
    ...photoFields(5, 3, false),
    { key: "title", label: "Judul", type: "text", group: "Konten", placeholder: "Sorotan" },
    { key: "subtitle", label: "Subjudul (opsional)", type: "text", group: "Konten", placeholder: "Kumpulan momen pilihan" },
    { key: "tilt", label: "Kemiringan foto kecil (°)", type: "slider", group: "Gaya", min: 0, max: 10, step: 0.5 },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 18,
    gap: 16,
    photoStagger: 0.1,
    tilt: 4,
    title: "Sorotan",
    subtitle: "Kumpulan momen pilihan",
    kenBurns: true,
    spring: "lembut",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 5);
    const n = photos.length;
    if (n === 0) return;

    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const tilt = num(params, "tilt", 4);
    const gap = Math.max(0, num(params, "gap", 16)) * u;
    const radius = Math.max(0, num(params, "radius", 18)) * u;
    const stagger = Math.max(0.06, num(params, "photoStagger", 0.1)) * 1.1;
    const preset = str(params, "spring", "lembut");
    const title = str(params, "title", "").trim();
    const subtitle = str(params, "subtitle", "").trim();
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const layout = editorialLayout(n, area.x, area.y, area.w, area.h, tilt, gap);

    // Big feature photo + magazine-style headline overlay.
    const big = layout.big;
    const bigPhoto = photos[0];
    const bcx = big.rect.x + big.rect.w / 2;
    const bcy = big.rect.y + big.rect.h / 2;
    ctx.save();
    ctx.translate(bcx, bcy);
    ctx.rotate(big.angle);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 42 * u;
    ctx.shadowOffsetY = 20 * u;
    ctx.fillStyle = theme.dark ? "#11141c" : "#ece9e3";
    roundRectPath(ctx, -big.rect.w / 2, -big.rect.h / 2, big.rect.w, big.rect.h, radius);
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, -big.rect.w / 2, -big.rect.h / 2, big.rect.w, big.rect.h, radius);
    ctx.clip();
    drawPhotoCover(ctx, assets.getImage(bigPhoto.src), -big.rect.w / 2, -big.rect.h / 2, big.rect.w, big.rect.h, {
      zoom: (bigPhoto.zoom ?? 1) * (1 + 0.075 * kb),
      panX: bigPhoto.panX,
      panY: bigPhoto.panY,
      radius: 0,
    });

    const bw = big.rect.w;
    const bh = big.rect.h;
    const pad = Math.min(52 * u, bw * 0.06);
    const titleSize = Math.min(76 * u * fs, bw * 0.115, bh * 0.15);
    const subSize = titleSize * 0.36;
    const hasHead = Boolean(title || subtitle);
    if (hasHead) {
      const scrim = ctx.createLinearGradient(0, bh * 0.36, 0, bh / 2);
      scrim.addColorStop(0, "rgba(0,0,0,0)");
      scrim.addColorStop(0.55, `rgba(0,0,0,${0.42 + 0.12 * kb})`);
      scrim.addColorStop(1, `rgba(0,0,0,${0.74 + 0.08 * kb})`);
      ctx.fillStyle = scrim;
      ctx.fillRect(-bw / 2, bh * 0.36, bw, bh * 0.64);
    }
    const headIn = springProgress(local, 0.05, preset, 0.9);
    if (title) {
      drawText(ctx, title, -bw / 2 + pad, bh / 2 - pad - (subtitle ? subSize * 1.9 : 0), {
        size: titleSize,
        weight: 800,
        color: "#ffffff",
        baseline: "alphabetic",
        maxWidth: bw - pad * 2,
        alpha: clamp01(0.35 + 0.65 * headIn),
        shadow: { color: "rgba(0,0,0,0.45)", blur: 14 * u, y: 3 * u },
      });
    }
    if (subtitle) {
      const maxW = bw - pad * 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(0.25 + 0.75 * headIn);
      drawParagraph(ctx, subtitle, -bw / 2 + pad, bh / 2 - pad - subSize * 0.9, {
        size: subSize,
        weight: 550,
        color: "rgba(255,255,255,0.9)",
        maxWidth: maxW,
        lineHeight: subSize * 1.25,
        maxLines: 2,
      });
      ctx.restore();
    }
    ctx.restore();
    strokeRR(ctx, -bw / 2, -bh / 2, bw, bh, radius, withAlpha("#ffffff", 0.35), Math.max(1, 1.6 * u));
    ctx.restore();

    // Small tilted photos pop in one after another with a spring.
    for (let i = 0; i < layout.small.length; i++) {
      const photo = photos[i + 1];
      if (!photo) continue;
      const cell = layout.small[i];
      const delay = 0.12 + i * stagger;
      const p = springProgress(local, delay, preset, 1.05);
      if (p <= 0.001) continue;
      const alpha = clamp01(p * 2.4);
      const enter = 1 - clamp01(p);
      const scx = cell.rect.x + cell.rect.w / 2;
      const scy = cell.rect.y + cell.rect.h / 2 + enter * 40 * u + Math.sin(local * 0.8 + i * 1.3) * 2.5 * u * (1 - enter);
      const wobble = Math.sin(local * 0.65 + i * 1.1) * 0.012 + enter * (i % 2 === 0 ? -0.16 : 0.16);
      const scale = (0.86 + 0.14 * p) * (1 - enter * 0.06);

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(scx, scy);
      ctx.rotate(cell.angle + wobble);
      ctx.scale(scale, scale);

      const w = cell.rect.w;
      const h = cell.rect.h;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 28 * u;
      ctx.shadowOffsetY = 12 * u;
      ctx.fillStyle = theme.dark ? "#131722" : "#f5f2ec";
      roundRectPath(ctx, -w / 2, -h / 2, w, h, radius);
      ctx.fill();
      ctx.restore();

      drawPhotoCover(ctx, assets.getImage(photo.src), -w / 2, -h / 2, w, h, {
        zoom: (photo.zoom ?? 1) * (1 + 0.05 * kb),
        panX: photo.panX,
        panY: photo.panY,
        radius: Math.min(radius, Math.min(w, h) / 2),
      });

      strokeRR(ctx, -w / 2, -h / 2, w, h, radius, withAlpha("#ffffff", 0.6), Math.max(1.5, 3 * u));
      ctx.restore();
    }
  },
});
