/**
 * Shared drawing helpers for mockup, title, tutorial and background templates.
 * Pure canvas 2D: no DOM APIs beyond what a CanvasRenderingContext2D already is.
 */
import { clamp01 } from "../../engine/easing";
import {
  drawText,
  fillCircle,
  fillRR,
  linearGradient,
  roundRectPath,
  strokeRR,
  withAlpha,
} from "../../engine/draw";
import type { Theme } from "../../engine/types";
import { iosPalette } from "./ios-kit";

export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Generic phone body (no brand marks). Returns the usable screen rect for the caller to fill. */
export function drawPhoneFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: Theme,
  opts: { radiusRatio?: number; shadow?: boolean } = {},
): ScreenRect {
  const r = w * (opts.radiusRatio ?? 0.155);
  const pal = iosPalette(theme);
  const body = linearGradient(ctx, x, y, x + w, y + h, [
    [0, theme.dark ? "#48484a" : "#e5e5ea"],
    [0.5, theme.dark ? "#2c2c2e" : "#c7c7cc"],
    [1, theme.dark ? "#3a3a3c" : "#d1d1d6"],
  ]);
  if (opts.shadow !== false) {
    ctx.save();
    ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.6)" : "rgba(0,0,0,0.22)";
    ctx.shadowBlur = w * 0.2;
    ctx.shadowOffsetY = h * 0.035;
    fillRR(ctx, x, y, w, h, r, theme.dark ? "#2c2c2e" : "#d1d1d6");
    ctx.restore();
  }
  fillRR(ctx, x, y, w, h, r, body);
  // Side buttons (titanium).
  const btn = theme.dark ? "#636366" : "#aeaeb2";
  fillRR(ctx, x - w * 0.012, y + h * 0.18, w * 0.02, h * 0.07, w * 0.012, btn);
  fillRR(ctx, x - w * 0.012, y + h * 0.28, w * 0.02, h * 0.1, w * 0.012, btn);
  fillRR(ctx, x + w - w * 0.008, y + h * 0.24, w * 0.02, h * 0.12, w * 0.012, btn);

  const inset = w * 0.032;
  const sx = x + inset;
  const sy = y + inset;
  const sw = w - inset * 2;
  const sh = h - inset * 2;
  const sr = Math.max(4, r - inset);
  fillRR(ctx, sx, sy, sw, sh, sr, "#000000");

  ctx.save();
  roundRectPath(ctx, sx, sy, sw, sh, sr);
  ctx.clip();
  // Screen placeholder: iOS wallpaper gradient; caller covers or draws over it.
  const g = linearGradient(ctx, sx, sy, sx + sw, sy + sh, [
    [0, pal.blue],
    [0.55, pal.indigo],
    [1, pal.purple],
  ]);
  ctx.fillStyle = g;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();

  // Dynamic Island.
  const pillW = sw * 0.3;
  const pillH = Math.max(10, h * 0.028);
  fillRR(ctx, x + w / 2 - pillW / 2, sy + pillH * 0.5, pillW, pillH, pillH / 2, "#000000");
  // Home indicator.
  fillRR(ctx, x + w / 2 - sw * 0.16, y + h - inset - Math.max(4, h * 0.009), sw * 0.32, Math.max(4, h * 0.009), 999, theme.dark ? "rgba(255,255,255,0.72)" : "rgba(0,0,0,0.42)");
  // Rim highlight.
  strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, r - 1, theme.dark ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.5)", Math.max(1.5, w * 0.008));
  return { x: sx, y: sy, w: sw, h: sh };
}

/** Generic browser window chrome. Returns the content rect under the toolbar. */
export function drawBrowserFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  url: string,
  theme: Theme,
  accent: string,
): ScreenRect {
  const r = Math.min(w, h) * 0.045;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.32)";
  ctx.shadowBlur = Math.min(w, h) * 0.07;
  ctx.shadowOffsetY = Math.min(w, h) * 0.025;
  fillRR(ctx, x, y, w, h, r, theme.surfaceSolid);
  ctx.restore();
  fillRR(ctx, x, y, w, h, r, theme.isGlass ? "rgba(18,20,28,0.72)" : theme.surfaceSolid);
  const barH = Math.max(34, h * 0.1);
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = theme.isGlass ? "rgba(255,255,255,0.06)" : theme.mode === "light" ? "#f2f2f7" : theme.surface2;
  ctx.fillRect(x, y, w, barH);
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + barH);
  ctx.lineTo(x + w, y + barH);
  ctx.stroke();
  ctx.restore();

  const dotR = barH * 0.12;
  const dots = ["#ff3b30", "#ffcc00", "#34c759"];
  for (let i = 0; i < 3; i++) {
    fillCircle(ctx, x + barH * 0.42 + i * dotR * 3.4, y + barH / 2, dotR, dots[i]);
  }
  const urlX = x + barH * 1.85;
  const urlW = w - barH * 2.2;
  const urlH = barH * 0.62;
  fillRR(ctx, urlX, y + (barH - urlH) / 2, urlW, urlH, urlH / 2, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface);
  // lock dot + url text
  fillCircle(ctx, urlX + urlH * 0.5, y + barH / 2, dotR * 0.72, withAlpha(accent, 0.9));
  drawText(ctx, url, urlX + urlH * 0.95, y + barH / 2, {
    size: Math.max(11, barH * 0.4),
    weight: 500,
    color: theme.muted,
    baseline: "middle",
    maxWidth: urlW - urlH * 1.3,
  });
  strokeRR(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r, theme.border, 1.5);
  return { x, y: y + barH, w, h: h - barH };
}

/** Three bouncing typing dots. */
export function drawTypingDots(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  color: string,
  r = 6,
  alpha = 1,
): void {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const ph = t * 5.2 - i * 0.7;
    const lift = Math.max(0, Math.sin(ph)) * r * 1.3;
    ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.max(0, Math.sin(ph)));
    fillCircle(ctx, x + i * r * 2.9, y - lift, r, color);
  }
  ctx.restore();
}

/** Small radial burst of particles (likes / reactions). */
export function drawBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  at: number,
  accent: string,
  size = 160,
  count = 12,
): void {
  const life = t - at;
  if (life < 0 || life > 0.9) return;
  const p = clamp01(life / 0.9);
  const eased = 1 - Math.pow(1 - p, 3);
  const colors = [accent, "#ff9f0a", "#ff375f", "#30d158", "#5e5ce6", "#ffd60a"];
  ctx.save();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.35;
    const dist = size * (0.45 + 0.7 * eased) * (0.75 + ((i * 37) % 11) / 22);
    const r = size * 0.055 * (1 - p * 0.7) * (0.7 + ((i * 13) % 5) / 8);
    ctx.globalAlpha = (1 - p) * 0.95;
    if (i % 3 === 0) {
      fillCircle(ctx, cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, r * 0.9, colors[i % colors.length]);
    } else {
      ctx.save();
      ctx.translate(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist);
      ctx.rotate(a + p * 2.4);
      fillRR(ctx, -r, -r * 0.55, r * 2, r * 1.1, r * 0.3, colors[i % colors.length]);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Soft pulsing ring used to point at a target. */
export function drawPulseRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  t: number,
  color: string,
  width = 4,
  period = 1.4,
): void {
  const p = ((t % period) + period) % period / period;
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.7;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(cx, cy, r + r * 0.55 * p, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Star burst shape (sparkle). */
export function drawSpark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  points = 4,
): void {
  if (r <= 0.2) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const total = points * 2;
  for (let k = 0; k < total; k++) {
    const rr = k % 2 === 0 ? r : r * 0.28;
    const a = (k * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
