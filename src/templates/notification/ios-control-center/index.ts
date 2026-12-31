import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

function wifiGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.13;
  ctx.lineCap = "round";
  for (const f of [0.6, 0.38, 0.17]) {
    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.36, size * f, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.restore();
  fillCircle(ctx, cx, cy + size * 0.36, size * 0.09, color);
}

function bluetoothGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const s = size * 0.5;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.11;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.42, cy - s * 0.5);
  ctx.lineTo(cx + s * 0.42, cy + s * 0.28);
  ctx.lineTo(cx, cy + s);
  ctx.lineTo(cx, cy - s);
  ctx.lineTo(cx + s * 0.42, cy - s * 0.28);
  ctx.lineTo(cx - s * 0.42, cy + s * 0.5);
  ctx.stroke();
  ctx.restore();
}

function cellGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  for (let i = 0; i < 4; i++) {
    const h = size * (0.16 + i * 0.13);
    fillRR(ctx, cx - size * 0.36 + i * size * 0.2, cy + size * 0.3 - h, size * 0.13, h, size * 0.045, i < 3 ? color : "rgba(255,255,255,0.25)");
  }
}

function toggleCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, on: number, color: string, drawIcon: (c: string) => void): void {
  fillCircle(ctx, cx, cy, r, "rgba(120,120,128,0.4)");
  if (on > 0.001) {
    ctx.save();
    ctx.globalAlpha *= on;
    fillCircle(ctx, cx, cy, r, color);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= on;
    drawIcon("#ffffff");
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= 1 - on;
  drawIcon("#ffffff");
  ctx.restore();
}

export const iosControlCenter: TemplateDef = defineTemplate({
  id: "ios-control-center",
  omitFields: ["color", "fontSize"],
  name: "iOS Control Center",
  category: "notification",
  categoryLabel: "Notification",
  description: "iOS-style Control Center: connectivity block, music cards, brightness & volume sliders and hotkeys with sequential spring animations.",
  schema: [
    { key: "wifiOn", label: "Wi-Fi is on", type: "boolean", group: "Content" },
    { key: "brightness", label: "Brightness", type: "slider", group: "Content", min: 0, max: 100, step: 1 },
    { key: "volume", label: "Volumes", type: "slider", group: "Content", min: 0, max: 100, step: 1 },
    { key: "track", label: "Song title", type: "text", group: "Content" },
    { key: "artist", label: "Artist", type: "text", group: "Content" },
    { key: "screen", label: "Phone screen", type: "select", group: "Style", options: [{ value: "full", label: "Full screen (wallpaper)" }, { value: "bare", label: "Tiles only (no phone)" }] },
    { key: "tileRadius", label: "Tile corner radius", type: "slider", group: "Style", min: 24, max: 72, step: 1 },
    { key: "showEqualizer", label: "Music equalizer", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    screen: "full",
    wifiOn: true,
    brightness: 72,
    volume: 46,
    track: "Golden Hour",
    artist: "Sinta Prameswari",
    duration: 4.6,
    enter: "fade",
    enterDur: 0.35,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
    tileRadius: 56,
    showEqualizer: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const bare = str(c.params, "screen", "full") === "bare";
    const sc = openScene(c, 0.4615, bare ? { panel: false } : {});
    const { ctx, W, H, t, avail, spring, theme } = sc;
    const pal = iosPalette(theme);
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const wifiOn = c.params.wifiOn !== false;
    const bright = Math.max(0, Math.min(100, num(c.params, "brightness", 72))) / 100;
    const vol = Math.max(0, Math.min(100, num(c.params, "volume", 46))) / 100;
    const track = str(c.params, "track", "Golden Hour");
    const artist = str(c.params, "artist", "Sinta Prameswari");
    const tileRadius = Math.max(16, Math.min(72, num(c.params, "tileRadius", 56)));
    const showEqualizer = bool(c.params, "showEqualizer", true);

    if (!bare) {
      clipCard(sc, 44);
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();

      // Blurred wallpaper backdrop.
      const g = linearGradient(ctx, 0, 0, W, H, [
        [0, "#22357e"],
        [0.5, "#5a3aa0"],
        [1, "#a43d78"],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
      const b1 = ctx.createRadialGradient(820, 200, 0, 820, 200, 480);
      b1.addColorStop(0, "rgba(255,159,10,0.3)");
      b1.addColorStop(1, "rgba(255,159,10,0)");
      ctx.fillStyle = b1;
      ctx.fillRect(0, 0, W, H);

      // Glass overlay behind the tiles.
      ctx.fillStyle = "rgba(10,10,16,0.22)";
      ctx.fillRect(0, 0, W, H);

    }

    const pop = (i: number): number => clamp01(springProgress(t, at(0.05 + i * 0.055), spring, 0.5));
    const tile = (x: number, y: number, w: number, h: number, i: number, fill: string, r = tileRadius): void => {
      const p = pop(i);
      if (p <= 0.002) return;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(x + w / 2, y + h / 2);
      const s = 0.9 + 0.1 * Math.min(1.02, p);
      ctx.scale(s, s);
      ctx.translate(-(x + w / 2), -(y + h / 2));
      fillRR(ctx, x, y, w, h, r, fill);
      strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, r - 1, "rgba(255,255,255,0.12)", 2);
      ctx.restore();
    };

    const glass = "rgba(120,120,128,0.42)";

    // Connectivity tile (2x2).
    tile(40, 110, 440, 440, 0, glass);
    if (pop(0) > 0.5) {
      const on = wifiOn ? clamp01((t - at(0.85)) / 0.25) : 0;
      toggleCircle(ctx, 172, 258, 70, 1, pal.orange, () => drawGlyph(ctx, "send", 172, 258, 56, "#ffffff", 5));
      toggleCircle(ctx, 348, 258, 70, 1, pal.green, () => cellGlyph(ctx, 348, 258, 62, "#ffffff"));
      toggleCircle(ctx, 172, 430, 70, on, pal.blue, () => wifiGlyph(ctx, 172, 430, 62, "#ffffff"));
      toggleCircle(ctx, 348, 430, 70, 1, pal.blue, () => bluetoothGlyph(ctx, 348, 430, 60, "#ffffff"));
    }

    // Music tile.
    tile(520, 110, 440, 220, 1, glass);
    if (pop(1) > 0.5) {
      const art = linearGradient(ctx, 552, 142, 700, 290, [
        [0, pal.orange],
        [0.5, pal.pink],
        [1, pal.purple],
      ]);
      fillRR(ctx, 556, 146, 148, 148, 30, art);
      drawGlyph(ctx, "play", 630, 220, 52, "#ffffff", 2);
      drawText(ctx, track, 726, 190, { size: 32, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: 214 });
      drawText(ctx, artist, 726, 234, { size: 24, weight: 500, color: "rgba(235,235,245,0.66)", baseline: "middle", maxWidth: 214 });
      // Equalizer bars.
      if (showEqualizer) {
        for (let i = 0; i < 5; i++) {
          const hgt = 10 + 22 * Math.abs(Math.sin(t * 5 + i * 1.1));
          fillRR(ctx, 730 + i * 14, 292 - hgt, 8, hgt, 4, "rgba(255,255,255,0.7)");
        }
      }
    }

    // Small tiles: camera + timer.
    tile(520, 350, 210, 210, 2, glass);
    if (pop(2) > 0.5) drawGlyph(ctx, "camera", 625, 455, 70, "#ffffff", 5);
    tile(750, 350, 210, 210, 3, glass);
    if (pop(3) > 0.5) {
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(855, 455, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(855, 455);
      ctx.lineTo(855, 434);
      ctx.moveTo(855, 455);
      ctx.lineTo(872, 465);
      ctx.stroke();
      ctx.restore();
    }

    // Sliders: brightness + volume.
    const slTop = 610;
    const slH = H - slTop - 60;
    const slider = (x: number, i: number, frac: number, glyph: "eye" | "volume"): void => {
      const p = pop(i);
      if (p <= 0.002) return;
      const w = 220;
      ctx.save();
      ctx.globalAlpha *= p;
      fillRR(ctx, x, slTop, w, slH, w / 2, glass);
      const grow = ease("expo-out", clamp01((t - at(0.35 + i * 0.06)) / 0.6));
      const fh = Math.max(w, slH * frac * grow);
      ctx.save();
      roundRectPath(ctx, x, slTop, w, slH, w / 2);
      ctx.clip();
      fillRR(ctx, x, slTop + slH - fh, w, fh, w / 2, "#ffffff");
      ctx.restore();
      drawGlyph(ctx, glyph, x + w / 2, slTop + slH - 62, 54, "rgba(60,60,67,0.72)", 5);
      ctx.restore();
    };
    slider(40, 4, bright, "eye");
    slider(280, 5, vol, "volume");

    // Quick tiles 2x2 on the right.
    const qx = 520;
    const qw = 215;
    const qh = Math.floor((slH - 12) / 2);
    const quick: { glyph: "star" | "home" | "mic" | "lock"; label: string }[] = [
      { glyph: "star", label: "" },
      { glyph: "home", label: "" },
      { glyph: "mic", label: "" },
      { glyph: "lock", label: "" },
    ];
    quick.forEach((q, i) => {
      const x = qx + (i % 2) * (qw + 10);
      const y = slTop + Math.floor(i / 2) * (qh + 12);
      tile(x, y, qw, qh, 6 + i, glass, Math.max(12, tileRadius - 4));
      if (pop(6 + i) > 0.5) drawGlyph(ctx, q.glyph, x + qw / 2, y + qh / 2, 70, "#ffffff", 5);
    });

    // Home indicator.
    if (!bare) fillRR(ctx, W / 2 - 140, H - 34, 280, 10, 5, "rgba(255,255,255,0.78)");
    closeScene(sc);
  },
});
