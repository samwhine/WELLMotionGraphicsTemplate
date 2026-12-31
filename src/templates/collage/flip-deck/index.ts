import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, roundRectPath, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { flipAngle, flipScaleX, trackStep } from "../../_shared/collage-motion";

export const collageFlipDeck: TemplateDef = defineTemplate({
  id: "flip-deck",
  omitFields: ["color"],
  name: "Flip decks",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "The photo card rotates in 3D around a vertical axis to reveal the next photo in the stack. Set hold, flip speed, radius, and title. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["gap", "photoStagger"]),
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Memory card" },
    { key: "hold", label: "Hold per card (sec)", type: "slider", group: "Motion", min: 0.4, max: 3, step: 0.05 },
    { key: "transDur", label: "Flip speed (sec)", type: "slider", group: "Motion", min: 0.25, max: 1.2, step: 0.05 },
    { key: "showDots", label: "Point indicator", type: "boolean", group: "Style" },
    { key: "showCounter", label: "Card counter", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 26,
    gap: 16,
    hold: 0.95,
    transDur: 0.6,
    title: "Memory card",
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
    const hold = Math.max(0.05, num(params, "hold", 0.95));
    const trans = Math.max(0.05, num(params, "transDur", 0.6));
    const title = str(params, "title", "").trim();
    const showDots = bool(params, "showDots", true);
    const showCounter = bool(params, "showCounter", true);
    const showBorder = bool(params, "border", false);
    const radius = Math.max(0, num(params, "radius", 26)) * u;
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
    const titleBand = title ? titleSize * 1.45 : 0;
    const dotsBand = showDots && n > 1 ? Math.min(44 * u, area.h * 0.07) : 0;
    const stage = { x: area.x, y: area.y + titleBand, w: area.w, h: area.h - titleBand - dotsBand };

    const landscape = stage.w >= stage.h * 1.15;
    const cardW = Math.min(stage.h * 0.86 * 0.8, stage.w * (landscape ? 0.44 : 0.72));
    const cardH = cardW / 0.8;
    const cx = stage.x + stage.w / 2;
    const cy = stage.y + stage.h * 0.5;

    const track = trackStep(local, n, hold, trans);
    const active = track.p >= 0.5 ? track.to : track.from;

    // Curved stage glow behind the deck.
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(cardW, cardH) * 0.95);
    glow.addColorStop(0, withAlpha(theme.accent, theme.dark ? 0.22 : 0.14));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.save();
    ctx.fillStyle = glow;
    ctx.fillRect(stage.x, stage.y, stage.w, stage.h);
    ctx.restore();

    // Deck cards peeking out behind the front card.
    const deck: { rot: number; dx: number; dy: number; alpha: number }[] = [
      { rot: -0.075, dx: -0.05, dy: 0.02, alpha: 0.55 },
      { rot: 0.055, dx: 0.045, dy: 0.012, alpha: 0.75 },
      { rot: -0.022, dx: -0.018, dy: 0.005, alpha: 0.9 },
    ];
    for (const d of deck) {
      ctx.save();
      ctx.globalAlpha *= d.alpha;
      ctx.translate(cx + d.dx * cardW, cy + d.dy * cardH);
      ctx.rotate(d.rot);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = 26 * u;
      ctx.shadowOffsetY = 12 * u;
      fillRR(ctx, -cardW / 2, -cardH / 2, cardW, cardH, radius + 4 * u, theme.dark ? "#1a1d27" : "#e9e7e2");
      ctx.restore();
      strokeRR(
        ctx,
        -cardW / 2,
        -cardH / 2,
        cardW,
        cardH,
        radius + 4 * u,
        withAlpha(theme.accent, 0.28),
        Math.max(1, 2 * u),
      );
      ctx.restore();
    }

    const drawFace = (idx: number, scaleX: number, shade: number, lift: number) => {
      const photo = photos[idx];
      if (!photo) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scaleX, 1);
      // Shadow grows softer while the card lifts mid-flip.
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = (40 + lift * 28) * u;
      ctx.shadowOffsetY = (20 + lift * 10) * u;
      fillRR(ctx, -cardW / 2, -cardH / 2, cardW, cardH, radius, theme.dark ? "#11131a" : "#f4f2ee");
      ctx.restore();

      drawPhotoCover(ctx, assets.getImage(photo.src), -cardW / 2, -cardH / 2, cardW, cardH, {
        zoom: (photo.zoom ?? 1) * (1 + 0.045 * kb),
        panX: photo.panX,
        panY: photo.panY,
        radius,
      });

      if (shade > 0.005) {
        ctx.save();
        roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, radius);
        ctx.clip();
        ctx.fillStyle = `rgba(6,8,14,${clamp01(shade)})`;
        ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        // Glossy highlight sweeping across the turning card.
        const gloss = ctx.createLinearGradient(-cardW / 2, 0, cardW / 2, 0);
        gloss.addColorStop(0, `rgba(255,255,255,${clamp01(shade) * 0.22})`);
        gloss.addColorStop(0.5, "rgba(255,255,255,0)");
        gloss.addColorStop(1, `rgba(255,255,255,${clamp01(shade) * 0.12})`);
        ctx.fillStyle = gloss;
        ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        ctx.restore();
      }

      ctx.save();
      roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, radius);
      ctx.strokeStyle = withAlpha("#ffffff", 0.38);
      ctx.lineWidth = Math.max(1, 1.8 * u);
      ctx.stroke();
      ctx.restore();

      // Optional crisp white gallery frame.
      if (showBorder) {
        const inset = Math.max(3 * u, Math.min(cardW, cardH) * 0.035);
        strokeRR(
          ctx,
          -cardW / 2 + inset,
          -cardH / 2 + inset,
          cardW - inset * 2,
          cardH - inset * 2,
          Math.max(0, radius - inset * 0.6),
          "rgba(255,255,255,0.92)",
          Math.max(2, 5 * u),
        );
      }

      // Card number badge on the top card when settled.
      if (showCounter && lift <= 0.001) {
        const pillW = Math.max(64 * u, cardW * 0.24);
        const pillH = Math.max(26 * u, 38 * u * fs);
        const px = -cardW / 2 + cardW * 0.055;
        const py = -cardH / 2 + cardW * 0.055;
        fillRR(ctx, px, py, pillW, pillH, pillH / 2, "rgba(0,0,0,0.46)");
        drawText(ctx, `${idx + 1}/${n}`, px + pillW / 2, py + pillH / 2 + 0.5 * u, {
          size: pillH * 0.5,
          weight: 650,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
        });
      }
      ctx.restore();
    };

    if (track.from === track.to || track.p >= 0.999) {
      drawFace(track.to, 1, 0, 0);
    } else {
      const angle = flipAngle(track.p);
      const sx = flipScaleX(angle);
      const lift = Math.sin(angle);
      if (track.p < 0.5) {
        drawFace(track.from, sx, lift * 0.34, lift);
      } else {
        drawFace(track.to, sx, lift * 0.34, lift);
      }
    }

    if (title) {
      const midY = area.y + titleSize * 0.56;
      fillRR(ctx, area.x, midY - titleSize * 0.36, Math.max(4 * u, titleSize * 0.08), titleSize * 0.72, 3 * u, theme.accent);
      drawText(ctx, title, area.x + 20 * u + titleSize * 0.08, midY, {
        size: titleSize,
        weight: 750,
        color: theme.text,
        baseline: "middle",
        maxWidth: Math.max(40, area.w - 150 * u),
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
