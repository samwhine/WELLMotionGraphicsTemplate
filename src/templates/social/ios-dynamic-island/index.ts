import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawPhotoCover, drawText, fillCircle, fillRR, linearGradient, roundRectPath, strokeRR, withAlpha } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

type IslandMode = "music" | "timer" | "call";

export const iosDynamicIsland: TemplateDef = defineTemplate({
  id: "ios-dynamic-island",
  name: "iOS Dynamic Island",
  category: "social",
  categoryLabel: "Social",
  description:
    "Dynamic Island live activity: the black pill swells open with a spring, shows music, a timer or a call with live detail, then collapses back into the island.",
  schema: [
    {
      key: "mode",
      label: "Live activity",
      type: "select",
      group: "Content",
      options: [
        { value: "music", label: "Now Playing" },
        { value: "timer", label: "Timer" },
        { value: "call", label: "Call" },
      ],
    },
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "subtitle", label: "Subtitle", type: "text", group: "Content" },
    { key: "value", label: "Value (time)", type: "text", group: "Content", placeholder: "1:24" },
    { key: "hold", label: "Expanded hold (s)", type: "slider", group: "Motion", min: 0.6, max: 4, step: 0.1 },
    { key: "showStatusBar", label: "Show status bar", type: "boolean", group: "Style" },
    { key: "equalizer", label: "Show music equalizer", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#fa2a55",
    mode: "music",
    title: "Golden Hour",
    subtitle: "Sinta Prameswari",
    value: "1:24",
    hold: 2.2,
    showStatusBar: true,
    equalizer: true,
    duration: 5,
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
    const ts = timeScale(avail, 4.4);
    const at = (sec: number) => sec * ts;
    const modeRaw = str(c.params, "mode", "music");
    const mode: IslandMode = modeRaw === "timer" || modeRaw === "call" ? modeRaw : "music";
    const title = str(c.params, "title", "Golden Hour").trim();
    const subtitle = str(c.params, "subtitle", "").trim();
    const value = str(c.params, "value", "1:24").trim();
    const hold = Math.max(0.4, num(c.params, "hold", 2.2)) * ts;
    const showStatusBar = c.params.showStatusBar !== false;
    const equalizer = c.params.equalizer !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    // iOS wallpaper.
    const g = linearGradient(ctx, 0, 0, W * 0.8, H, [
      [0, "#0b1c45"],
      [0.4, "#3b2a86"],
      [0.74, "#8a2f72"],
      [1, "#d2603f"],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const b1 = ctx.createRadialGradient(820, 300, 0, 820, 300, 460);
    b1.addColorStop(0, "rgba(255,159,10,0.4)");
    b1.addColorStop(1, "rgba(255,159,10,0)");
    ctx.fillStyle = b1;
    ctx.fillRect(0, 0, W, H);

    // Status bar.
    if (showStatusBar) {
      drawText(ctx, "9:41", 56, 78, { size: 36 * S, weight: 600, color: "#ffffff", baseline: "middle", maxWidth: 200 });
      // Signal, wifi, battery (simple).
      for (let i = 0; i < 4; i++) fillRR(ctx, 700 + i * 11, 74 - i * 5, 7, 12 + i * 5, 2, "#ffffff");
      fillRR(ctx, 760, 64, 40, 20, 6, withAlpha("#ffffff", 0.5));
      fillRR(ctx, 764, 68, 30, 12, 4, "#ffffff");
    }

    // 2. Expand timeline: open -> hold -> close.
    const openAt = at(0.18);
    const closeAt = openAt + 0.75 * ts + hold;
    const openP = clamp01(springProgress(t, openAt, spring, 0.62));
    const closeP = ease("expo-in", clamp01((t - closeAt) / (0.45 * ts)));
    const k = Math.max(0, Math.min(1.06, openP)) * (1 - closeP);

    // Island geometry: pill -> capsule.
    const cw = 268;
    const chh = 76;
    const ew = 900;
    const eh = 196;
    const iw = cw + (ew - cw) * k;
    const ih = chh + (eh - chh) * k;
    const ix = (W - iw) / 2;
    const iy = 30 + (k * 14);

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 34 * k;
    ctx.shadowOffsetY = 12 * k;
    fillRR(ctx, ix, iy, iw, ih, Math.min(ih / 2, 64), "#000000");
    ctx.restore();

    // Expanded content fades in after the shape is mostly open.
    const contentA = clamp01((k - 0.55) / 0.35) * (1 - closeP);
    if (contentA > 0.002) {
      ctx.save();
      ctx.globalAlpha *= contentA;
      const cy = iy + ih / 2;
      const left = ix + 34;
      if (mode === "music") {
        // Album art.
        fillRR(ctx, left, cy - 70, 140, 140, 30, linearGradient(ctx, left, cy - 70, left + 140, cy + 70, [
          [0, pal.orange],
          [0.5, pal.pink],
          [1, pal.purple],
        ]));
        drawGlyph(ctx, "play", left + 70, cy, 52, "#ffffff", 2);
        drawText(ctx, title, left + 168, cy - 26, { size: 36 * S, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: 380 });
        drawText(ctx, subtitle, left + 168, cy + 22, { size: 26 * S, weight: 500, color: "rgba(235,235,245,0.62)", baseline: "middle", maxWidth: 380 });
        if (equalizer) {
          // Equalizer.
          for (let i = 0; i < 7; i++) {
            const hh = 14 + 34 * Math.abs(Math.sin(t * 6 + i * 1.15));
            fillRR(ctx, left + 168 + i * 16, cy + 62 - hh / 2, 9, hh, 4.5, withAlpha(accent, 0.95));
          }
          // Waveform on the right.
          for (let i = 0; i < 22; i++) {
            const hh = 10 + 70 * Math.abs(Math.sin(i * 0.9 + t * 3) * Math.cos(i * 0.27));
            fillRR(ctx, ix + iw - 300 + i * 12, cy - hh / 2, 5, hh, 2.5, withAlpha("#ffffff", 0.75));
          }
        }
      } else if (mode === "timer") {
        // Ring.
        const r = 70;
        const ringX = left + r + 8;
        ctx.save();
        ctx.strokeStyle = withAlpha(pal.orange, 0.25);
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(ringX, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = pal.orange;
        ctx.lineCap = "round";
        ctx.beginPath();
        const frac = 0.35 + 0.35 * ease("ease-out", clamp01((t - openAt) / (ts * 1.4)));
        ctx.arc(ringX, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();
        ctx.restore();
        drawGlyph(ctx, "bell", ringX, cy, 46, pal.orange, 4);
        drawText(ctx, value, left + 190, cy - 26, { size: 62 * S, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: 300, tracking: -1.5 });
        drawText(ctx, title, left + 190, cy + 42, { size: 28 * S, weight: 500, color: "rgba(235,235,245,0.64)", baseline: "middle", maxWidth: 420 });
        // End / snooze hint chips.
        fillRR(ctx, ix + iw - 290, cy - 34, 110, 68, 34, withAlpha(pal.orange, 0.9));
        drawText(ctx, "Stop", ix + iw - 235, cy, { size: 26 * S, weight: 700, color: "#1c1c1e", align: "center", baseline: "middle", maxWidth: 90 });
        fillRR(ctx, ix + iw - 168, cy - 34, 120, 68, 34, "rgba(255,255,255,0.16)");
        drawText(ctx, "Snooze", ix + iw - 108, cy, { size: 26 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 100 });
      } else {
        // Call: tiny avatar + name + accept/decline.
        const avR = 54;
        fillCircle(ctx, left + avR, cy, avR, pal.green);
        drawText(ctx, initials(title), left + avR, cy + 2, { size: 40 * S, weight: 700, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 100 });
        drawText(ctx, title, left + avR * 2 + 28, cy - 24, { size: 36 * S, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: 380 });
        drawText(ctx, subtitle || "mobile", left + avR * 2 + 28, cy + 22, { size: 25 * S, weight: 500, color: "rgba(235,235,245,0.62)", baseline: "middle", maxWidth: 380 });
        const bx = ix + iw - 150;
        fillCircle(ctx, bx, cy, 44, "#ff453a");
        drawGlyph(ctx, "phone-down", bx, cy, 40, "#ffffff", 5);
        fillCircle(ctx, bx + 100, cy, 44, pal.green);
        drawGlyph(ctx, "phone", bx + 100, cy, 40, "#ffffff", 5);
      }
      ctx.restore();
    }

    // Home indicator.
    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.75)");
    ctx.restore();
    void roundRectPath;
    void strokeRR;
    void drawPhotoCover;
    closeScene(sc);
  },
});

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
