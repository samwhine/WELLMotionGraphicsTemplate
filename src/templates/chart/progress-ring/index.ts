import { clamp, clamp01, ease, segment } from "../../../engine/easing";
import { drawText, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { chartFrame, formatNum, trackColor } from "../../_shared/chart-utils";

export const progressRing: TemplateDef = defineTemplate({
  id: "progress-ring",
  name: "Progress ring",
  category: "chart",
  categoryLabel: "Chart",
  description: "Circular progress ring with spring bow, center count-up number, label, and target marker.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "label", label: "Label under the number", type: "text", group: "Content" },
    { key: "value", label: "Value", type: "number", group: "Content", min: 0, max: 100000, step: 1 },
    { key: "max", label: "Maximum value", type: "number", group: "Content", min: 1, max: 100000, step: 1 },
    { key: "suffix", label: "Value suffix", type: "text", group: "Content", help: "For example % or leave blank" },
    { key: "caption", label: "Bottom description", type: "text", group: "Content" },
    { key: "showTicks", label: "Show 25/50/75% markers", type: "boolean", group: "Content" },
    { key: "ringThickness", label: "Ring thickness", type: "slider", group: "Style", min: 0.08, max: 0.26, step: 0.01 },
    { key: "glow", label: "Arc glow", type: "slider", group: "Style", min: 0, max: 1.5, step: 0.05 },
  ],
  defaults: {
    title: "Target Progress",
    label: "Achieved",
    value: 72,
    max: 100,
    suffix: "%",
    caption: "From monthly targets",
    showTicks: true,
    ringThickness: 0.17,
    glow: 1,
    style: "light",
    accent: "#30d158",
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "tegas",
    color: "",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const ctx = c.ctx;
    const u = c.u;
    const theme = c.theme;
    const fs = fontScale(c.params);
    const spring = str(c.params, "spring", "lembut");
    const NOMINAL = 2.1;
    const frame = chartFrame(c, timing, NOMINAL, str(c.params, "title", ""));
    const { body, lt } = frame;
    const accent = theme.accent;
    const textCol = frame.textCol;

    const rawMax = num(c.params, "max", 100);
    const max = rawMax > 0 ? rawMax : 100;
    const value = clamp(num(c.params, "value", 72), 0, max);
    const ratio = clamp01(value / max);
    const suffix = str(c.params, "suffix", "");
    const label = str(c.params, "label", "").trim();
    const caption = str(c.params, "caption", "").trim();
    const showTicks = bool(c.params, "showTicks", true);
    const thicknessScale = clamp(num(c.params, "ringThickness", 0.17), 0.05, 0.4) / 0.17;
    const glowStrength = Math.max(0, num(c.params, "glow", 1));

    const captionSize = clamp(21 * u * fs, 13 * u, 28 * u);
    const labelSize = clamp(25 * u * fs, 15 * u, 33 * u);
    const captionH = caption ? captionSize * 1.5 + 14 * u : 0;
    const availH = Math.max(80 * u, body.h - captionH);
    const D = Math.min(body.w * 0.86, availH * 0.94);
    const R = Math.max(36 * u, D / 2);
    const thickness = clamp(R * 0.17, 16 * u, 58 * u) * thicknessScale;
    const ringR = R - thickness / 2;
    const cx = body.x + body.w / 2;
    const cy = body.y + availH / 2;

    // Entrance.
    const pop = springProgress(lt, 0.04, spring, 1.0);
    const sc = 0.9 + 0.1 * clamp(pop, 0, 1.05);
    const alphaIn = clamp01(lt / 0.28);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    // Track.
    ctx.save();
    ctx.globalAlpha *= alphaIn;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = trackColor(theme);
    ctx.lineWidth = thickness;
    ctx.stroke();
    ctx.restore();

    // Tick marks at 25 / 50 / 75%.
    if (showTicks) {
      ctx.save();
      ctx.globalAlpha *= alphaIn;
      for (let i = 1; i <= 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 2;
        const x0 = Math.cos(a) * (ringR - thickness * 0.18);
        const y0 = Math.sin(a) * (ringR - thickness * 0.18);
        const x1 = Math.cos(a) * (ringR + thickness * 0.18);
        const y1 = Math.sin(a) * (ringR + thickness * 0.18);
        ctx.strokeStyle = withAlpha("#ffffff", 0.35);
        ctx.lineWidth = Math.max(1.5, 3 * u);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Progress arc with accent gradient.
    const sweep = clamp(springProgress(lt, 0.16, spring, 1.2), 0, 1) * ratio * Math.PI * 2;
    if (sweep > 0.001) {
      const g = ctx.createLinearGradient(-ringR, -ringR, ringR, ringR);
      g.addColorStop(0, withAlpha(accent, 0.62));
      g.addColorStop(0.5, accent);
      g.addColorStop(1, withAlpha(accent, 0.92));
      ctx.save();
      ctx.shadowColor = withAlpha(accent, 0.42 * Math.min(1.2, glowStrength));
      ctx.shadowBlur = 26 * u * glowStrength;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + sweep);
      ctx.strokeStyle = g;
      ctx.lineWidth = thickness;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
      // Gloss highlight along the top of the arc.
      if (sweep > 0.3) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, ringR + thickness * 0.18, -Math.PI / 2 + 0.04, -Math.PI / 2 + Math.min(sweep - 0.04, Math.PI));
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = thickness * 0.2;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }
      // End-cap knob.
      const endA = -Math.PI / 2 + sweep;
      const kx = Math.cos(endA) * ringR;
      const ky = Math.sin(endA) * ringR;
      ctx.save();
      ctx.globalAlpha *= clamp01((lt - 0.3) / 0.25);
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 10 * u;
      ctx.shadowOffsetY = 3 * u;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(kx, ky, thickness * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Centre text.
    const countP = ease("expo-out", segment(lt, 0.16, 1.25));
    const shown = value * countP;
    const isInt = Math.abs(value - Math.round(value)) < 0.001;
    const numSize = clamp(R * 0.34, 24 * u, 108 * u) * fs;
    const hasLabel = label.length > 0;
    drawText(ctx, `${formatNum(shown, isInt ? 0 : 1)}${suffix}`, 0, hasLabel ? -R * 0.07 : 0, {
      size: numSize,
      weight: 700,
      color: textCol,
      align: "center",
      baseline: "middle",
      maxWidth: R * 1.32,
      alpha: clamp01((lt - 0.06) / 0.28),
      tracking: -1.5 * fs,
    });
    if (hasLabel) {
      drawText(ctx, label, 0, R * 0.2, {
        size: labelSize,
        weight: 500,
        color: theme.muted,
        align: "center",
        baseline: "middle",
        maxWidth: R * 1.3,
        alpha: clamp01((lt - 0.14) / 0.3),
      });
    }
    ctx.restore();

    // Bottom caption.
    if (caption) {
      const cp = clamp01((lt - 0.3) / 0.35);
      if (cp > 0.01) {
        drawText(ctx, caption, body.x + body.w / 2, body.y + body.h - captionH / 2 + 2 * u, {
          size: captionSize,
          weight: 500,
          color: theme.muted,
          align: "center",
          baseline: "middle",
          maxWidth: body.w * 0.92,
          alpha: cp,
        });
      }
    }
    void textColor;
  },
});
