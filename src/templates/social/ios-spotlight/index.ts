import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, withAlpha, type GlyphName } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

const RESULTS: { name: string; sub: string; glyph: GlyphName; color: string; bg: string }[] = [
  { name: "Messages", sub: "3 unread", glyph: "comment", color: "#ffffff", bg: "#34c759" },
  { name: "Notes", sub: "Ideas for the week", glyph: "bookmark", color: "#1c1c1e", bg: "#ffcc00" },
  { name: "Photos", sub: "Recent", glyph: "image", color: "#ffffff", bg: "#ff375f" },
  { name: "Music", sub: "Golden Hour", glyph: "play", color: "#ffffff", bg: "#ff2d55" },
];

export const iosSpotlight: TemplateDef = defineTemplate({
  id: "ios-spotlight",
  name: "iOS Spotlight search",
  category: "social",
  categoryLabel: "Social",
  description: "Spotlight search over a blurred iOS wallpaper: the query types itself, then app results pop in one by one with icon, title, and subtitle.",
  schema: [
    { key: "query", label: "Search query", type: "text", group: "Content" },
    { key: "heading", label: "Section heading", type: "text", group: "Content" },
    { key: "rowCount", label: "Number of results", type: "slider", group: "Content", min: 1, max: 4, step: 1 },
    { key: "dim", label: "Backdrop dimmer", type: "slider", group: "Style", min: 0, max: 0.6, step: 0.02 },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    query: "studio",
    heading: "Siri Suggestions",
    rowCount: 4,
    dim: 0.34,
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
    const query = str(c.params, "query", "studio").trim();
    const heading = str(c.params, "heading", "Siri Suggestions").trim();
    const rowCount = Math.min(RESULTS.length, Math.max(1, Math.round(num(c.params, "rowCount", 4))));
    const dim = Math.min(0.8, Math.max(0, num(c.params, "dim", 0.34)));

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    // Blurred iOS wallpaper.
    const g = linearGradient(ctx, 0, 0, W, H, [
      [0, "#1d2a5e"],
      [0.45, "#4a3aa0"],
      [0.8, "#a1437f"],
      [1, "#d15b3f"],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
    const b1 = ctx.createRadialGradient(820, 360, 0, 820, 360, 480);
    b1.addColorStop(0, "rgba(255,159,10,0.35)");
    b1.addColorStop(1, "rgba(255,159,10,0)");
    ctx.fillStyle = b1;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = withAlpha("#0a0a14", dim);
    ctx.fillRect(0, 0, W, H);

    // Search field with typing query.
    const fx = 60;
    const fy = 200;
    const fw = W - 120;
    const fh = 104;
    fillRR(ctx, fx, fy, fw, fh, 52, "rgba(255,255,255,0.24)");
    drawGlyph(ctx, "search", fx + 56, fy + fh / 2, 40, "rgba(255,255,255,0.75)", 4);
    const typed = query.slice(0, Math.floor(clamp01((t - at(0.12)) / 0.9) * query.length));
    drawText(ctx, typed, fx + 104, fy + fh / 2, {
      size: 38 * S,
      weight: 500,
      color: "#ffffff",
      baseline: "middle",
      maxWidth: fw - 140,
    });
    // Blinking caret.
    if (typed.length < query.length || Math.floor(t * 2) % 2 === 0) {
      const tw = typed ? Math.min(fw - 140, typed.length * 24 * S) : 6;
      const cx = fx + 104 + tw + 4;
      ctx.fillStyle = withAlpha("#ffffff", 0.9);
      ctx.fillRect(cx, fy + 28, 3, fh - 56);
    }

    // Section heading.
    const headIn = clamp01((t - at(0.6)) / 0.4);
    if (heading) {
      drawText(ctx, heading, 86, fy + fh + 60, {
        size: 28 * S,
        weight: 700,
        color: "rgba(235,235,245,0.78)",
        baseline: "middle",
        maxWidth: W - 160,
        alpha: headIn,
      });
    }

    // App rows.
    const rowY0 = fy + fh + 110;
    RESULTS.slice(0, rowCount).forEach((r, i) => {
      const p = clamp01(springProgress(t, at(0.72 + i * 0.14), spring, 0.5));
      if (p <= 0.002) return;
      const ry = rowY0 + i * 124;
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 1.6);
      ctx.translate(0, (1 - p) * 30);
      fillRR(ctx, 60, ry, W - 120, 108, 34, "rgba(255,255,255,0.16)");
      fillRR(ctx, 60 + 26, ry + 14, 80, 80, 22, r.bg);
      drawGlyph(ctx, r.glyph, 60 + 26 + 40, ry + 54, 40, r.color, 4);
      drawText(ctx, r.name, 60 + 128, ry + 40, {
        size: 34 * S,
        weight: 600,
        color: "#ffffff",
        baseline: "middle",
        maxWidth: W - 380,
      });
      drawText(ctx, r.sub, 60 + 128, ry + 78, {
        size: 24 * S,
        weight: 500,
        color: "rgba(235,235,245,0.62)",
        baseline: "middle",
        maxWidth: W - 380,
      });
      ctx.restore();
    });

    // Home indicator.
    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.7)");
    ctx.restore();
    void accent;
    void pal;
    void fillCircle;
    closeScene(sc);
  },
});
