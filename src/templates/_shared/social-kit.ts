/**
 * Shared visual kit for the "social" template category.
 * Designs are original, platform-inspired layouts — logos come from simple-icons only to identify platforms.
 * All scene coordinates are in a 1000-wide design space; `openScene` maps that space into the canvas safe rect.
 */
import {
  drawCheck,
  drawGlyph,
  drawPanel,
  drawPhotoCover,
  drawText,
  fillCircle,
  fillRR,
  linearGradient,
  roundRectPath,
  strokeRR,
  withAlpha,
  type GlyphName,
} from "../../engine/draw";
import { clamp01, ease, lerp, segment } from "../../engine/easing";
import { drawPlatformIcon, PLATFORMS, type PlatformId } from "../../engine/icons";
import { num, photosOf, str } from "../../engine/schema";
import { springProgress } from "../../engine/spring";
import { contentTiming } from "../../engine/timing";
import { textColor } from "../../engine/theme";
import type { Params, PhotoRef, RenderContext, Theme } from "../../engine/types";

/* ----------------------------------- scene ---------------------------------- */

export interface SceneOptions {
  maxW?: number;
  maxH?: number;
  radius?: number;
  panel?: boolean;
  panelTone?: "surface" | "surface2" | "glass" | "accent";
  shadow?: boolean;
}

