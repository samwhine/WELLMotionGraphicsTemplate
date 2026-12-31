import { withAlpha } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";

export const bgGrid: TemplateDef = defineTemplate({
  id: "background-grid",
  omitFields: ["color", "fontSize"],
  name: "Perspective grid",
  category: "background",
  categoryLabel: "Background",
  description: "Retro-future style perspective grid loop with glowing horizon and orb above.",
  schema: [
    { key: "horizon", label: "Horizon position", type: "slider", group: "Style", min: 0.3, max: 0.62, step: 0.01 },
    { key: "intensity", label: "Light intensity", type: "slider", group: "Style", min: 0.4, max: 1.6, step: 0.05 },
    { key: "showOrb", label: "Show orbs", type: "boolean", group: "Style" },
    { key: "cols", label: "Grid density", type: "slider", group: "Style", min: 8, max: 24, step: 1 },
    { key: "speed", label: "Grid speed", type: "slider", group: "Motion", min: 0.25, max: 3, step: 0.05 },
  ],
  defaults: {
    horizon: 0.48,
    intensity: 1,
    showOrb: true,
    cols: 16,
    speed: 1,
    accent: "#ff4fd8",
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
    const phase = (t / dur) * Math.PI * 2;
    const dark = theme.mode !== "light";
    const horizonFrac = Math.max(0.25, Math.min(0.7, num(c.params, "horizon", 0.48)));
    const hY = H * horizonFrac;
    const intensity = Math.max(0.2, num(c.params, "intensity", 1));
    const accent = theme.accent;
    const accent2 = "#38bdf8";

    // Sky / base.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (dark) {
      sky.addColorStop(0, "#05060f");
      sky.addColorStop(horizonFrac - 0.08, "#101233");
      sky.addColorStop(horizonFrac + 0.02, "#2a1b4d");
      sky.addColorStop(1, "#080913");
    } else {
      sky.addColorStop(0, "#eef2ff");
      sky.addColorStop(horizonFrac, "#dfe7ff");
      sky.addColorStop(1, "#f6f8ff");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const vx = W / 2;
    const minS = Math.min(W, H);

    // Orb above the horizon.
    if (c.params.showOrb !== false) {
      const orbX = W * 0.5 + Math.sin(phase) * W * 0.03;
      const orbY = hY - minS * 0.19 + Math.cos(phase) * minS * 0.01;
      const orbR = minS * 0.12;
      const glow = ctx.createRadialGradient(orbX, orbY, orbR * 0.4, orbX, orbY, orbR * 4.2);
      glow.addColorStop(0, withAlpha(accent, 0.42 * intensity));
      glow.addColorStop(0.45, withAlpha(accent, 0.14 * intensity));
      glow.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, hY + 40);
      const orb = ctx.createLinearGradient(orbX, orbY - orbR, orbX, orbY + orbR);
      orb.addColorStop(0, "#ffe29a");
      orb.addColorStop(0.45, accent);
      orb.addColorStop(1, "#7c3aed");
      ctx.save();
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = orb;
      ctx.fillRect(orbX - orbR, orbY - orbR, orbR * 2, orbR * 2);
      // Horizontal retro bands across the lower half of the orb.
      ctx.fillStyle = dark ? "rgba(8,8,18,0.82)" : "rgba(240,244,255,0.75)";
      for (let i = 0; i < 6; i++) {
        const frac = 0.52 + i * 0.09;
        const bandH = orbR * (0.035 + i * 0.013);
        ctx.fillRect(orbX - orbR - 2, orbY - orbR + orbR * 2 * frac, orbR * 2 + 4, bandH);
      }
      ctx.restore();
    }

    // Horizon glow line.
    const hg = ctx.createLinearGradient(0, hY - minS * 0.08, 0, hY + minS * 0.1);
    hg.addColorStop(0, withAlpha(accent, 0));
    hg.addColorStop(0.5, withAlpha(accent, 0.55 * intensity));
    hg.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(0, hY - minS * 0.08, W, minS * 0.18);

    // Ground fill.
    const ground = ctx.createLinearGradient(0, hY, 0, H);
    if (dark) {
      ground.addColorStop(0, "#14102c");
      ground.addColorStop(1, "#05060d");
    } else {
      ground.addColorStop(0, "#cfd9fa");
      ground.addColorStop(1, "#eef2ff");
    }
    ctx.fillStyle = ground;
    ctx.fillRect(0, hY, W, H - hY);

    // Perspective grid clipped to the ground half.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hY, W, H - hY);
    ctx.clip();

    const rad = Math.PI * 2;
    const gridSpeed = Math.max(0.05, num(c.params, "speed", 1));
    const frac0 = ((t / dur) * gridSpeed + 1) % 1;
    const cols = Math.max(6, Math.min(28, Math.round(num(c.params, "cols", 16))));
    const rows = Math.max(4, Math.round(cols * 0.75));
    // Vertical converging lines.
    ctx.lineWidth = Math.max(1, minS * 0.0016);
    for (let k = -cols; k <= cols; k++) {
      const bottomX = vx + k * (W * 0.11);
      if (Math.abs(bottomX - vx) > W * 2.6) continue;
      const fall = 1 - Math.min(1, Math.abs(k) / cols);
      const g = ctx.createLinearGradient(0, hY, 0, H);
      g.addColorStop(0, withAlpha(accent, 0.04 + 0.1 * fall));
      g.addColorStop(0.5, withAlpha(accent, (0.2 + 0.5 * fall) * Math.min(1.2, intensity)));
      g.addColorStop(1, withAlpha(accent2, 0.32 * fall + 0.08));
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(vx + (bottomX - vx) * 0.02, hY);
      ctx.lineTo(bottomX, H + 2);
      ctx.stroke();
    }
    // Horizontal lines flowing toward the viewer.
    for (let i = 0; i < rows; i++) {
      const raw = ((i + frac0 * 1) % rows) / rows;
      const depth = Math.pow(raw, 2.35);
      const y = hY + (H - hY) * depth + 0.5;
      const spread = 0.06 + depth * 1.6;
      const alpha = Math.min(1, 0.12 + depth * 0.85) * Math.min(1.3, intensity);
      const g = ctx.createLinearGradient(vx - W * spread, 0, vx + W * spread, 0);
      g.addColorStop(0, withAlpha(accent, 0));
      g.addColorStop(0.5, withAlpha(accent, clamp(alpha, 0, 0.9)));
      g.addColorStop(1, withAlpha(accent, 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(1, minS * (0.0014 + depth * 0.0022));
      ctx.beginPath();
      ctx.moveTo(vx - W * spread, y);
      ctx.lineTo(vx + W * spread, y);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp horizon line.
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = minS * 0.03;
    ctx.fillStyle = withAlpha(accent, 0.9);
    ctx.fillRect(0, hY - minS * 0.0015, W, Math.max(2, minS * 0.003));
    ctx.restore();

    // Vignette.
    const vig = ctx.createRadialGradient(W / 2, H * 0.5, minS * 0.3, W / 2, H * 0.5, Math.hypot(W, H) * 0.62);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.5)" : "rgba(40,50,90,0.1)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    void rad;
    void phase;
  },
});

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
