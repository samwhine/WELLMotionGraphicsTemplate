import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, strokeRR, withAlpha, type GlyphName } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

function widgetStatusBar(ctx: CanvasRenderingContext2D, W: number, clock: string, color: string): void {
  drawText(ctx, clock, 56, 82, { size: 36, weight: 600, color, baseline: "middle", maxWidth: 200 });
  const x = W - 196;
  for (let i = 0; i < 4; i++) fillRR(ctx, x + i * 11, 76 - i * 5, 7, 12 + i * 5, 2, color);
  const wx = x + 78;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const r of [10, 19, 28]) {
    ctx.beginPath();
    ctx.arc(wx, 102, r, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.restore();
  fillCircle(ctx, wx, 100, 4.5, color);
  ctx.save();
  ctx.strokeStyle = withAlpha(color, 0.5);
  ctx.lineWidth = 3;
  roundRectPath(ctx, x + 132, 68, 46, 24, 8);
  ctx.stroke();
  ctx.restore();
  fillRR(ctx, x + 136, 72, 32, 16, 4, color);
  fillRR(ctx, x + 181, 76, 4, 8, 2, withAlpha(color, 0.5));
}

export const iosWidget: TemplateDef = defineTemplate({
  id: "ios-widget",
  omitFields: ["color"],
  name: "Home screen + iOS widgets",
  category: "notification",
  categoryLabel: "Notification",
  description: "An iOS-style home screen with weather and calendar widgets, a grid of app icons, and a dock, all appearing in spring order.",
  schema: [
    { key: "city", label: "City", type: "text", group: "Content" },
    { key: "temperature", label: "Temperature", type: "text", group: "Content", placeholder: "28°" },
    { key: "condition", label: "Condition", type: "text", group: "Content" },
    { key: "range", label: "Highest/lowest", type: "text", group: "Content" },
    { key: "day", label: "Day", type: "text", group: "Content" },
    { key: "date", label: "Date", type: "text", group: "Content" },
    { key: "clock", label: "Clock status bar", type: "text", group: "Content" },
    { key: "screen", label: "Phone screen", type: "select", group: "Style", options: [{ value: "full", label: "Full screen (wallpaper)" }, { value: "bare", label: "Widgets only (no phone)" }] },
    { key: "widgetRadius", label: "Widget corner radius", type: "slider", group: "Style", min: 28, max: 72, step: 1 },
    { key: "showDock", label: "Dock", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    city: "Jakarta",
    temperature: "28°",
    condition: "Sunny cloudy",
    range: "H:31°  L:24°",
    day: "SELASA",
    date: "31",
    clock: "9:41",
    screen: "full",
    duration: 4.8,
    enter: "fade",
    enterDur: 0.35,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
    widgetRadius: 58,
    showDock: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const bare = str(c.params, "screen", "full") === "bare";
    const sc = openScene(c, 0.4615, bare ? { panel: false } : {});
    const { ctx, W, H, t, avail, spring, theme } = sc;
    const pal = iosPalette(theme);
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const city = str(c.params, "city", "Jakarta");
    const temperature = str(c.params, "temperature", "28°");
    const condition = str(c.params, "condition", "Cerah berawan");
    const range = str(c.params, "range", "H:31°  L:24°");
    const day = str(c.params, "day", "SELASA");
    const date = str(c.params, "date", "31");
    const clock = str(c.params, "clock", "9:41");
    const widgetRadius = Math.max(20, Math.min(72, num(c.params, "widgetRadius", 58)));
    const showDock = bool(c.params, "showDock", true);

    if (!bare) {
      clipCard(sc, 44);
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();

      // Wallpaper.
      const g = linearGradient(ctx, 0, 0, W, H, [
        [0, "#101f52"],
        [0.42, "#40308f"],
        [0.75, "#9a3579"],
        [1, "#d9683f"],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
      const blob = ctx.createRadialGradient(760, 1300, 0, 760, 1300, 560);
      blob.addColorStop(0, "rgba(255,159,10,0.3)");
      blob.addColorStop(1, "rgba(255,159,10,0)");
      ctx.fillStyle = blob;
      ctx.fillRect(0, 0, W, H);

      widgetStatusBar(ctx, W, clock, "#ffffff");

    }

    const pop = (i: number): number => clamp01(springProgress(t, at(0.08 + i * 0.05), spring, 0.55));

    // Weather widget.
    const w1 = pop(0);
    if (w1 > 0.002) {
      ctx.save();
      ctx.globalAlpha *= w1;
      const wx = 44;
      const wy = 150;
      const ww = 440;
      const wh = 440;
      const wg = linearGradient(ctx, wx, wy, wx + ww, wy + wh, [
        [0, "#1f7fe0"],
        [0.55, "#3aa0e8"],
        [1, "#1a5fb4"],
      ]);
      ctx.translate(wx + ww / 2, wy + wh / 2);
      ctx.scale(0.9 + 0.1 * w1, 0.9 + 0.1 * w1);
      ctx.translate(-(wx + ww / 2), -(wy + wh / 2));
      fillRR(ctx, wx, wy, ww, wh, widgetRadius, wg);
      strokeRR(ctx, wx + 1, wy + 1, ww - 2, wh - 2, Math.max(1, widgetRadius - 1), "rgba(255,255,255,0.18)", 2);
      drawText(ctx, city, wx + 36, wy + 64, { size: 36, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: 320 });
      drawText(ctx, temperature, wx + 34, wy + 168, { size: 112, weight: 600, color: "#ffffff", baseline: "middle", maxWidth: 320 });
      fillCircle(ctx, wx + ww - 92, wy + 96, 34, pal.yellow);
      fillCircle(ctx, wx + ww - 72, wy + 88, 26, "rgba(58,160,232,0.9)");
      drawText(ctx, condition, wx + 38, wy + 280, { size: 30, weight: 600, color: "rgba(255,255,255,0.92)", baseline: "middle", maxWidth: 360 });
      drawText(ctx, range, wx + 38, wy + 330, { size: 28, weight: 500, color: "rgba(255,255,255,0.72)", baseline: "middle", maxWidth: 360 });
      ctx.restore();
    }

    // Calendar widget.
    const w2 = pop(1);
    if (w2 > 0.002) {
      ctx.save();
      ctx.globalAlpha *= w2;
      const wx = 512;
      const wy = 150;
      const ww = 444;
      const wh = 440;
      ctx.translate(wx + ww / 2, wy + wh / 2);
      ctx.scale(0.9 + 0.1 * w2, 0.9 + 0.1 * w2);
      ctx.translate(-(wx + ww / 2), -(wy + wh / 2));
      fillRR(ctx, wx, wy, ww, wh, widgetRadius, "rgba(249,249,249,0.94)");
      drawText(ctx, day, wx + ww / 2, wy + 84, { size: 36, weight: 700, color: pal.red, align: "center", baseline: "middle", maxWidth: 360, tracking: 2 });
      drawText(ctx, date, wx + ww / 2, wy + 250, { size: 190, weight: 600, color: "#1c1c1e", align: "center", baseline: "middle", maxWidth: 380 });
      ctx.restore();
    }

    // App grid (4 x 2).
    const apps: { label: string; glyph: GlyphName; c1: string; c2: string }[] = [
      { label: "Messages", glyph: "comment", c1: "#34c759", c2: "#1f9e46" },
      { label: "Mail", glyph: "send", c1: "#0a84ff", c2: "#0063d1" },
      { label: "Photo", glyph: "image", c1: "#ff9500", c2: "#ff2d55" },
      { label: "Camera", glyph: "camera", c1: "#636366", c2: "#3a3a3c" },
      { label: "Music", glyph: "play", c1: "#ff2d55", c2: "#d81b60" },
      { label: "Map", glyph: "home", c1: "#30d158", c2: "#0f9d58" },
      { label: "Calendar", glyph: "star", c1: "#ffffff", c2: "#f2f2f7" },
      { label: "Settings", glyph: "more", c1: "#8e8e93", c2: "#636366" },
    ];
    const gridTop = 640;
    const cellW = 230;
    const startX = (W - cellW * 4) / 2 + cellW / 2;
    apps.forEach((a, i) => {
      const p = pop(2 + i);
      if (p <= 0.002) return;
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = startX + col * cellW;
      const cy = gridTop + row * 300 + 70;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(cx, cy);
      ctx.scale(0.75 + 0.25 * Math.min(1.04, p), 0.75 + 0.25 * Math.min(1.04, p));
      ctx.translate(-cx, -cy);
      const og = linearGradient(ctx, cx - 62, cy - 62, cx + 62, cy + 62, [
        [0, a.c1],
        [1, a.c2],
      ]);
      fillRR(ctx, cx - 62, cy - 62, 124, 124, 32, og);
      drawGlyph(ctx, a.glyph, cx, cy, 62, a.c1 === "#ffffff" ? "#1c1c1e" : "#ffffff", 4);
      drawText(ctx, a.label, cx, cy + 96, { size: 24, weight: 500, color: "rgba(255,255,255,0.92)", align: "center", baseline: "middle", maxWidth: 210 });
      ctx.restore();
    });

    // Dock.
    const dock = pop(11);
    if (dock > 0.002 && showDock) {
      ctx.save();
      ctx.globalAlpha *= dock;
      const dy = H - 280;
      fillRR(ctx, 44, dy, W - 88, 190, 56, "rgba(120,120,128,0.32)");
      const dockApps: { glyph: GlyphName; c1: string; c2: string }[] = [
        { glyph: "phone", c1: "#34c759", c2: "#1f9e46" },
        { glyph: "comment", c1: "#34c759", c2: "#1f9e46" },
        { glyph: "send", c1: "#0a84ff", c2: "#0063d1" },
        { glyph: "play", c1: "#ff2d55", c2: "#d81b60" },
      ];
      dockApps.forEach((a, i) => {
        const cx = 44 + 110 + i * ((W - 88 - 220) / 3);
        const cy = dy + 95;
        const dg = linearGradient(ctx, cx - 54, cy - 54, cx + 54, cy + 54, [
          [0, a.c1],
          [1, a.c2],
        ]);
        fillRR(ctx, cx - 54, cy - 54, 108, 108, 28, dg);
        drawGlyph(ctx, a.glyph, cx, cy, 54, "#ffffff", 4);
      });
      ctx.restore();
    }

    if (!bare) fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.8)");
    closeScene(sc);
  },
});