export interface Scene {
  c: RenderContext;
  ctx: CanvasRenderingContext2D;
  theme: Theme;
  params: Params;
  /** Font scale from the common `fontSize` param (1 = 100%). */
  fs: number;
  /** Seconds since the common delay. Can be negative before the start. */
  t: number;
  /** Seconds available from delay until the exit animation starts. */
  avail: number;
  accent: string;
  /** Primary text colour (explicit `color` param or theme text). */
  primary: string;
  /** Secondary text colour that still respects a custom text colour. */
  muted: string;
  spring: string;
  /** Design-space width (always 1000). */
  W: number;
  /** Design-space height (1000 / aspect). */
  H: number;
  /** Canvas scale: 1 design unit = k canvas pixels. */
  k: number;
  /** Card rect on the canvas in pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  light: boolean;
  dark: boolean;
  glass: boolean;
}

/**
 * Fits a fixed-aspect design card (width 1000) into the safe rect, applies its transform
 * and (by default) paints the theme-aware card panel. Always pair with `closeScene`.
 */
export function openScene(c: RenderContext, aspect: number, opts: SceneOptions = {}): Scene {
  const ctx = c.ctx;
  const safe = c.safe;
  const timing = contentTiming(c);
  const fs = Math.max(0.5, num(c.params, "fontSize", 100) / 100);
  const maxW = safe.w * (opts.maxW ?? 0.92);
  const maxH = safe.h * (opts.maxH ?? 0.9);
  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }
  const x = safe.x + (safe.w - w) / 2;
  const y = safe.y + (safe.h - h) / 2;
  const k = w / 1000;
  const H = 1000 / aspect;
  const theme = c.theme;
  const primary = textColor(c.params, theme);
  const custom = str(c.params, "color", "").trim() !== "";
  const muted = custom ? withAlpha(primary, 0.62) : theme.muted;
  const accent = theme.accent;
  const sc: Scene = {
    c,
    ctx,
    theme,
    params: c.params,
    fs,
    t: timing.local,
    avail: timing.avail,
    accent,
    primary,
    muted,
    spring: str(c.params, "spring", "lembut"),
    W: 1000,
    H,
    k,
    x,
    y,
    w,
    h,
    light: theme.mode === "light",
    dark: theme.mode === "dark",
    glass: theme.isGlass,
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  if (opts.panel !== false) {
    const tone = opts.panelTone ?? (theme.isGlass ? "glass" : "surface");
    drawPanel(ctx, 0, 0, 1000, H, theme, {
      radius: opts.radius ?? 44,
      shadow: opts.shadow !== false,
      border: true,
      tone,
    });
  }
  return sc;
}

export function closeScene(sc: Scene): void {
  sc.ctx.restore();
}

/* ---------------------------------- timing ---------------------------------- */

/** Compresses a choreography of `desired` seconds into the available window so nothing animates during the exit. */
export function timeScale(avail: number, desired: number): number {
  return Math.min(1, Math.max(0.2, avail / Math.max(0.1, desired)));
}

/** Spring progress for an event `at` seconds after the start, settled before `avail` if needed. */
export function pop(sc: Scene, at: number, settle = 0.85, preset?: string): number {
  const remaining = Math.max(0.16, sc.avail - at);
  return springProgress(sc.t, at, preset ?? sc.spring, Math.min(settle, remaining));
}

/** Snappy ease-out reveal 0..1 starting at `at`. */
export function reveal(t: number, at: number, dur = 0.35): number {
  return ease("expo-out", clamp01((t - at) / Math.max(0.01, dur)));
}

/** Fade envelope for looping ambient motion: fades in after start, fully fades out before exit. */
export function ambientFade(t: number, avail: number, inDur = 0.25, outDur = 0.35): number {
  return clamp01(t / Math.max(0.01, inDur)) * clamp01((avail - t) / Math.max(0.01, outDur));
}

/** Eased count-up between two numbers. */
export function countValue(t: number, from: number, to: number, start: number, dur: number): number {
  const p = ease("expo-out", clamp01((t - start) / Math.max(0.001, dur)));
  return from + (to - from) * p;
}

/* ---------------------------------- colours --------------------------------- */

export function parseHexColor(color: string): [number, number, number] | null {
  let h = color.trim();
  if (h.startsWith("#")) h = h.slice(1);
  if (h.length === 3) h = h.split("").map((ch) => ch + ch).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(a: string, b: string, t: number): string {
  const ca = parseHexColor(a);
  const cb = parseHexColor(b);
  if (!ca || !cb) return a;
  const u = clamp01(t);
  const toHex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  return `#${toHex(ca[0] + (cb[0] - ca[0]) * u)}${toHex(ca[1] + (cb[1] - ca[1]) * u)}${toHex(ca[2] + (cb[2] - ca[2]) * u)}`;
}

export function shadeHex(color: string, amt: number): string {
  return amt >= 0 ? mixHex(color, "#ffffff", amt) : mixHex(color, "#000000", -amt);
}

/** Readable foreground (white or near-black) for text placed on a solid colour. */
export function inkOn(bg: string): string {
  const rgb = parseHexColor(bg);
  if (!rgb) return "#ffffff";
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return lum > 0.62 ? "#111114" : "#ffffff";
}

/** Instagram-style gradient derived from the current accent so the accent param visibly drives it. */
export function igGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  accent: string,
): CanvasGradient {
  return linearGradient(ctx, x0, y0, x1, y1, [
    [0, mixHex(accent, "#833AB4", 0.72)],
    [0.5, accent],
    [1, mixHex(accent, "#FCB045", 0.6)],
  ]);
}

export function brandHex(id: PlatformId): string {
  return PLATFORMS[id].hex;
}

/* ---------------------------------- numbers --------------------------------- */

export function formatThousands(n: number): string {
  const v = Math.round(n);
  const s = Math.abs(v)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return v < 0 ? `-${s}` : s;
}

function trim1(v: number): string {
  const r = Math.round(v * 10) / 10;
  const s = Number.isInteger(r) ? String(r) : r.toFixed(1).replace(".", ",");
  return s;
}

/** Compact Indonesian count: 12,4 rb / 1,2 jt. */
export function formatCompact(n: number): string {
  const v = Math.max(0, n);
  if (v >= 1e9) return `${trim1(v / 1e9)} M`;
  if (v >= 1e6) return `${trim1(v / 1e6)} jt`;
  if (v >= 1000) return `${trim1(v / 1000)} rb`;
  return formatThousands(Math.round(v));
}

export function normalizeHandle(value: string): string {
  const v = value.trim();
  if (!v) return "@akun";
  return v.startsWith("@") ? v : `@${v}`;
}

export function normalizeHashtag(value: string): string {
  const v = value.trim();
  if (!v) return "#konten";
  return v.startsWith("#") ? v : `#${v}`;
}

/* ---------------------------------- panels ---------------------------------- */

export interface CustomPanelOpts {
  shadow?: boolean;
  shadowColor?: string;
  border?: string;
  borderWidth?: number;
}

/** Rounded rect with soft layered shadow and optional border, filled with any colour/gradient. */
export function customPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  opts: CustomPanelOpts = {},
): void {
  if (opts.shadow !== false) {
    ctx.save();
    ctx.shadowColor = opts.shadowColor ?? "rgba(0,0,0,0.30)";
    ctx.shadowBlur = Math.max(8, Math.min(w, h) * 0.11);
    ctx.shadowOffsetY = Math.max(4, Math.min(w, h) * 0.045);
    fillRR(ctx, x, y, w, h, r, typeof fill === "string" ? fill : "#000000");
    ctx.restore();
  }
  fillRR(ctx, x, y, w, h, r, fill);
  if (opts.border) strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, r, opts.border, opts.borderWidth ?? 2);
}

