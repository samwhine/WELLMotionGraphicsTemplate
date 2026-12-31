import { clamp01 } from "../../../engine/easing";
import { withAlpha } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { hueShift } from "../../_shared/chart-utils";

export const bgGradientMesh: TemplateDef = defineTemplate({
  id: "gradient-mesh",
  omitFields: ["color", "fontSize"],
  name: "Gradient mesh",
  category: "background",
  categoryLabel: "Background",
  description: "Loop mulus berisi gumpalan gradien warna yang bergerak perlahan di atas latar gelap atau terang.",
  schema: [
    { key: "blobs", label: "Jumlah gumpalan", type: "slider", group: "Gaya", min: 3, max: 6, step: 1 },
    { key: "intensity", label: "Intensitas", type: "slider", group: "Gaya", min: 0.4, max: 1.6, step: 0.05 },
  ],
  defaults: {
    blobs: 5,
    intensity: 1,
    accent: "#4f7cff",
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
    const phase = (t / dur) * Math.PI * 2;
    const count = Math.max(3, Math.min(6, Math.round(num(c.params, "blobs", 5))));
    const intensity = Math.max(0.2, num(c.params, "intensity", 1));
    const dark = theme.mode !== "light";
    const base = dark
      ? ctx.createLinearGradient(0, 0, W, H)
      : ctx.createLinearGradient(0, 0, W, H);
    if (dark) {
      base.addColorStop(0, theme.isGlass ? "#060913" : "#070a13");
      base.addColorStop(0.55, "#0c1022");
      base.addColorStop(1, "#080a14");
    } else {
      base.addColorStop(0, "#f6f8fe");
      base.addColorStop(0.55, "#eef2fb");
      base.addColorStop(1, "#e8edf9");
    }
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const offsets = [0, 44, -42, 86, -78, 132];
    const R = Math.max(W, H);
    ctx.save();
    if (dark) ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < count; i++) {
      const color = hueShift(theme.accent, offsets[i % offsets.length], i % 2 ? 0.9 : 1, dark ? 1.05 : 1.1);
      const px = W * (0.5 + 0.34 * Math.sin(phase + i * 1.72 + 0.4));
      const py = H * (0.5 + 0.3 * Math.cos(phase * (i % 2 === 0 ? 1 : 2) + i * 2.15 + 0.7));
      const radius = R * (0.42 + 0.08 * Math.sin(phase * (i % 2 ? 1 : 2) + i * 0.9));
      const g = ctx.createRadialGradient(px, py, 0, px, py, radius);
      const a = (dark ? 0.58 : 0.62) * intensity * (1 - i * 0.05);
      g.addColorStop(0, withAlpha(color, clamp01(a)));
      g.addColorStop(0.45, withAlpha(color, clamp01(a * 0.45)));
      g.addColorStop(1, withAlpha(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // Soft top sheen and vignette for depth.
    ctx.save();
    const sheen = ctx.createLinearGradient(0, 0, 0, H * 0.5);
    sheen.addColorStop(0, dark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.5)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H * 0.5);
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.42)" : "rgba(40,50,80,0.12)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    void u;
  },
});
