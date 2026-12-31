import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { counterSlots, counterValueAt } from "../../_shared/counter-motion";
import { counterDigitWidth, counterNumberWidth, drawCounterNumber } from "../../_shared/counter-ui";

export const counter: TemplateDef = defineTemplate({
  id: "counter",
  name: "Counters",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "Running numbers (odometer rolling) from initial value to final value with prefix, suffix, thousands separator, and label.",
  schema: [
    { key: "label", label: "Labels", type: "text", group: "Content", placeholder: "New followers" },
    { key: "from", label: "Initial value", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "to", label: "Final value", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "prefix", label: "Prefix", type: "text", group: "Content", placeholder: "Rp" },
    { key: "suffix", label: "Suffix", type: "text", group: "Content", placeholder: "+" },
    { key: "separator", label: "Thousands separator (dot)", type: "boolean", group: "Content" },
    { key: "showCard", label: "Show card", type: "boolean", group: "Style" },
    { key: "showProgress", label: "Progress track", type: "boolean", group: "Style" },
    { key: "radius", label: "Card corner radius", type: "slider", group: "Style", min: 0, max: 0.5, step: 0.01 },
    { key: "speed", label: "Calculation speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    label: "New followers",
    from: 0,
    to: 12480,
    prefix: "",
    suffix: "+",
    separator: true,
    showCard: true,
    showProgress: true,
    radius: 0.14,
    speed: 1,
    duration: 4.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, theme, u } = c;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;
    const fs = num(params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const muted = theme.muted;
    const label = str(params, "label", "");
    const prefix = str(params, "prefix", "");
    const suffix = str(params, "suffix", "");
    const separator = bool(params, "separator", true);
    const showCard = bool(params, "showCard", true);
    const showProgress = bool(params, "showProgress", true);
    const speed = Math.max(0.5, num(params, "speed", 1));
    const from = num(params, "from", 0);
    const to = num(params, "to", 12480);
    const isGlass = theme.isGlass;

    const cardW = Math.min(safe.w * 0.84, safe.h * (safe.w < safe.h ? 1.15 : 1.55), 1080 * u);
    const cardH = Math.min(safe.h * 0.62, cardW * 0.52, 540 * u);
    const cardR = Math.min(cardW, cardH) * clamp(num(params, "radius", 0.14), 0, 0.5);
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    // Card
    const enterP = clamp01(local / 0.45);
    const enterEase = ease("expo-out", enterP);
    ctx.save();
    ctx.globalAlpha *= clamp01(enterP * 2.2);
    ctx.translate(cx, cy);
    ctx.scale(0.94 + 0.06 * enterEase, 0.94 + 0.06 * enterEase);
    ctx.translate(-cx, -cy);

    if (showCard) {
      ctx.save();
      ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.42)" : "rgba(20,24,40,0.14)";
      ctx.shadowBlur = 54 * u;
      ctx.shadowOffsetY = 24 * u;
      fillRR(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, cardR, isGlass ? "rgba(18,20,28,0.4)" : theme.surface);
      ctx.restore();
      fillRR(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, cardR, isGlass ? "rgba(18,20,28,0.4)" : theme.surface);
      if (isGlass) {
        const g = ctx.createLinearGradient(cx - cardW / 2, cy - cardH / 2, cx + cardW * 0.2, cy + cardH / 2);
        g.addColorStop(0, "rgba(255,255,255,0.24)");
        g.addColorStop(0.4, "rgba(255,255,255,0.05)");
        g.addColorStop(1, "rgba(255,255,255,0.02)");
        fillRR(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, cardR, g);
        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        ctx.lineWidth = Math.max(1.2, 2 * u);
        ctx.beginPath();
        ctx.roundRect(cx - cardW / 2 + 1, cy - cardH / 2 + 1, cardW - 2, cardH - 2, cardR);
        ctx.stroke();
      } else {
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.beginPath();
        ctx.roundRect(cx - cardW / 2 + 0.75, cy - cardH / 2 + 0.75, cardW - 1.5, cardH - 1.5, cardR);
        ctx.stroke();
      }
      // Accent glow arc at the bottom of the card
      const glow = ctx.createRadialGradient(cx, cy + cardH * 0.46, 0, cx, cy + cardH * 0.46, cardW * 0.55);
      glow.addColorStop(0, withAlpha(accent, theme.dark ? 0.22 : 0.12));
      glow.addColorStop(1, withAlpha(accent, 0));
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, cardR);
      ctx.clip();
      ctx.fillStyle = glow;
      ctx.fillRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
      ctx.restore();
    }

    // Label
    const labelSize = Math.max(18 * u, Math.min(cardW * 0.036, 34 * u)) * fs;
    let numberSize = Math.max(56 * u, Math.min(cardW * 0.145, cardH * 0.36, 200 * u)) * fs;
    const labelY = cy - numberSize * 0.62;
    if (label) {
      drawText(ctx, label.toUpperCase(), cx, labelY, {
        size: labelSize,
        weight: 600,
        color: muted,
        align: "center",
        baseline: "middle",
        maxWidth: cardW * 0.78,
      });
    }

    // Count progress: integer values, smooth ease-out, lands exactly on the requested number.
    const dur = Math.max(0.6, Math.min(Math.max(0.4, avail - 0.24), 2.8 / speed));
    const rawP = clamp01((local - 0.2) / dur);
    const value = counterValueAt(Math.round(from), Math.round(to), ease("ease-out", rawP));
    const fromR = Math.round(from);
    const toR = Math.round(to);
    const slots = counterSlots(Math.max(Math.abs(fromR), Math.abs(toR)), separator);
    const weight = 700;
    const baseDigitW = counterDigitWidth(ctx, numberSize, weight);
    const baseSepW = baseDigitW * 0.48;
    const baseNumW = counterNumberWidth(slots, baseDigitW, baseSepW);
    const baseAuxSize = numberSize * 0.58;
    const basePrefixW = prefix ? measureWidth(ctx, prefix, baseAuxSize, weight) : 0;
    const baseSuffixW = suffix ? measureWidth(ctx, suffix, baseAuxSize, weight) : 0;
    const baseGap = numberSize * 0.1;
    const baseTotalW =
      basePrefixW + (prefix ? baseGap : 0) + baseNumW + (suffix ? baseGap : 0) + baseSuffixW;
    const fit = Math.min(1, (cardW * 0.84) / Math.max(1, baseTotalW));
    numberSize *= fit;
    const digitW = baseDigitW * fit;
    const sepW = baseSepW * fit;
    const numW = baseNumW * fit;
    const auxSize = baseAuxSize * fit;
    const prefixW = basePrefixW * fit;
    const gap = baseGap * fit;
    const totalW = baseTotalW * fit;
    const startX = cx - totalW / 2;
    const numberCx = startX + prefixW + (prefix ? gap : 0) + numW / 2;
    const numberCy = cy + numberSize * 0.06;

    if (prefix) {
      drawText(ctx, prefix, startX, numberCy, { size: auxSize, weight, color: muted, baseline: "middle" });
    }
    if (suffix) {
      drawText(ctx, suffix, startX + prefixW + (prefix ? gap : 0) + numW + gap, numberCy, {
        size: auxSize,
        weight,
        color: accent,
        baseline: "middle",
      });
    }
    drawCounterNumber(ctx, {
      slots,
      value,
      cx: numberCx,
      cy: numberCy,
      size: numberSize,
      digitW,
      sepW,
      direction: toR >= fromR ? 1 : -1,
      style: { color: primary, separatorColor: muted, weight },
    });

    // Accent underline growing after the label
    const lineP = ease("expo-out", clamp01((local - 0.2) / 0.6));
    const lineW = Math.min(cardW * 0.2, 150 * u * fs) * lineP;
    if (lineW > 1) {
      fillRR(ctx, cx - lineW / 2, cy + cardH * 0.3, lineW, Math.max(3, 6 * u), Math.max(1.5, 3 * u), accent);
    }

    // Progress track below the underline: fills as the count runs.
    if (showProgress) {
      const trackW = Math.min(cardW * 0.56, 520 * u * fs);
      const trackH = Math.max(4 * u, 8 * u * fs);
      const trackX = cx - trackW / 2;
      const trackY = cy + cardH * 0.37;
      fillRR(ctx, trackX, trackY, trackW, trackH, trackH / 2, withAlpha(muted, 0.22));
      const fillW = Math.max(trackH, trackW * ease("ease-out", rawP));
      fillRR(ctx, trackX, trackY, fillW, trackH, trackH / 2, accent);
    }
    ctx.restore();
    void isGlass;
  },
});
