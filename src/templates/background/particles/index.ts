import { withAlpha } from "../../../engine/draw";
import { hash01 } from "../../../engine/random";
import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";

export const bgParticles: TemplateDef = defineTemplate({
  id: "particles",
  omitFields: ["color", "fontSize"],
  name: "Particles",
  category: "background",
  categoryLabel: "Background",
  description: "Loops of floating light particles with subtle connecting lines between nearby particles.",
  schema: [
    { key: "count", label: "Number of particles", type: "slider", group: "Style", min: 24, max: 140, step: 1 },
    { key: "links", label: "Connecting line", type: "boolean", group: "Style" },
    { key: "size", label: "Particle size", type: "slider", group: "Style", min: 0.5, max: 1.8, step: 0.05 },
    { key: "cycles", label: "Cycles per duration", type: "slider", group: "Motion", min: 1, max: 3, step: 1 },
    { key: "glow", label: "Glow strength", type: "slider", group: "Style", min: 0, max: 1.5, step: 0.05 },
    { key: "linkReach", label: "Link reach", type: "slider", group: "Style", min: 0.08, max: 0.3, step: 0.01 },
  ],
  defaults: {
    count: 64,
    links: true,
    size: 1,
    cycles: 1,
    glow: 1,
    linkReach: 0.17,
    accent: "#7aa2ff",
    duration: 8,
    enter: "fade",
    exit: "fade",
    enterDur: 0.6,
    exitDur: 0.6,
    delay: 0,
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, width: W, height: H, theme, u } = c;
    const t = c.t;
    const dur = Math.max(0.5, c.duration);
    const cycles = Math.max(1, Math.min(3, Math.round(num(c.params, "cycles", 1))));
    const phase = (t / dur) * Math.PI * 2 * cycles;
    const count = Math.max(8, Math.min(160, Math.round(num(c.params, "count", 64))));
    const size = Math.max(0.3, num(c.params, "size", 1));
    const glowStrength = Math.max(0, num(c.params, "glow", 1));
    const linkReach = Math.max(0.02, num(c.params, "linkReach", 0.17));
    const links = c.params.links !== false;
    const dark = theme.mode !== "light";
    const accent = theme.accent;

    // Base.
    const base = ctx.createLinearGradient(0, 0, W, H);
    if (dark) {
      base.addColorStop(0, "#060914");
      base.addColorStop(0.5, "#0b1226");
      base.addColorStop(1, "#070a14");
    } else {
      base.addColorStop(0, "#f5f8ff");
      base.addColorStop(0.5, "#eaf1fd");
      base.addColorStop(1, "#e6edfa");
    }
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // Soft accent nebula.
    const neb = ctx.createRadialGradient(W * 0.34, H * 0.38, 0, W * 0.34, H * 0.38, Math.max(W, H) * 0.55);
    neb.addColorStop(0, withAlpha(accent, (dark ? 0.2 : 0.16) * Math.min(1.5, glowStrength)));
    neb.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);

    const pts: { x: number; y: number; r: number; a: number; glow: number }[] = [];
    for (let i = 0; i < count; i++) {
      const bx = hash01(i, 11) * W;
      const by = hash01(i, 17) * H;
      const rx = (16 + hash01(i, 23) * 58) * u * 1.5;
      const ry = (16 + hash01(i, 29) * 48) * u * 1.5;
      const s1 = i % 3 === 0 ? -1 : 1;
      const s2 = i % 2 === 0 ? 1 : -1;
      let x = bx + Math.sin(phase * s1 + hash01(i, 31) * 6.283) * rx + Math.sin(phase * 2 + i) * rx * 0.25;
      let y = by + Math.cos(phase * s2 + hash01(i, 37) * 6.283) * ry + Math.cos(phase + i * 1.7) * ry * 0.22;
      // Wrap so particles that drift out re-enter on the other side.
      const pad = 60 * u;
      x = (((x + pad) % (W + pad * 2)) + (W + pad * 2)) % (W + pad * 2) - pad;
      y = (((y + pad) % (H + pad * 2)) + (H + pad * 2)) % (H + pad * 2) - pad;
      const big = hash01(i, 41);
      const r = (1.4 + big * big * 4.2) * u * size * 1.25;
      const tw = 0.55 + 0.45 * Math.sin(phase * (i % 2 === 0 ? 1 : 2) + hash01(i, 43) * 6.283);
      pts.push({ x, y, r, a: 0.42 + 0.5 * tw * (0.5 + 0.5 * big), glow: big });
    }

    // Links first (behind the dots).
    if (links) {
      const thresh = Math.min(W, H) * linkReach;
      const maxPts = Math.min(pts.length, 90);
      ctx.save();
      ctx.lineWidth = Math.max(1, 1.3 * u);
      for (let i = 0; i < maxPts; i++) {
        const a = pts[i];
        for (let j = i + 1; j < maxPts; j++) {
          const b = pts[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > thresh * thresh) continue;
          const d = Math.sqrt(d2);
          const alpha = (1 - d / thresh) * (dark ? 0.26 : 0.2);
          ctx.strokeStyle = withAlpha(accent, alpha);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Particles with glow.
    ctx.save();
    if (dark) ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const glowK = Math.min(1.5, glowStrength);
      if (glowK > 0.01) {
        const glowR = p.r * 4.2 * (0.6 + 0.4 * glowK);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
        g.addColorStop(0, withAlpha(accent, 0.34 * p.a * glowK));
        g.addColorStop(0.5, withAlpha(accent, 0.12 * p.a * glowK));
        g.addColorStop(1, withAlpha(accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = p.a;
      ctx.fillStyle = p.glow > 0.72 ? "#ffffff" : accent;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Vignette.
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.46)" : "rgba(40,50,90,0.12)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    void t;
  },
});
