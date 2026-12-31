import { clamp01, ease } from "../../../engine/easing";
import { drawParagraph, drawPhotoCover, drawText, fillRR, roundRectPath, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { trackStep } from "../../_shared/collage-motion";

export const collageCardStack: TemplateDef = defineTemplate({
  id: "card-stack",
  omitFields: ["color"],
  name: "Card stacks",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "Photo card stack: front card slides out, back card moves up to front with caption per card. Set hold, swipe speed, radius, and title. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["gap", "photoStagger"]),
    {
      key: "captions",
      label: "Caption per card (one per line)",
      type: "textarea",
      group: "Content",
      placeholder: "Morning at the beach\\nWarm afternoon",
      help: "1st row for 1st card, and so on.",
    },
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Stacks of stories" },
    { key: "hold", label: "Hold per card (sec)", type: "slider", group: "Motion", min: 0.4, max: 3, step: 0.05 },
    { key: "transDur", label: "Shear speed (sec)", type: "slider", group: "Motion", min: 0.2, max: 1, step: 0.05 },
    { key: "showDots", label: "Point indicator", type: "boolean", group: "Style" },
    { key: "showCounter", label: "Card counter", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 28,
    gap: 16,
    hold: 0.85,
    transDur: 0.45,
    title: "Stacks of stories",
    captions: "Morning on the beach\\nWarm afternoon\\nNight full of stars\\nFavorite coffee\\nWeekend trip",
    showDots: true,
    showCounter: true,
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
    const hold = Math.max(0.05, num(params, "hold", 0.85));
    const trans = Math.max(0.05, num(params, "transDur", 0.45));
    const title = str(params, "title", "").trim();
    const showDots = bool(params, "showDots", true);
    const showCounter = bool(params, "showCounter", true);
    const showBorder = bool(params, "border", false);
    const radius = Math.max(0, num(params, "radius", 28)) * u;
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;
    const captions = str(params, "captions", "")
      .split("\n")
      .map((s) => s.trim());

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
    const titleBand = title ? titleSize * 1.4 : 0;
    const dotsBand = showDots && n > 1 ? Math.min(44 * u, area.h * 0.07) : 0;
    const stage = {
      x: area.x,
      y: area.y + titleBand,
      w: area.w,
      h: area.h - titleBand - dotsBand,
    };

    // Portrait-ish card sized to fit both landscape and vertical formats.
    const maxW = Math.min(stage.w * (stage.w < stage.h ? 0.7 : 0.4), stage.h * (stage.w < stage.h ? 0.68 : 0.8));
    const cardW = Math.max(120, maxW);
    const cardH = Math.min(stage.h * 0.86, cardW * 1.24);
    const drawW = cardH / 1.24;
    const cx = stage.x + stage.w / 2;
    const cy = stage.y + stage.h * 0.53;
    void cardW;

    const track = trackStep(local, n, hold, trans);
    const rise = track.p < 1 ? ease("expo-out", track.p) : 0;
    const active = track.p >= 0.5 ? track.to : track.from;

    const drawCard = (idx: number, depth: number, leaving: number | null) => {
      const photo = photos[idx];
      if (!photo) return;
      // Back cards fan out behind the front one (alternating sideways + tilt) so the pile reads as a stack.
      const behind = Math.max(0, depth);
      const side = idx % 2 === 0 ? 1 : -1;
      let x = cx + side * behind * drawW * 0.028;
      let y = cy - behind * cardH * 0.052;
      let rot = side * 0.042 * behind;
      let scale = 1 - 0.055 * behind;
      let alpha = 1 - 0.12 * behind;
      const isTop = leaving !== null || depth <= 0.015;
      if (leaving !== null) {
        const sw = ease("ease-in", leaving);
        x = cx + sw * drawW * 1.42;
        y = cy + sw * cardH * 0.05;
        rot = sw * 0.3;
        scale = 1;
        alpha = 1 - clamp01((leaving - 0.72) / 0.28);
      }
      if (alpha <= 0.01) return;

      ctx.save();
      ctx.globalAlpha *= clamp01(alpha);
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(scale, scale);

      // Layered shadow beneath the card.
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = Math.max(10, (isTop ? 46 : 26 - depth * 4) * u);
      ctx.shadowOffsetY = Math.max(4, (isTop ? 22 : 14) * u);
      fillRR(ctx, -drawW / 2, -cardH / 2, drawW, cardH, radius, "#101218");
      ctx.restore();

      drawPhotoCover(ctx, assets.getImage(photo.src), -drawW / 2, -cardH / 2, drawW, cardH, {
        zoom: (photo.zoom ?? 1) * (isTop ? 1 + 0.05 * kb : 1),
        panX: photo.panX,
        panY: photo.panY,
        radius,
      });

      const cap = captions[idx] ?? "";
      const capAlpha = leaving !== null || depth <= 0.015 ? 1 : clamp01((0.6 - depth) / 0.45);
      if (cap && capAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha *= capAlpha;
        roundRectPath(ctx, -drawW / 2, -cardH / 2, drawW, cardH, radius);
        ctx.clip();
        const scrim = ctx.createLinearGradient(0, cardH * 0.08, 0, cardH / 2);
        scrim.addColorStop(0, "rgba(0,0,0,0)");
        scrim.addColorStop(1, "rgba(0,0,0,0.68)");
        ctx.fillStyle = scrim;
        ctx.fillRect(-drawW / 2, cardH * 0.08, drawW, cardH * 0.42);
        const pad = Math.max(18 * u, drawW * 0.075);
        const capSize = Math.min(38 * u * fs, drawW * 0.1);
        const lh = capSize * 1.2;
        drawParagraph(ctx, cap, -drawW / 2 + pad, cardH / 2 - pad - lh * 2 + capSize * 0.2, {
          size: capSize,
          weight: 650,
          color: "#ffffff",
          maxWidth: drawW - pad * 2,
          lineHeight: lh,
          maxLines: 2,
          shadow: { color: "rgba(0,0,0,0.45)", blur: 12 * u, y: 2 * u },
        });
        ctx.restore();
      }

      // Depth shade and rim light.
      if (depth > 0.02 && leaving === null) {
        ctx.save();
        roundRectPath(ctx, -drawW / 2, -cardH / 2, drawW, cardH, radius);
        ctx.clip();
        ctx.fillStyle = `rgba(8,10,16,${clamp01(depth * 0.18)})`;
        ctx.fillRect(-drawW / 2, -cardH / 2, drawW, cardH);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha *= isTop ? 1 : 0.55;
      strokeRR(ctx, -drawW / 2, -cardH / 2, drawW, cardH, radius, withAlpha("#ffffff", 0.34), Math.max(1, 1.6 * u));
      ctx.restore();

      // Optional crisp white gallery frame inside the card.
      if (showBorder) {
        const inset = Math.max(4 * u, Math.min(drawW, cardH) * 0.032);
        strokeRR(
          ctx,
          -drawW / 2 + inset,
          -cardH / 2 + inset,
          drawW - inset * 2,
          cardH - inset * 2,
          Math.max(0, radius - inset * 0.5),
          "rgba(255,255,255,0.92)",
          Math.max(2, 4.5 * u),
        );
      }

      // Card counter pill on the settled front card.
      if (showCounter && leaving === null && depth <= 0.015) {
        const pillW = Math.max(64 * u, drawW * 0.22);
        const pillH = Math.max(24 * u, 36 * u);
        const px = drawW / 2 - pillW - drawW * 0.05;
        const py = -cardH / 2 + drawW * 0.05;
        ctx.save();
        ctx.globalAlpha *= 0.9;
        fillRR(ctx, px, py, pillW, pillH, pillH / 2, "rgba(0,0,0,0.46)");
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
    };

    // Back cards first (farthest depth), then the incoming card rises into place.
    for (let k = 3; k >= 1; k--) {
      const idx = track.to + k;
      if (idx >= n) continue;
      const depth = k - rise;
      if (depth < -0.05) continue;
      drawCard(idx, depth, null);
    }
    if (track.p >= 1) {
      drawCard(track.to, 0, null);
    } else {
      drawCard(track.from, 0, track.p);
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
      drawText(ctx, `${String(active + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`, area.x + area.w, midY + 1 * u, {
        size: Math.min(24 * u * fs, titleSize * 0.46),
        weight: 600,
        color: withAlpha(theme.text, 0.5),
        align: "right",
        baseline: "middle",
      });
    }

    if (showDots && n > 1) {
      const dotY = area.y + area.h - Math.min(16 * u, dotsBand * 0.42);
      const gap = Math.min(24 * u, (area.w * 0.6) / Math.max(1, n));
      const totalW = (n - 1) * gap;
      for (let i = 0; i < n; i++) {
        const x = cx - totalW / 2 + i * gap;
        if (i === active) {
          fillRR(ctx, x - gap * 0.55, dotY - 4 * u, gap * 1.1, 8 * u, 4 * u, theme.accent);
        } else {
          ctx.fillStyle = withAlpha(theme.text, 0.3);
          ctx.beginPath();
          ctx.arc(x, dotY, Math.max(2.5 * u, 4 * u), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  },
});
