import { clamp01, ease } from "../../../engine/easing";
import { drawParagraph, drawPhotoCover, drawText, fillRR, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageSwipeCards: TemplateDef = defineTemplate({
  id: "swipe-cards",
  omitFields: ["color"],
  name: "Swipe cards",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Stacked cards are shifted one by one with a dot indicator. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["gap", "photoStagger"]),
    {
      key: "captions",
      label: "Caption per card (one per line)",
      type: "textarea",
      group: "Content",
      placeholder: "Morning\\nAfternoon\\nEvening",
    },
    { key: "interval", label: "Slide delay (sec)", type: "slider", group: "Motion", min: 0.6, max: 4, step: 0.05 },
    { key: "showDots", label: "Point indicator", type: "boolean", group: "Style" },
    { key: "showCount", label: "Card counter", type: "boolean", group: "Style" },
    { key: "captionScrim", label: "Caption gradient scrim", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    radius: 34,
    gap: 16,
    interval: 1.15,
    captions: "Morning on the beach\\nWarm afternoon\\nNight full of stars\\nFavorite coffee\\nWeekend trip",
    showDots: true,
    showCount: true,
    captionScrim: true,
    border: false,
    photoTransition: "zoom",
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
    const interval = Math.max(0.6, num(params, "interval", 1.15));
    const spring = str(params, "spring", "lembut");
    const fs = num(params, "fontSize", 100) / 100;
    const radius = num(params, "radius", 34) * u;
    const captions = str(params, "captions", "").split("\n").map((s) => s.trim());
    const showDots = bool(params, "showDots", true);
    const showCount = bool(params, "showCount", true);
    const captionScrim = bool(params, "captionScrim", true);
    const showBorder = bool(params, "border", false);
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;

    // Continuous wrapper; each step swipes one card away.
    const totalSteps = Math.max(1, Math.floor((timing.avail - 0.5) / interval));
    const rawStep = clamp01((local - 0.35) / Math.max(0.5, timing.avail - 0.6)) * totalSteps;
    const step = Math.floor(rawStep + 1e-6);
    const frac = clamp01(rawStep - step);
    const done = step >= n ? n : step;
    const swiped = ease("expo-out", clamp01(frac / 0.55));
    const active = Math.min(n - 1, done);

    const dotsH = showDots ? 54 * u : 0;
    const stageW = safe.w * 0.78;
    const stageH = safe.h * 0.74 - dotsH;
    const cardW = Math.min(stageW, stageH * 1.12, 860 * u);
    const cardH = cardW * 1.12;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + (safe.h - dotsH) * 0.5;
    const entry = springProgress(local, 0, spring, 0.9);

    // Draw back-to-front: incoming cards behind, current card on top.
    type Slot = { index: number; dx: number; rot: number; scale: number; alpha: number; isTop: boolean };
    const slots: Slot[] = [];
    for (let k = 3; k >= 0; k--) {
      const idx = done + k;
      if (idx >= n) continue;
      if (k === 0) {
        const leaving = done < n && frac > 0 ? swiped : 0;
        slots.push({
          index: idx,
          dx: -leaving * cardW * 1.25 - springProgress(local, 0, spring, 0.95) * -0 + (1 - clamp01(entry)) * cardW * 0.25,
          rot: -leaving * 0.34,
          scale: 1 - 0.03 * (1 - entry),
          alpha: 1 - clamp01((leaving - 0.65) / 0.35),
          isTop: true,
        });
      } else {
        const depth = k - (done < n ? swiped : 0);
        const d = Math.max(0, depth);
        slots.push({
          index: idx,
          dx: 0,
          rot: 0,
          scale: Math.max(0.7, 1 - 0.07 * d) * (k === 1 && frac > 0 ? 1 : 1),
          alpha: clamp01(1 - d * 0.22),
          isTop: false,
        });
      }
    }

    // Rotate + scale only the cards stacked beneath; top card handles its own swipe.
    slots.sort((a, b) => Number(a.isTop) - Number(b.isTop));

    for (const slot of slots) {
      const idx = slot.index;
      const photo = photos[idx];
      const cap = captions[idx] ?? "";
      const depthFromTop = idx - done;
      const stackedScale = depthFromTop <= 0 ? slot.scale : Math.max(0.72, 1 - 0.065 * (depthFromTop - (frac > 0 ? swiped : 0)));
      const stackedY = depthFromTop <= 0 ? 0 : 26 * u * Math.max(0, depthFromTop - (frac > 0 ? swiped : 0));
      const stackedRot = depthFromTop <= 0 ? slot.rot : (idx % 2 === 0 ? 0.025 : -0.02) * depthFromTop;

      ctx.save();
      ctx.globalAlpha *= clamp01(slot.alpha);
      ctx.translate(cx + slot.dx, cy + stackedY);
      ctx.rotate(stackedRot);
      ctx.scale(stackedScale, stackedScale);
      ctx.globalAlpha *= clamp01(entry * 2.2);

      // Shadow + card
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = slot.isTop ? 48 * u : 28 * u;
      ctx.shadowOffsetY = slot.isTop ? 26 * u : 14 * u;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      const rr = Math.min(radius, cardW / 2, cardH / 2);
      ctx.moveTo(-cardW / 2 + rr, -cardH / 2);
      ctx.arcTo(cardW / 2, -cardH / 2, cardW / 2, cardH / 2, rr);
      ctx.arcTo(cardW / 2, cardH / 2, -cardW / 2, cardH / 2, rr);
      ctx.arcTo(-cardW / 2, cardH / 2, -cardW / 2, -cardH / 2, rr);
      ctx.arcTo(-cardW / 2, -cardH / 2, cardW / 2, -cardH / 2, rr);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Photo covers the card with a bottom caption scrim.
      drawPhotoCover(ctx, assets.getImage(photo.src), -cardW / 2, -cardH / 2, cardW, cardH, {
        zoom: (photo.zoom ?? 1) * (slot.isTop ? 1 + 0.06 * kb : 1),
        panX: photo.panX,
        panY: photo.panY,
        radius,
      });
      if (cap) {
        ctx.save();
        ctx.beginPath();
        const rr2 = Math.min(radius, cardW / 2, cardH / 2);
        ctx.moveTo(-cardW / 2 + rr2, -cardH / 2);
        ctx.arcTo(cardW / 2, -cardH / 2, cardW / 2, cardH / 2, rr2);
        ctx.arcTo(cardW / 2, cardH / 2, -cardW / 2, cardH / 2, rr2);
        ctx.arcTo(-cardW / 2, cardH / 2, -cardW / 2, -cardH / 2, rr2);
        ctx.arcTo(-cardW / 2, -cardH / 2, cardW / 2, -cardH / 2, rr2);
        ctx.closePath();
        ctx.clip();
        if (captionScrim) {
          const scrim = ctx.createLinearGradient(0, cardH * 0.1, 0, cardH / 2);
          scrim.addColorStop(0, "rgba(0,0,0,0)");
          scrim.addColorStop(1, "rgba(0,0,0,0.62)");
          ctx.fillStyle = scrim;
          ctx.fillRect(-cardW / 2, cardH * 0.05, cardW, cardH * 0.45);
        }
        drawParagraph(ctx, cap, -cardW / 2 + 36 * u, cardH / 2 - 108 * u * fs, {
          size: Math.min(42 * u * fs, cardW * 0.075),
          weight: 650,
          color: "#ffffff",
          maxWidth: cardW - 120 * u,
          lineHeight: 48 * u * fs,
          maxLines: 2,
          shadow: { color: "rgba(0,0,0,0.45)", blur: 14 * u, y: 3 * u },
        });
        ctx.restore();
      }
      // Top card edge highlight
      if (slot.isTop) {
        ctx.strokeStyle = withAlpha("#ffffff", 0.35);
        ctx.lineWidth = Math.max(1.2, 2 * u);
        ctx.beginPath();
        const rr3 = Math.min(radius, cardW / 2, cardH / 2);
        ctx.moveTo(-cardW / 2 + rr3, -cardH / 2);
        ctx.arcTo(cardW / 2, -cardH / 2, cardW / 2, cardH / 2, rr3);
        ctx.arcTo(cardW / 2, cardH / 2, -cardW / 2, cardH / 2, rr3);
        ctx.arcTo(-cardW / 2, cardH / 2, -cardW / 2, -cardH / 2, rr3);
        ctx.arcTo(-cardW / 2, -cardH / 2, cardW / 2, -cardH / 2, rr3);
        ctx.closePath();
        ctx.stroke();
        if (showBorder) {
          const inset = Math.max(4 * u, Math.min(cardW, cardH) * 0.03);
          strokeRR(
            ctx,
            -cardW / 2 + inset,
            -cardH / 2 + inset,
            cardW - inset * 2,
            cardH - inset * 2,
            Math.max(0, rr3 - inset * 0.6),
            "rgba(255,255,255,0.92)",
            Math.max(2, 5 * u),
          );
        }
      }
      // Card counter top-right
      if (showCount && slot.isTop) {
        const label = `${idx + 1}/${n}`;
        ctx.save();
        ctx.globalAlpha *= 0.92;
        fillRR(ctx, cardW / 2 - 104 * u, -cardH / 2 + 26 * u, 78 * u, 36 * u, 18 * u, "rgba(0,0,0,0.4)");
        drawText(ctx, label, cardW / 2 - 104 * u + 39 * u, -cardH / 2 + 44 * u, {
          size: 19 * u,
          weight: 600,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
        });
        ctx.restore();
      }
      ctx.restore();
    }

    if (showDots && n > 1) {
      const dotY = safe.y + safe.h - 30 * u;
      const gap = 24 * u;
      const totalW = (n - 1) * gap;
      const pulse = clamp01(entry);
      for (let i = 0; i < n; i++) {
        const x = cx - totalW / 2 + i * gap;
        const isActive = i === active;
        ctx.save();
        ctx.globalAlpha *= pulse;
        if (isActive) {
          fillRR(ctx, x - 14 * u, dotY - 4 * u, 28 * u, 8 * u, 4 * u, theme.accent);
        } else {
          ctx.fillStyle = withAlpha(theme.text, 0.32);
          ctx.beginPath();
          ctx.arc(x, dotY, 4 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  },
});
