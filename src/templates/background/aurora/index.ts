import { clamp01 } from "../../../engine/easing";
import { withAlpha } from "../../../engine/draw";
import { hash01 } from "../../../engine/random";
import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { hueShift } from "../../_shared/chart-utils";

export const bgAurora: TemplateDef = defineTemplate({
  id: "aurora",
  omitFields: ["color", "fontSize"],
  name: "Aurora",
  category: "background",
  categoryLabel: "Background",
  description: "Loop of gently waving bands of aurora light in a starry night sky (or light sky).",
  schema: [
    { key: "bands", label: "Number of ribbons", type: "slider", group: "Style", min: 2, max: 5, step: 1 },
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", min: 0.4, max: 1.6, step: 0.05 },
    { key: "ribbonSize", label: "Ribbon thickness", type: "slider", group: "Style", min: 0.6, max: 1.5, step: 0.05 },
    { key: "speed", label: "Flow speed", type: "slider", group: "Motion", min: 0.25, max: 2, step: 0.05 },
  ],
  defaults: {
    bands: 4,
    intensity: 1,
    ribbonSize: 1,
    speed: 1,
    accent: "#36e0b0",
    duration: 9,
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
    const speed = Math.max(0.1, num(c.params, "speed", 1));
    const phase = (t / dur) * Math.PI * 2 * speed;
    const dark = theme.mode !== "light";
    const n = Math.max(2, Math.min(5, Math.round(num(c.params, "bands", 4))));
    const intensity = Math.max(0.2, num(c.params, "intensity", 1));
    const ribbonSize = Math.max(0.2, num(c.params, "ribbonSize", 1));
    const accent = theme.accent;
    const minS = Math.min(W, H);

    // Sky gradient.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (dark) {
      sky.addColorStop(0, "#03060f");
      sky.addColorStop(0.5, "#081226");
      sky.addColorStop(1, "#04070f");
    } else {
      sky.addColorStop(0, "#eef4ff");
      sky.addColorStop(0.55, "#e6efff");
      sky.addColorStop(1, "#f7f9ff");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars (dark) or soft bokeh (light).
    const starCount = 90;
    for (let i = 0; i < starCount; i++) {
      const sx = hash01(i, 3) * W;
      const sy = hash01(i, 5) * H * 0.82;
      const tw = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(phase * (i % 2 === 0 ? 1 : 2) + hash01(i, 7) * 6.28)), 2);
      const sr = (dark ? 0.7 + hash01(i, 9) * 1.8 : 2 + hash01(i, 9) * 5) * (minS / 1080) * 1.3;
      ctx.save();
      ctx.globalAlpha = (dark ? 0.85 : 0.35) * tw;
      ctx.fillStyle = dark ? "#ffffff" : "#ffffff";
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Bands.
    const offsets = [0, 36, -34, 68, -56];
    ctx.save();
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    const steps = 56;
    for (let b = 0; b < n; b++) {
      const color = hueShift(accent, offsets[b % offsets.length], 0.95, dark ? 1.05 : 0.9);
      const baseY = H * (0.14 + b * (0.46 / n));
      const amp = H * (0.055 + 0.022 * (b % 2));
      const thickness = H * (0.2 + 0.06 * Math.sin(phase + b * 1.4)) * ribbonSize;
      const freq = 1.7 + (b % 3) * 0.55;
      const speedDir = b % 2 === 0 ? 1 : -1;
      const top: { x: number; y: number }[] = [];
      const bot: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const fx = i / steps;
        const x = -W * 0.04 + fx * W * 1.08;
        const env = Math.sin(fx * Math.PI); // taper toward the edges
        const y1 =
          baseY +
          Math.sin(fx * Math.PI * 2 * freq + phase * speedDir + b * 1.3) * amp +
          Math.sin(fx * Math.PI * 2 * (freq * 1.9) - phase * 2 * speedDir + b) * amp * 0.32;
        const th = thickness * (0.55 + 0.45 * env) * (0.8 + 0.2 * Math.sin(fx * 9 + phase + b));
        top.push({ x, y: y1 });
        bot.push({ x, y: y1 + th });
      }
      ctx.beginPath();
      ctx.moveTo(top[0].x, top[0].y);
      for (let i = 1; i <= steps; i++) ctx.lineTo(top[i].x, top[i].y);
      for (let i = steps; i >= 0; i--) ctx.lineTo(bot[i].x, bot[i].y);
      ctx.closePath();
      const topY = baseY - amp;
      const g = ctx.createLinearGradient(0, topY, 0, topY + thickness + amp * 2);
      const a = (dark ? 0.36 : 0.22) * intensity;
      g.addColorStop(0, withAlpha(color, 0));
      g.addColorStop(0.26, withAlpha(color, clamp01(a * 1.25)));
      g.addColorStop(0.52, withAlpha(color, clamp01(a)));
      g.addColorStop(1, withAlpha(color, 0));
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();

    // Bottom ground darkening to anchor the scene.
    const ground = ctx.createLinearGradient(0, H * 0.7, 0, H);
    ground.addColorStop(0, dark ? "rgba(2,4,10,0)" : "rgba(225,235,255,0)");
    ground.addColorStop(1, dark ? "rgba(2,4,10,0.72)" : "rgba(205,220,250,0.55)");
    ctx.fillStyle = ground;
    ctx.fillRect(0, H * 0.7, W, H * 0.3);

    // Vignette.
    const vig = ctx.createRadialGradient(W / 2, H * 0.45, minS * 0.36, W / 2, H * 0.45, Math.hypot(W, H) * 0.62);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.46)" : "rgba(40,60,100,0.1)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  },
});