/** Theme-aware nested card / tile (surface2 tone, subtle border, no shadow). */
export function tonePanel(
  sc: Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  tone: "surface" | "surface2" | "glass" = "surface2",
): void {
  drawPanel(sc.ctx, x, y, w, h, sc.theme, { radius: r, shadow: false, border: true, tone: tone === "surface" ? "surface" : tone });
}

/** Clips the canvas to the rounded card shape. Caller must wrap in save/restore. */
export function clipCard(sc: Scene, radius = 44): void {
  const { ctx, W, H } = sc;
  ctx.save();
  roundRectPath(ctx, 0, 0, W, H, radius);
  ctx.clip();
}

export function pillBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border?: string,
  lineWidth = 2,
): void {
  fillRR(ctx, x, y, w, h, h / 2, fill);
  if (border) strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, h / 2, border, lineWidth);
}

/* --------------------------------- avatars ---------------------------------- */

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function avatarImg(sc: Scene, key = "avatar"): CanvasImageSource | null {
  const src = str(sc.params, key, "");
  return src ? sc.c.assets.getImage(src) : null;
}

/** Draws a circular avatar with optional ring; initials fall back to the accent gradient. */
export function socialAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  o: {
    img?: CanvasImageSource | null;
    name?: string;
    accent?: string;
    ring?: string;
    ringWidth?: number;
    ringGradient?: CanvasGradient;
    ringGradientWidth?: number;
  },
): void {
  const ringW = o.ringWidth ?? 4;
  if (o.ring) fillCircle(ctx, cx, cy, r + ringW, o.ring);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (o.img) {
    drawPhotoCover(ctx, o.img, cx - r, cy - r, r * 2, r * 2);
  } else {
    const accent = o.accent ?? "#0a84ff";
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, accent);
    g.addColorStop(1, mixHex(accent, "#22243a", 0.62));
    ctx.fillStyle = g;
    ctx.fillRect(cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2);
    drawText(ctx, initialsOf(o.name ?? "A"), cx, cy + r * 0.03, {
      size: r * 0.82,
      weight: 700,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
    });
  }
  ctx.restore();
  if (o.ringGradient) {
    const gw = o.ringGradientWidth ?? Math.max(4, r * 0.08);
    ctx.save();
    ctx.strokeStyle = o.ringGradient;
    ctx.lineWidth = gw;
    ctx.beginPath();
    ctx.arc(cx, cy, r + ringW + gw / 2 + 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/* ------------------------------- brand badges ------------------------------- */

const BRAND_FILL: Record<PlatformId, string> = {
  instagram: "#E1306C",
  youtube: "#FF0000",
  x: "#0d0f12",
  tiktok: "#0b0b0e",
  whatsapp: "#25D366",
  imessage: "#34DA50",
  discord: "#5865F2",
  reddit: "#FF4500",
};

/** Circular/squircle platform badge using the official simple-icons mark (to identify the platform). */
export function brandBadge(
  sc: Scene,
  id: PlatformId,
  cx: number,
  cy: number,
  r: number,
  opts: { alpha?: number; squircle?: boolean; bg?: string } = {},
): void {
  const { ctx } = sc;
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= clamp01(opts.alpha);
  const rr = opts.squircle ? r * 0.34 : r;
  // soft drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = r * 0.5;
  ctx.shadowOffsetY = r * 0.16;
  fillRR(ctx, cx - r, cy - r, r * 2, r * 2, rr, opts.bg ?? BRAND_FILL[id]);
  ctx.restore();

  if (id === "instagram" && !opts.bg) {
    fillRR(ctx, cx - r, cy - r, r * 2, r * 2, rr, igGradient(ctx, cx - r, cy + r, cx + r, cy - r, sc.accent));
  } else {
    fillRR(ctx, cx - r, cy - r, r * 2, r * 2, rr, opts.bg ?? BRAND_FILL[id]);
  }
  // subtle glass rim
  strokeRR(ctx, cx - r + r * 0.05, cy - r + r * 0.05, r * 1.9, r * 1.9, Math.max(1, rr - r * 0.05), "rgba(255,255,255,0.26)", Math.max(1.5, r * 0.07));

  const iconSize = r * 1.18;
  if (id === "tiktok") {
    drawPlatformIcon(ctx, id, cx - r * 0.07, cy - r * 0.03, iconSize, "#25F4EE");
    drawPlatformIcon(ctx, id, cx + r * 0.07, cy + r * 0.03, iconSize, "#FE2C55");
    drawPlatformIcon(ctx, id, cx, cy, iconSize, "#ffffff");
  } else if (id === "x") {
    drawPlatformIcon(ctx, id, cx, cy, iconSize * 0.84, "#ffffff");
  } else {
    drawPlatformIcon(ctx, id, cx, cy, iconSize, "#ffffff");
  }
  ctx.restore();
}

/** Round blue verified check. */
export function verifiedBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color = "#1d9bf0"): void {
  fillCircle(ctx, cx, cy, r, color);
  drawCheck(ctx, cx, cy + r * 0.04, r * 1.12, "#ffffff", Math.max(1.5, r * 0.28));
}

/* ---------------------------------- glyphs ---------------------------------- */

const P_THUMB_UP =
  "M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z";
const P_THUMB_UP_OUTLINE =
  "M9 21h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.58 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2zM9 9l4.34-4.34L12 10h9v2l-3 7H9V9zM1 9h4v12H1z";
const P_REPEAT = "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z";
const P_REPLY = "M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z";

function drawIconPath(ctx: CanvasRenderingContext2D, d: string, cx: number, cy: number, size: number, color: string, flipY = false): void {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  if (flipY) {
    ctx.translate(0, 24);
    ctx.scale(1, -1);
  }
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
  ctx.restore();
}

export function drawThumb(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  opts: { up?: boolean; filled?: boolean } = {},
): void {
  const d = opts.filled === false ? P_THUMB_UP_OUTLINE : P_THUMB_UP;
  drawIconPath(ctx, d, cx, cy, size, color, opts.up === false);
}

export function drawRepost(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  drawIconPath(ctx, P_REPEAT, cx, cy, size, color);
}

export function drawReplyArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  drawIconPath(ctx, P_REPLY, cx, cy, size, color);
}

