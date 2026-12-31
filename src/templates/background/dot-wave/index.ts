import { clamp01 } from "../../../engine/easing";
import { withAlpha } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";

export const bgDotWave: TemplateDef = defineTemplate({
  id: "dot-wave",
  omitFields: ["color", "fontSize"],
  name: "Dot waves",
  category: "background",
  categoryLabel: "Background",
  description: "A matrix of dots that form a repeating sine wave, with the central nearest dot accented.",
  schema: [
    { key: "density", label: "Column density", type: "slider", group: "Style", min: 16, max: 44, step: 1 },
    { key: "amplitude", label: "Wave power", type: "slider", group: "Style", min: 0.4, max: 1.6, step: 0.05 },
    { key: "waves", label: "Cycles per duration", type: "slider", group: "Motion", min: 1, max: 3, step: 1 },
    { key: "dotSize", label: "Dot size", type: "slider", group: "Style", min: 0.6, max: 1.6, step: 0.05 },
    { key: "glow", label: "Glow strength", type: "slider", group: "Style", min: 0, max: 1.5, step: 0.05 },
  ],
  defaults: {
    density: 28,
    amplitude: 1,
    waves: 1,
    dotSize: 1,
    glow: 1,
    accent: "#5b8cff",
    duration: 8,
    enter: "fade",
    exit: "fade",
    enterDur: 0.6,
    exitDur: 0.6,
    delay: 0,
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, width: W, height: H, theme } = c;
    const t = c.t;
    const dur = Math.max(0.5, c.duration);
    const waves = Math.max(1, Math.round(num(c.params, "waves", 1)));
    const phase = (t / dur) * Math.PI * 2 * waves;
    const cols = Math.max(8, Math.min(48, Math.round(num(c.params, "density", 28))));
    const amp = Math.max(0.2, num(c.params, "amplitude", 1));
    const dotSize = Math.max(0.2, num(c.params, "dotSize", 1));
    const glowStrength = Math.max(0, num(c.params, "glow", 1));
    const dark = theme.mode !== "light";
    const accent = theme.accent;

    // Base.
    const base = ctx.createLinearGradient(0, 0, W, H);
    if (dark) {
      base.addColorStop(0, theme.isGlass ? "#05070e" : "#070a12");
      base.addColorStop(0.55, "#0c1120");
      base.addColorStop(1, "#080b14");
    } else {
      base.addColorStop(0, "#f7f9fe");
      base.addColorStop(0.55, "#eef2fb");
      base.addColorStop(1, "#e7edf8");
    }
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // Ambient accent glow.
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.48, 0, W * 0.5, H * 0.48, Math.max(W, H) * 0.6);
    glow.addColorStop(0, withAlpha(accent, (dark ? 0.2 : 0.14) * Math.min(1.5, glowStrength)));
    glow.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const rows = Math.max(6, Math.round((cols * H) / W));
    const sx = W / (cols + 1);
    const sy = H / (rows + 1);
    const baseR = Math.min(sx, sy) * 0.26 * dotSize;
    const cx = W / 2;
    const cy = H / 2;
    const maxDist = Math.hypot(W, H) * 0.56;
    const mutedCol = dark ? "#8fa3c8" : "#55617a";

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = (col + 1) * sx;
        const y = (r + 1) * sy;
        const nx = (col + 1) / (cols + 1);
        const ny = (r + 1) / (rows + 1);
        // Two crossing waves create a living ripple.
        const w1 = Math.sin(nx * Math.PI * 2 * 2.2 + ny * Math.PI * 1.2 + phase * 1.0);
        const w2 = Math.sin(Math.hypot(nx - 0.5, ny - 0.5) * 22 - phase * 2.0 + 0.6);
        const wave = clamp01(0.5 + 0.34 * w1 * amp + 0.26 * w2 * amp);
        const d = Math.hypot(x - cx, y - cy) / maxDist;
        const fall = clamp01(1.08 - d);
        const energy = clamp01(wave * (0.32 + 0.68 * fall));
        const rad = baseR * (0.42 + 1.55 * energy) * (0.7 + 0.3 * fall);
        const alpha = 0.16 + 0.78 * energy;
        const col3 = energy > 0.42 ? accent : mutedCol;
        if (glowStrength > 0.01 && energy > 0.62) {
          ctx.save();
          ctx.globalAlpha *= (energy - 0.5) * 0.5 * Math.min(1.5, glowStrength);
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(x, y, rad * 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha *= clamp01(alpha);
        ctx.fillStyle = col3;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, rad), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Vignette.
    const vig = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.34, cx, cy, Math.hypot(W, H) * 0.62);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.42)" : "rgba(40,50,90,0.12)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  },
});
