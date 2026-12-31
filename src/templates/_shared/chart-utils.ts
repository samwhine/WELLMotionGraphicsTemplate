import { clamp, clamp01, ease } from "../../engine/easing";
import { drawPanel, drawText, withAlpha } from "../../engine/draw";
import { bool, fontScale, str } from "../../engine/schema";
import type { ContentTiming } from "../../engine/timing";
import { textColor } from "../../engine/theme";
import type { RenderContext, Theme } from "../../engine/types";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
}

/** Parses a comma / whitespace / semicolon separated list of numbers. */
export function parseNums(s: string): number[] {
  if (typeof s !== "string") return [];
  return s
    .split(/[;,\s]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));
}

/** Parses a comma separated list of labels, trimmed and non-empty. */
export function parseLabels(s: string): string[] {
  if (typeof s !== "string") return [];
  return s
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Parses "open,high,low,close; open,high,low,close; ..." into sanitized candles. */
export function parseCandles(s: string): Candle[] {
  const out: Candle[] = [];
  if (typeof s !== "string") return out;
  for (const part of s.split(";")) {
    const v = parseNums(part);
    if (v.length < 4) continue;
    const open = v[0];
    const close = v[3];
    const high = Math.max(v[1], open, close);
    const low = Math.min(v[2], open, close);
    out.push({ open, high, low, close });
    if (out.length >= 60) break;
  }
  return out;
}

/** Indonesian-style number formatting: "." thousands, "," decimals. */
export function formatNum(n: number, decimals = 0): string {
  if (!Number.isFinite(n)) return "0";
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(Math.max(0, Math.min(4, decimals)));
  const [intPart, decPart] = fixed.split(".");
  let out = "";
  for (let i = 0; i < intPart.length; i++) {
    if (i > 0 && (intPart.length - i) % 3 === 0) out += ".";
    out += intPart[i];
  }
  return (neg ? "-" : "") + out + (decPart ? "," + decPart : "");
}

/** Rounds a max value up to a friendly axis ceiling. */
export function niceMax(max: number): number {
  if (!Number.isFinite(max) || max <= 0) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / mag;
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const s = steps.find((v) => n <= v + 1e-9) ?? 10;
  return s * mag;
}

/* ------------------------------- colour helpers ------------------------------- */

function hexToRgb(hex: string): [number, number, number] | null {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((ch) => ch + ch).join("");
  if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return null;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 1) + 1) % 1;
  const ss = clamp(s, 0, 1);
  const ll = clamp(l, 0, 1);
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const conv = (t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const toHex = (v: number) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0");
  return `#${toHex(conv(hh + 1 / 3))}${toHex(conv(hh))}${toHex(conv(hh - 1 / 3))}`;
}

/** Rotates the hue of a hex colour and optionally scales saturation / lightness. */
export function hueShift(hex: string, deg: number, satMul = 1, lightMul = 1, clampL: [number, number] = [0.22, 0.78]): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  return hslToHex(h + deg / 360, clamp(s * satMul, 0, 1), clamp(l * lightMul, clampL[0], clampL[1]));
}

/** Hue (degrees 0..360) of a hex colour, or null when not parseable. */
export function hueOf(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return rgbToHsl(rgb[0], rgb[1], rgb[2])[0] * 360;
}

/** Harmonious multi-segment palette derived from the single accent colour. */
export function chartPalette(accent: string, n: number): string[] {
  const offsets = [0, 38, -34, 72, -68, 108, 144, -106, 180, -80];
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) out.push(accent);
    else out.push(hueShift(accent, offsets[i % offsets.length], 0.94, i % 2 === 1 ? 1.14 : 0.96));
  }
  return out;
}

/* --------------------------------- theming --------------------------------- */

/** Subtle track / skeleton colour for bars and rings. */
export function trackColor(theme: Theme): string {
  if (theme.isGlass) return "rgba(255,255,255,0.12)";
  return theme.mode === "light" ? "rgba(20,24,40,0.065)" : "rgba(255,255,255,0.075)";
}

/** Hairline colour for chart grid lines. */
export function gridColor(theme: Theme): string {
  return theme.border;
}

/* ---------------------------------- shapes ---------------------------------- */

/** Fills a rectangle with only the top corners rounded (bars anchored on the axis). */
export function fillTopRR(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
): void {
  if (w <= 0 || h <= 0) return;
  const rad = Math.max(0, Math.min(r, w / 2, h));
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Empty-data state shown inside the chart body. */
export function drawEmptyState(ctx: CanvasRenderingContext2D, body: Rect, theme: Theme, u: number): void {
  const cx = body.x + body.w / 2;
  const cy = body.y + body.h / 2;
  const r = clamp(Math.min(body.w, body.h) * 0.08, 22 * u, 46 * u);
  ctx.save();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 1.5, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy - r * 1.5);
  ctx.lineTo(cx - r * 0.1, cy - r * 1.35);
  ctx.stroke();
  ctx.restore();
  drawText(ctx, "Data has not been filled in", cx, cy + r * 0.1, {
    size: 24 * u,
    weight: 500,
    color: theme.muted,
    align: "center",
    baseline: "top",
    maxWidth: body.w * 0.8,
  });
}

/* ---------------------------------- frame ---------------------------------- */

export interface ChartFrame {
  panel: Rect;
  pad: number;
  titleSize: number;
  body: Rect;
  /** Internal clock compressed so every animation settles before the exit starts. */
  lt: number;
  textCol: string;
}

/**
 * Draws the chart panel and title, and returns the body rect below the title.
 * `nominal` is the length (seconds) of the internal animation schedule.
 */
export function chartFrame(c: RenderContext, timing: ContentTiming, nominal: number, title: string, withPanel = true): ChartFrame {
  const ctx = c.ctx;
  const u = c.u;
  const fs = fontScale(c.params);
  const minSide = Math.min(c.width, c.height);
  const margin = minSide * (bool(c.params, "safeArea", false) ? 0.032 : 0.045);
  const panel: Rect = {
    x: c.safe.x + margin,
    y: c.safe.y + margin,
    w: c.safe.w - margin * 2,
    h: c.safe.h - margin * 2,
  };
  const pad = clamp(panel.w * 0.036, 26 * u, 52 * u);
  const titleSize = clamp(panel.w * 0.027, 28 * u, 44 * u) * fs;
  const speed = Math.max(0.08, Math.min(1, timing.avail / Math.max(0.2, nominal)));
  const lt = timing.local / speed;
  const textCol = textColor(c.params, c.theme);

  if (withPanel) {
    drawPanel(ctx, panel.x, panel.y, panel.w, panel.h, c.theme, { radius: 36 * u, shadow: true });
  }

  const cleanTitle = title.trim();
  const titleY = panel.y + pad;
  if (cleanTitle) {
    const tIn = ease("expo-out", clamp01(lt / 0.45));
    drawText(ctx, cleanTitle, panel.x + pad, titleY + (1 - tIn) * 12 * u, {
      size: titleSize,
      weight: 700,
      color: textCol,
      maxWidth: panel.w - pad * 2,
      baseline: "top",
      alpha: clamp01(lt / 0.3),
      tracking: -0.4 * fs,
    });
  }

  const bodyTop = cleanTitle ? titleY + titleSize * 1.12 + pad * 0.5 : panel.y + pad;
  const body: Rect = {
    x: panel.x + pad,
    y: bodyTop,
    w: panel.w - pad * 2,
    h: Math.max(40 * u, panel.y + panel.h - pad - bodyTop),
  };
  return { panel, pad, titleSize, body, lt, textCol };
}