/** Views / analytics bars. */
export function drawBars(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const heights = [size * 0.44, size * 0.68, size * 0.96];
  const bw = size * 0.2;
  const gap = size * 0.11;
  const total = bw * 3 + gap * 2;
  const x0 = cx - total / 2;
  const base = cy + size * 0.48;
  for (let i = 0; i < 3; i++) {
    fillRR(ctx, x0 + i * (bw + gap), base - heights[i], bw, heights[i], bw * 0.42, color);
  }
}

const HEART_PATH = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";
const HEART_OUTLINE =
  "M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z";

/** Heart in material proportions, visually centred on (cx, cy). */
export function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  opts: { filled?: boolean; color?: string; stroke?: string; lineWidth?: number } = {},
): void {
  const color = opts.color ?? "#ff3040";
  if (opts.filled !== false) {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.fill(new Path2D(HEART_PATH));
    ctx.restore();
  }
  if (opts.stroke) {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = opts.stroke;
    ctx.fill(new Path2D(HEART_OUTLINE));
    ctx.restore();
  }
}

/* ---------------------------------- cursor ---------------------------------- */

/** Moves a click cursor from `from` to (x, y), presses at `pressAt`, then fades away. */
export function drawClickCursor(
  sc: Scene,
  x: number,
  y: number,
  pressAt: number,
  opts: { size?: number; from?: [number, number]; moveDur?: number; tint?: string } = {},
): void {
  const { ctx, t, avail } = sc;
  const size = opts.size ?? 62;
  const moveDur = opts.moveDur ?? 0.42;
  const from = opts.from ?? [x + 120, y + 120];
  const moveStart = pressAt - moveDur;
  if (t < moveStart - 0.05) return;
  const mp = ease("expo-out", clamp01((t - moveStart) / moveDur));
  const cx = lerp(from[0], x, mp) + Math.sin((t - moveStart) * 9) * 6 * (1 - mp);
  const cy = lerp(from[1], y, mp) + Math.cos((t - moveStart) * 8) * 5 * (1 - mp);
  const fadeIn = clamp01((t - moveStart) / 0.14);
  const fadeOut = 1 - clamp01((t - (pressAt + 0.42)) / 0.3);
  const alpha = fadeIn * fadeOut * clamp01((avail - t) / 0.12 + 0.05);
  if (alpha <= 0.01) return;
  const press = clamp01(1 - Math.abs(t - pressAt) / 0.11);
  ctx.save();
  ctx.globalAlpha *= alpha;
  // press ripple
  const rp = segment(t, pressAt, pressAt + 0.5);
  if (rp > 0 && rp < 1) {
    ctx.save();
    ctx.globalAlpha *= (1 - rp) * 0.6;
    ctx.strokeStyle = opts.tint ?? "#ffffff";
    ctx.lineWidth = Math.max(3, size * 0.08);
    ctx.beginPath();
    ctx.arc(x, y, size * 0.32 + size * 0.85 * ease("ease-out", rp), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // small dark disc behind the pointer so it stays readable on light buttons
  ctx.save();
  ctx.globalAlpha *= 0.14;
  fillCircle(ctx, cx, cy, size * 0.55 * (1 - press * 0.12), "#000000");
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1 - press * 0.16, 1 - press * 0.16);
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = size * 0.28;
  ctx.shadowOffsetY = size * 0.08;
  drawGlyph(ctx, "cursor", 0, 0, size, "#ffffff", Math.max(2, size * 0.055));
  ctx.restore();
  ctx.restore();
}

/** 0..1 press pulse around `at` (button squish + release). */
export function pressAmount(t: number, at: number): number {
  return clamp01(1 - Math.abs(t - at) / 0.13);
}

/* ----------------------------------- text ----------------------------------- */

export function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  o: { weight?: number; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; maxWidth?: number; alpha?: number } = {},
): number {
  const width = drawText(ctx, text, x, y, {
    size,
    color,
    weight: o.weight ?? 600,
    align: o.align ?? "left",
    baseline: o.baseline ?? "middle",
    maxWidth: o.maxWidth,
    alpha: o.alpha,
  });
  return width;
}

