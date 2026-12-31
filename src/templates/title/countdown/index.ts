import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillCircle, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";

export const countdown: TemplateDef = defineTemplate({
  id: "countdown",
  name: "Countdown",
  category: "title",
  categoryLabel: "Title",
  description: "Countdown with progress ring, spring number, label and last step.",
  schema: [
    { key: "from", label: "Starting from the numbers", type: "number", group: "Content", min: 1, max: 10, step: 1 },
    { key: "label", label: "Top label", type: "text", group: "Content" },
    { key: "goLabel", label: "Final step text", type: "text", group: "Content" },
    { key: "showDots", label: "Show step points", type: "boolean", group: "Style" },
    {
      key: "direction",
      label: "Count direction",
      type: "select",
      group: "Content",
      options: [
        { value: "down", label: "Count down (3, 2, 1)" },
        { value: "up", label: "Count up (1, 2, 3)" },
      ],
    },
    { key: "pad", label: "Leading zero (03)", type: "boolean", group: "Style" },
  ],
  defaults: {
    from: 3,
    label: "Get ready",
    goLabel: "START!",
    showDots: true,
    direction: "down",
    pad: false,
    duration: 4.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme } = c;
    const fs = fontScale(params);
    const local = timing.local;
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const from = Math.max(1, Math.min(10, Math.round(num(params, "from", 3))));
    const label = str(params, "label", "");
    const goLabel = str(params, "goLabel", "START!");
    const showDots = bool(params, "showDots", true);
    const direction = str(params, "direction", "down") === "up" ? "up" : "down";
    const pad = bool(params, "pad", false);

    const steps = from + 1;
    const stepDur = timing.avail / steps;
    const rawStep = Math.min(steps - 1e-4, Math.max(0, local / stepDur));
    const step = Math.floor(rawStep);
    const within = rawStep - step;
    const isGo = step === steps - 1;

    const minSide = Math.min(safe.w, safe.h);
    const cx = safe.x + safe.w / 2;
    const ringR = minSide * 0.3;
    const thickness = Math.max(8 * u, ringR * 0.075);
    const labelSize = Math.max(18 * u, Math.min(safe.w * 0.026, 36 * u)) * fs;
    const cy = safe.y + safe.h * 0.5 + (label ? labelSize * 0.5 : 0);

    const wholeIn = ease("expo-out", clamp01(local / 0.35));
    ctx.save();
    ctx.globalAlpha *= wholeIn;
    ctx.translate(cx, cy);
    ctx.scale(0.94 + 0.06 * wholeIn, 0.94 + 0.06 * wholeIn);

    // Track ring.
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = theme.isGlass ? "rgba(255,255,255,0.13)" : withAlpha(primary, 0.1);
    ctx.lineWidth = thickness;
    ctx.stroke();

    // Progress ring.
    const sweep = isGo ? Math.PI * 2 : Math.max(0.02, within) * Math.PI * 2;
    if (isGo || within > 0.004) {
      ctx.save();
      ctx.shadowColor = withAlpha(accent, 0.45);
      ctx.shadowBlur = ringR * 0.16;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + sweep);
      ctx.strokeStyle = accent;
      ctx.lineWidth = thickness;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
      // Leading knob.
      const a = -Math.PI / 2 + sweep;
      fillCircle(ctx, Math.cos(a) * ringR, Math.sin(a) * ringR, thickness * 0.62, "#ffffff");
    }

    // Number / go label.
    const enterP = ease("expo-out", clamp01(within / 0.32));
    const exitP = isGo ? 0 : clamp01((within - 0.84) / 0.16);
    const alpha = clamp01(within / 0.08) * (1 - exitP);
    const sc = (1.22 - 0.22 * enterP) * (1 + 0.1 * exitP);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.scale(sc, sc);
    if (isGo) {
      const goSize = Math.min(ringR * 0.56, (ringR * 1.42) / Math.max(2.6, goLabel.length * 0.6)) * fs;
      drawText(ctx, goLabel, 0, 0, {
        size: goSize,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
        maxWidth: ringR * 1.42,
        tracking: -0.02 * goSize,
      });
    } else {
      const numSize = ringR * 0.98 * fs;
      const value = direction === "up" ? step + 1 : from - step;
      const numText = pad ? String(value).padStart(2, "0") : String(value);
      drawText(ctx, numText, 0, 2 * u, {
        size: numSize,
        weight: 800,
        color: primary,
        align: "center",
        baseline: "middle",
        maxWidth: ringR * 1.26,
      });
    }
    ctx.restore();
    ctx.restore();

    // Top label.
    if (label) {
      const lp = ease("expo-out", clamp01(local / 0.4));
      drawText(ctx, label.toUpperCase(), cx, cy - ringR - thickness * 0.5 - labelSize * 1.55 + (1 - lp) * 12 * u, {
        size: labelSize,
        weight: 650,
        color: theme.muted,
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.86,
        alpha: lp,
        tracking: labelSize * 0.12,
      });
    }

    // Step dots.
    if (showDots) {
      const dotR = Math.max(3.2 * u, 5.5 * u);
      const gap = dotR * 3.2;
      const total = steps * dotR * 2 + (steps - 1) * (gap - dotR * 2);
      const dotsY = cy + ringR + thickness * 0.5 + dotR * 5.2;
      const startX = cx - total / 2 + dotR;
      for (let i = 0; i < steps; i++) {
        const active = i <= step;
        const current = i === step;
        const r = current ? dotR * 1.25 : dotR;
        fillCircle(ctx, startX + i * gap, dotsY, r, active ? accent : withAlpha(theme.muted, 0.35));
      }
    }
  },
});
