import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, roundRectPath } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

const TABS = ["Library", "For You", "Albums", "Search"];

export const iosPhotos: TemplateDef = defineTemplate({
  id: "ios-photos",
  name: "iOS Photos library",
  category: "social",
  categoryLabel: "Social",
  description: "iOS Photos app: large title, a three-column grid of photos popping in one by one, and the translucent bottom tab bar.",
  schema: [
    { key: "heading", label: "Heading", type: "text", group: "Content" },
    { key: "columns", label: "Grid columns", type: "slider", group: "Style", min: 2, max: 4, step: 1 },
    { key: "rows", label: "Grid rows", type: "slider", group: "Style", min: 2, max: 5, step: 1 },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    heading: "Photos",
    columns: 3,
    rows: 4,
    duration: 4.4,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const pal = iosPalette(sc.theme);
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const heading = str(c.params, "heading", "Photos").trim();
    const dark = sc.theme.dark || sc.theme.isGlass;
    const ink = dark ? "#ffffff" : "#1c1c1e";

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();
    ctx.fillStyle = dark ? "#000000" : "#ffffff";
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#1c1c1e" });

    // Title row.
    drawText(ctx, heading, 44, 116, { size: 58 * S, weight: 800, color: ink, baseline: "middle", maxWidth: W - 260, tracking: -1.4 });
    drawText(ctx, "Select", W - 44, 116, { size: 30 * S, weight: 500, color: accent, align: "right", baseline: "middle", maxWidth: 160 });

    // Photo grid.
    const cols = Math.min(4, Math.max(2, Math.round(num(c.params, "columns", 3))));
    const gap = 8;
    const gx = 8;
    const gy = 190;
    const cw = (W - gx * 2 - gap * (cols - 1)) / cols;
    const maxRows = cols <= 2 ? 2 : cols === 3 ? 4 : 5;
    const rows = Math.min(maxRows, Math.max(2, Math.round(num(c.params, "rows", 4))));
    for (let i = 0; i < cols * rows; i++) {
      const p = clamp01(springProgress(t, at(0.06 + i * 0.035), spring, 0.5));
      if (p <= 0.002) continue;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = gx + col * (cw + gap);
      const y = gy + row * (cw + gap);
      const img = c.assets.getImage(`sample:${(i % 20) + 1}`);
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 1.5);
      const cxp = x + cw / 2;
      const cyp = y + cw / 2;
      ctx.translate(cxp, cyp);
      ctx.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p);
      ctx.translate(-cxp, -cyp);
      roundRectPath(ctx, x, y, cw, cw, 12);
      ctx.clip();
      if (img) {
        drawPhotoCover(ctx, img, x, y, cw, cw, { zoom: 1.02 });
      } else {
        ctx.fillStyle = withFallbackColor(i);
        ctx.fillRect(x, y, cw, cw);
      }
      ctx.restore();
    }

    // Bottom tab bar.
    fillRR(ctx, 0, H - 150, W, 150, 0, dark ? "rgba(28,28,30,0.92)" : "rgba(249,249,249,0.94)");
    const tw = W / TABS.length;
    TABS.forEach((label, i) => {
      const cx = tw * i + tw / 2;
      const active = i === 0;
      const col = active ? accent : pal.gray;
      // Simple icon: dot for active, small rounded square for others.
      if (active) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx, H - 104, 12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        fillRR(ctx, cx - 12, H - 116, 24, 24, 6, col);
      }
      drawText(ctx, label, cx, H - 62, { size: 20 * S, weight: 600, color: col, align: "center", baseline: "middle", maxWidth: tw - 16 });
    });

    ctx.restore();
    closeScene(sc);
  },
});

function withFallbackColor(i: number): string {
  const c = ["#c7d2fe", "#fbcfe8", "#bbf7d0", "#fde68a", "#bae6fd", "#e9d5ff"];
  return c[i % c.length];
}