/** Generic profile-ish bullet count used in several templates. */
export function statLine(ctx: CanvasRenderingContext2D, parts: { value: string; label: string }[], x: number, y: number, size: number, primary: string, muted: string, align: "left" | "center" = "left", gap = 34): number {
  // Measures whole line first so it can be centered as one unit.
  const segs: { text: string; bold: boolean; w: number }[] = [];
  ctx.save();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const bText = `${p.value} `;
    ctx.font = `700 ${size}px "Inter Variable", "Inter", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif`;
    const bw = ctx.measureText(bText).width;
    ctx.font = `500 ${size}px "Inter Variable", "Inter", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif`;
    const lw = ctx.measureText(p.label).width;
    segs.push({ text: bText, bold: true, w: bw });
    segs.push({ text: p.label, bold: false, w: lw });
  }
  ctx.restore();
  const totalW = segs.reduce((a, s) => a + s.w, 0) + gap * Math.max(0, parts.length - 1);
  let cx = align === "center" ? x - totalW / 2 : x;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    drawText(ctx, s.text, cx, y, { size, color: s.bold ? primary : muted, weight: s.bold ? 700 : 500, baseline: "middle" });
    cx += s.w;
    if (!s.bold && i < segs.length - 1) cx += gap;
  }
  return totalW;
}

/* ---------------------------------- photos ---------------------------------- */

