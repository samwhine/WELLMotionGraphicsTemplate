import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, withAlpha, type GlyphName } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

const GRID: { glyph: GlyphName; c1: string; c2: string }[] = [
  { glyph: "comment", c1: "#34c759", c2: "#1f9e46" },
  { glyph: "send", c1: "#0a84ff", c2: "#0063d1" },
  { glyph: "image", c1: "#ff9500", c2: "#ff2d55" },
  { glyph: "play", c1: "#ff2d55", c2: "#d81b60" },
  { glyph: "home", c1: "#30d158", c2: "#0f9d58" },
  { glyph: "camera", c1: "#636366", c2: "#3a3a3c" },
];

export const iosAppOpen: TemplateDef = defineTemplate({
  id: "ios-app-open",
  name: "iOS app open transition",
  category: "social",
  categoryLabel: "Social",
  description: "Home screen tap-to-open: an app icon springs under the finger, zooms up to fill the screen, and the app interface fades in.",
  schema: [
    { key: "appName", label: "App name", type: "text", group: "Content" },
    { key: "headline", label: "Headline", type: "text", group: "Content" },
    { key: "subtitle", label: "Subtitle", type: "text", group: "Content" },
    { key: "zoomAt", label: "Zoom point (s)", type: "slider", group: "Motion", min: 0.4, max: 2.5, step: 0.05 },
    { key: "topAction", label: "Top bar action", type: "text", group: "Content" },
    { key: "cardCount", label: "Content cards", type: "slider", group: "Content", min: 0, max: 3, step: 1 },
  ],
  defaults: {
    style: "light",
    accent: "#5856d6",
    appName: "Studio",
    headline: "Your workspace",
    subtitle: "Everything in one place",
    zoomAt: 0.9,
    topAction: "Edit",
    cardCount: 3,
    duration: 4.6,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const pal = iosPalette(sc.theme);
    const ts = timeScale(avail, 4.2);
    const at = (sec: number) => sec * ts;
    const appName = str(c.params, "appName", "Studio").trim() || "Studio";
    const headline = str(c.params, "headline", "Your workspace").trim();
    const subtitle = str(c.params, "subtitle", "").trim();
    const zoomAt = Math.max(0.2, Number(c.params.zoomAt) || 0.9) * ts;
    const topAction = str(c.params, "topAction", "Edit").trim();
    const cardCount = Math.round(Math.min(3, Math.max(0, num(c.params, "cardCount", 3))));

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    const q = ease("ease-in-out", clamp01((t - zoomAt) / (0.55 * ts)));

    // ---- Home screen layer (fades as the zoom takes over).
    if (q < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - q;
      const g = linearGradient(ctx, 0, 0, W, H, [
        [0, "#1d2a5e"],
        [0.5, "#4a3aa0"],
        [1, "#a1437f"],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Status bar.
      drawText(ctx, "9:41", 56, 78, { size: 36 * S, weight: 600, color: "#ffffff", baseline: "middle", maxWidth: 200 });

      // App grid (3 columns x 2 rows), centre of the second row is the app.
      const cell = 250;
      const startX = W / 2 - ((3 - 1) * cell) / 2;
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx = startX + col * cell;
        const cy = 430 + row * cell;
        const g2 = linearGradient(ctx, cx - 66, cy - 66, cx + 66, cy + 66, [
          [0, GRID[i].c1],
          [1, GRID[i].c2],
        ]);
        fillRR(ctx, cx - 66, cy - 66, 132, 132, 34, g2);
        drawGlyph(ctx, GRID[i].glyph, cx, cy, 62, "#ffffff", 4);
      }
      // The app we are going to open (middle column, second row): show a small label.
      const iconCx = startX + cell;
      const iconCy = 430 + cell;
      drawText(ctx, appName, iconCx, iconCy + 100, { size: 26, weight: 500, color: "rgba(255,255,255,0.9)", align: "center", baseline: "middle", maxWidth: 230 });
      ctx.restore();

      // Press feedback on the app icon.
      const pressed = clamp01(springProgress(t, at(0.35), spring, 0.4));
      if (pressed > 0.002) {
        ctx.save();
        ctx.globalAlpha = (1 - q) * pressed;
        fillRR(ctx, iconCx - 66, iconCy - 66, 132, 132, 34, withAlpha(accent, 0.95));
        drawGlyph(ctx, "grid", iconCx, iconCy, 62, "#ffffff", 4);
        ctx.restore();
      }
    }

    // ---- Zooming app surface.
    if (q > 0) {
      const iconCx = W / 2;
      const iconCy = 430 + 250;
      const sx = 132 + (W - 132) * q;
      const sy = 132 + (H - 132) * q;
      const rad = 34 + (44 - 34) * q;
      ctx.save();
      ctx.globalAlpha = q;
      // Zoom from the icon center to the screen center.
      const px = iconCx + (W / 2 - iconCx) * q;
      const py = iconCy + (H / 2 - iconCy) * q;
      ctx.translate(px, py);
      ctx.scale(sx / W, sy / H);
      ctx.translate(-W / 2, -H / 2);
      ctx.fillStyle = q < 0.85 ? accent : "#f7f7fb";
      ctx.beginPath();
      ctx.roundRect(0, 0, W, H, rad);
      ctx.fill();

      // App UI fades in once the surface fills the screen.
      const inner = clamp01((q - 0.72) / 0.28);
      if (inner > 0.002) {
        ctx.save();
        ctx.globalAlpha *= inner;
        // App top bar.
        fillRR(ctx, 54, 96, 96, 96, 28, accent);
        drawGlyph(ctx, "grid", 102, 144, 44, "#ffffff", 4);
        drawText(ctx, appName, 170, 118, { size: 44 * S, weight: 800, color: "#1c1c1e", baseline: "middle", maxWidth: W - 240 });
        if (topAction) {
          drawText(ctx, topAction, W - 60, 118, { size: 30 * S, weight: 500, color: accent, align: "right", baseline: "middle", maxWidth: 160 });
        }
        if (headline) {
          drawText(ctx, headline, 54, 300, { size: 58 * S, weight: 800, color: "#1c1c1e", baseline: "middle", maxWidth: W - 108, tracking: -1.4 });
        }
        if (subtitle) {
          drawText(ctx, subtitle, 54, 372, { size: 30 * S, weight: 500, color: pal.gray, baseline: "middle", maxWidth: W - 108 });
        }
        // Cards.
        for (let i = 0; i < cardCount; i++) {
          const cy0 = 470 + i * 190;
          fillRR(ctx, 54, cy0, W - 108, 160, 36, i === 0 ? withAlpha(accent, 0.14) : "#ffffff");
          fillRR(ctx, 86, cy0 + 34, 72, 72, 20, i === 0 ? accent : "#e5e5ea");
          fillRR(ctx, 184, cy0 + 48, 300 - i * 50, 22, 11, "#d1d1d6");
          fillRR(ctx, 184, cy0 + 86, 200 - i * 30, 18, 9, "#e5e5ea");
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Home indicator.
    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, withAlpha(q > 0.6 ? "#1c1c1e" : "#ffffff", 0.6));
    ctx.restore();
    void roundRectPath;
    void fillCircle;
    void springProgress;
    closeScene(sc);
  },
});
