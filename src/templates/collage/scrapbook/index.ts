import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawPhotoCover, drawText, fillRR, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { scrapbookMetrics, scrapbookPlacements } from "../../_shared/collage-motion";

export const collageScrapbook: TemplateDef = defineTemplate({
  id: "scrapbook",
  omitFields: ["color"],
  name: "Scrapbooks",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "Tilted Polaroids are stacked on grainy paper, complete with washi tape, handwritten captions, titles, and stickers. 2–6 photos.",
  minPhotos: 2,
  maxPhotos: 6,
  schema: [
    ...photoFields(6, 2, false, ["gap"]),
    { key: "title", label: "Title", type: "text", group: "Content", placeholder: "Our diary" },
    { key: "captions", label: "Caption per polaroid (one per line)", type: "textarea", group: "Content", placeholder: "Morning at the beach\\nFavorite coffee" },
    { key: "sticker", label: "Stickers (emoji/short text)", type: "text", group: "Content", placeholder: "✨" },
    { key: "showTape", label: "Washi tape", type: "boolean", group: "Style" },
    { key: "paperDots", label: "Paper dot pattern", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 12,
    gap: 14,
    photoStagger: 0.11,
    title: "Our diary",
    captions: "Morning on the beach\\nWarm afternoon\\nNight full of stars\\nFavorite coffee\\nWeekend trip",
    sticker: "✨",
    showTape: true,
    paperDots: true,
    kenBurns: true,
    spring: "memantul",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 6);
    const n = photos.length;
    if (n === 0) return;

    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const stagger = Math.max(0.08, num(params, "photoStagger", 0.11)) * 1.1;
    const preset = str(params, "spring", "memantul");
    const radius = Math.max(0, Math.min(40, num(params, "radius", 12))) * u;
    const title = str(params, "title", "").trim();
    const sticker = str(params, "sticker", "").trim();
    const showTape = bool(params, "showTape", true);
    const paperDots = bool(params, "paperDots", true);
    const captions = str(params, "captions", "")
      .split("\n")
      .map((s) => s.trim());
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(66 * u * fs, area.h * 0.1, area.w * 0.085);
    const headBand = title ? titleSize * 1.45 : 0;

    // Scrapbook paper dots.
    if (paperDots) {
      ctx.save();
      ctx.fillStyle = withAlpha(theme.text, theme.dark ? 0.07 : 0.08);
      const step = Math.max(34 * u, 46 * u);
      for (let y = area.y + step * 0.6; y < area.y + area.h; y += step) {
        for (let x = area.x + ((Math.round((y - area.y) / step) % 2) * step) / 2; x < area.x + area.w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1.5, 2.4 * u), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const cardArea = { x: area.x, y: area.y + headBand, w: area.w, h: area.h - headBand };
    const {
      cardW: baseW,
      cardH,
      pad,
      captionH: capH,
      photoH,
    } = scrapbookMetrics(cardArea.w, cardArea.h);
    const paper = theme.dark ? "#f6f3ec" : "#ffffff";
    const ink = "#2a2a2e";
    const placements = scrapbookPlacements(n, { w: cardArea.w, h: cardArea.h });

    for (let i = 0; i < n; i++) {
      const photo = photos[i];
      const pl = placements[i];
      if (!photo || !pl) continue;
      const delay = 0.08 + i * stagger;
      const p = springProgress(local, delay, preset, 1.05);
      if (p <= 0.001) continue;
      const alpha = clamp01(p * 2.4);
      const settle = clamp01(p);
      const drop = (1 - settle) * cardArea.h * 0.3;
      const floatY = Math.sin(local * 0.7 + i * 1.7) * 2.5 * u * settle;
      const wobble = Math.sin(local * 0.55 + i * 1.15) * 0.01 * settle;
      const rot = pl.angle + wobble + (1 - settle) * (i % 2 === 0 ? -0.3 : 0.3);
      const scale = pl.scale * (0.72 + 0.28 * p);
      const x = cardArea.x + cardArea.w * pl.x;
      const y = cardArea.y + cardArea.h * pl.y + drop + floatY;

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(scale, scale);

      const cw = baseW;
      const ch = cardH;
      const cardR = Math.min(radius, baseW * 0.12);

      // Paper with soft drop shadow.
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = (26 + i * 3) * u;
      ctx.shadowOffsetY = 14 * u;
      fillRR(ctx, -cw / 2, -ch / 2, cw, ch, cardR, paper);
      ctx.restore();
      fillRR(ctx, -cw / 2, -ch / 2, cw, ch, cardR, paper);
      ctx.strokeStyle = "rgba(0,0,0,0.08)";
      ctx.lineWidth = Math.max(1, 1.2 * u);
      roundRectPath(ctx, -cw / 2 + 0.5, -ch / 2 + 0.5, cw - 1, ch - 1, cardR);
      ctx.stroke();

      // Photo window.
      const pw = cw - pad * 2;
      const ph = photoH;
      const px = -cw / 2 + pad;
      const py = -ch / 2 + pad;
      drawPhotoCover(ctx, assets.getImage(photo.src), px, py, pw, ph, {
        zoom: (photo.zoom ?? 1) * (1 + 0.06 * kb),
        panX: photo.panX,
        panY: photo.panY,
        radius: Math.min(cardR, 2 * u),
      });
      ctx.strokeStyle = "rgba(0,0,0,0.08)";
      ctx.lineWidth = Math.max(1, 1.2 * u);
      roundRectPath(ctx, px, py, pw, ph, Math.min(cardR, 2 * u));
      ctx.stroke();

      // Caption strip under the photo.
      const cap = captions[i] || `Photo ${i + 1}`;
      const capSize = Math.max(12 * u, cw * 0.068 * Math.min(1.15, fs));
      const capTop = -ch / 2 + pad + ph;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-cw / 2 + pad * 0.7, capTop + 2 * u, cw - pad * 1.4, capH - 4 * u);
      ctx.clip();
      drawParagraph(ctx, cap, 0, capTop + capH * 0.34, {
        size: capSize,
        weight: 600,
        color: ink,
        align: "center",
        maxWidth: cw - pad * 2.2,
        lineHeight: capSize * 1.16,
        maxLines: 2,
      });
      ctx.restore();

      // Washi tape across the top edge, alternating angle per card.
      if (showTape) {
        const tapeW = cw * 0.36;
        const tapeH = Math.max(12 * u, cw * 0.1);
        ctx.save();
        ctx.translate((i % 2 === 0 ? -1 : 1) * cw * 0.04, -ch / 2 + pad * 0.4);
        ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.16);
        ctx.globalAlpha *= 0.78;
        fillRR(ctx, -tapeW / 2, -tapeH / 2, tapeW, tapeH, 2 * u, "#e8cf9c");
        ctx.globalAlpha *= 0.55;
        ctx.fillStyle = "#f7e9c8";
        const stripe = tapeH * 0.22;
        for (let sx = -tapeW / 2 + tapeH * 0.5; sx < tapeW / 2 - tapeH * 0.3; sx += tapeH * 0.62) {
          ctx.fillRect(sx, -tapeH / 2 + 1.5 * u, stripe, tapeH - 3 * u);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    if (title) {
      const midY = area.y + titleSize * 0.56;
      // Marker underline swipe behind the title.
      const underlineY = midY + titleSize * 0.42;
      fillRR(ctx, area.x - 2 * u, underlineY, Math.min(area.w * 0.6, titleSize * 8.2), titleSize * 0.26, titleSize * 0.13, withAlpha(theme.accent, 0.28));
      drawText(ctx, title, area.x + 4 * u, midY, {
        size: titleSize,
        weight: 800,
        color: theme.text,
        baseline: "middle",
        maxWidth: Math.max(40, area.w - (sticker ? 220 * u : 40 * u)),
      });
    }

    // Rotated sticker badge in the top-right corner.
    if (sticker) {
      const sx = area.x + area.w - 46 * u;
      const sy = area.y + (headBand > 0 ? headBand * 0.5 : 46 * u);
      const size = Math.min(titleSize * 1.35, 84 * u * fs, 110 * u);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.18 + Math.sin(local * 1.6) * 0.03);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 16 * u;
      ctx.shadowOffsetY = 6 * u;
      ctx.fillStyle = withAlpha(theme.surfaceSolid, 0.92);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = withAlpha(theme.accent, 0.5);
      ctx.lineWidth = Math.max(1.5, 2.4 * u);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      // System color-emoji fonts first: the bundled Noto Color Emoji subset renders blank in Chromium canvas.
      drawText(ctx, sticker, 0, size * 0.06, {
        size,
        weight: 700,
        color: theme.text,
        align: "center",
        baseline: "middle",
        maxWidth: size * 1.4,
        font: '"Inter Variable", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif',
      });
      ctx.restore();
    }
  },
});