export interface PhotoHit {
  ref: PhotoRef;
  img: CanvasImageSource | null;
}

/** Photo at an index from the template `photos` list (cycles), or a sample fallback. */
export function photoAt(sc: Scene, index: number, fallbackSample = 1): PhotoHit {
  const list = photosOf(sc.params);
  if (list.length === 0) {
    const ref: PhotoRef = { src: `sample:${fallbackSample}`, zoom: 1, panX: 0, panY: 0 };
    return { ref, img: sc.c.assets.getImage(ref.src) };
  }
  const ref = list[index % list.length];
  return { ref, img: sc.c.assets.getImage(ref.src) };
}

export function drawRefPhoto(
  ctx: CanvasRenderingContext2D,
  hit: PhotoHit,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { radius?: number; zoomBoost?: number } = {},
): void {
  drawPhotoCover(ctx, hit.img, x, y, w, h, {
    zoom: (hit.ref.zoom ?? 1) * (opts.zoomBoost ?? 1),
    panX: hit.ref.panX ?? 0,
    panY: hit.ref.panY ?? 0,
    radius: opts.radius ?? 0,
  });
}

/* ------------------------------- list parsing ------------------------------- */

function asRecordArray(params: Params, key: string): Params[] {
  const raw = params[key];
  if (!Array.isArray(raw)) return [];
  const out: Params[] = [];
  for (const item of raw) {
    if (typeof item === "object" && item !== null && !Array.isArray(item)) out.push(item as Params);
  }
  return out;
}

export interface CommentItem {
  user: string;
  text: string;
  likes: number;
  verified: boolean;
  reply?: string;
}

export function readComments(params: Params, key = "comments"): CommentItem[] {
  return asRecordArray(params, key).map((r) => ({
    user: typeof r.user === "string" ? r.user : "pengguna",
    text: typeof r.text === "string" ? r.text : "",
    likes: num(r, "likes", 0),
    verified: r.verified === true,
  }));
}

export interface AccountItem {
  name: string;
  handle: string;
  bio: string;
  followers: number;
  verified: boolean;
}

export function readAccounts(params: Params, key = "accounts"): AccountItem[] {
  return asRecordArray(params, key).map((r) => ({
    name: typeof r.name === "string" ? r.name : "Akun",
    handle: typeof r.handle === "string" ? r.handle : "@akun",
    bio: typeof r.bio === "string" ? r.bio : "",
    followers: num(r, "followers", 0),
    verified: r.verified === true,
  }));
}

export interface ChapterItem {
  title: string;
  time: string;
}

export function readChapters(params: Params, key = "chapters"): ChapterItem[] {
  return asRecordArray(params, key).map((r) => ({
    title: typeof r.title === "string" ? r.title : "Bab",
    time: typeof r.time === "string" ? r.time : "0:00",
  }));
}

export interface ReplyItem {
  name: string;
  text: string;
  likes: number;
}

export function readReplies(params: Params, key = "replies"): ReplyItem[] {
  return asRecordArray(params, key).map((r) => ({
    name: typeof r.name === "string" ? r.name : "pengguna",
    text: typeof r.text === "string" ? r.text : "",
    likes: num(r, "likes", 0),
  }));
}

/** Parses "m:ss" or plain seconds into seconds. */
export function parseTimeCode(value: string): number {
  const parts = value
    .trim()
    .replace(/[^\d:]/g, "")
    .split(":")
    .filter((s) => s !== "");
  if (parts.length === 0) return 0;
  let total = 0;
  for (const p of parts) total = total * 60 + (parseInt(p, 10) || 0);
  return total;
}

export function formatTimeCode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

/** Applies a soft shadow to a drawing callback. */
export function withSoftShadow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blur: number,
  offsetY: number,
  fn: () => void,
): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = offsetY;
  fn();
  ctx.restore();
}

/** Small arrow/chevron drawn as a stroked path (for back buttons, share, etc.). */
export function drawStrokeGlyph(
  ctx: CanvasRenderingContext2D,
  name: GlyphName,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth?: number,
): void {
  drawGlyph(ctx, name, cx, cy, size, color, lineWidth ?? Math.max(2, size * 0.09));
}

export { drawPanel, withAlpha };
