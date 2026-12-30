import {
  drawGlyph,
  drawPanel,
  drawParagraph,
  drawText,
  fillRR,
  linearGradient,
  roundRectPath,
  wrapLines,
  type GlyphName,
} from "../../engine/draw";
import type { Params, Theme } from "../../engine/types";

/** Glyphs that make sense as an app icon inside a notification card. */
export const NOTIF_GLYPHS: GlyphName[] = [
  "upload",
  "bell",
  "heart",
  "comment",
  "send",
  "star",
  "play",
  "camera",
  "image",
  "user",
  "check",
  "bookmark",
  "phone",
  "video",
];

export const NOTIF_GLYPH_OPTIONS: { value: string; label: string }[] = [
  { value: "upload", label: "Upload" },
  { value: "bell", label: "Lonceng" },
  { value: "heart", label: "Hati" },
  { value: "comment", label: "Pesan" },
  { value: "send", label: "Kirim" },
  { value: "star", label: "Bintang" },
  { value: "play", label: "Play" },
  { value: "camera", label: "Kamera" },
  { value: "image", label: "Gambar" },
  { value: "user", label: "Pengguna" },
  { value: "check", label: "Centang" },
  { value: "bookmark", label: "Simpan" },
  { value: "phone", label: "Telepon" },
  { value: "video", label: "Video" },
];

export function notifGlyph(p: Params, key = "glyph", fallback: GlyphName = "bell"): GlyphName {
  const v = typeof p[key] === "string" ? (p[key] as string) : "";
  return (NOTIF_GLYPHS as string[]).includes(v) ? (v as GlyphName) : fallback;
}

export function notifGlyphByName(value: unknown, fallback: GlyphName = "bell"): GlyphName {
  const v = typeof value === "string" ? value : "";
  return (NOTIF_GLYPHS as string[]).includes(v) ? (v as GlyphName) : fallback;
}

function parseHex(hex: string): [number, number, number] | null {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((ch) => ch + ch).join("");
  if (h.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(h)) return null;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mixes a hex colour toward an RGB target (0 = unchanged, 1 = target). Falls back to the input for non-hex colours. */
export function notifMix(hex: string, target: [number, number, number], amt: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const t = Math.max(0, Math.min(1, amt));
  const r = Math.round(rgb[0] + (target[0] - rgb[0]) * t);
  const g = Math.round(rgb[1] + (target[1] - rgb[1]) * t);
  const b = Math.round(rgb[2] + (target[2] - rgb[2]) * t);
  return `rgb(${r},${g},${b})`;
}

/** Readable foreground for content placed on top of the accent colour. */
export function notifInk(accent: string): string {
  const rgb = parseHex(accent) ?? [10, 132, 255];
  const lin = (c: number): number => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  return lum > 0.5 ? "#0b0d12" : "#ffffff";
}

export function notifClipRR(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.clip();
}

export function notifCardPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  theme: Theme,
): void {
  drawPanel(ctx, x, y, w, h, theme, {
    radius,
    shadow: true,
    border: true,
    tone: theme.isGlass ? "glass" : "surface",
  });
}

/** Rounded-square app icon with accent gradient, soft gloss and a glyph. */
export function drawNotifAppIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  glyph: GlyphName,
  accent: string,
): void {
  const r = size * 0.27;
  const x = cx - size / 2;
  const y = cy - size / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.24)";
  ctx.shadowBlur = size * 0.22;
  ctx.shadowOffsetY = size * 0.08;
  const g = linearGradient(ctx, x, y, x + size, y + size, [
    [0, accent],
    [1, notifMix(accent, [8, 10, 20], 0.4)],
  ]);
  fillRR(ctx, x, y, size, size, r, g);
  ctx.restore();

  ctx.save();
  notifClipRR(ctx, x, y, size, size, r);
  const gloss = ctx.createLinearGradient(x, y, x, y + size * 0.58);
  gloss.addColorStop(0, "rgba(255,255,255,0.3)");
  gloss.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gloss;
  ctx.fillRect(x, y, size, size * 0.58);
  ctx.restore();

  drawGlyph(ctx, glyph, cx, cy, size * 0.56, notifInk(accent), Math.max(2, size * 0.075));
}

export interface NotifData {
  appName: string;
  title: string;
  body: string;
  time: string;
  glyph: GlyphName;
}

export interface NotifLayout {
  w: number;
  h: number;
  padY: number;
  padX: number;
  icon: number;
  gap: number;
  appSize: number;
  timeSize: number;
  appRowH: number;
  titleSize: number;
  titleH: number;
  bodySize: number;
  bodyLH: number;
  bodyLines: number;
  gap1: number;
  gap2: number;
  contentH: number;
  textW: number;
}

export function layoutNotifCard(
  ctx: CanvasRenderingContext2D,
  cardW: number,
  fs: number,
  u: number,
  d: NotifData,
  maxBodyLines = 2,
): NotifLayout {
  const padY = 26 * u;
  const padX = 28 * u;
  const icon = 76 * u;
  const gap = 20 * u;
  const appSize = 22 * u * fs;
  const timeSize = 19 * u * fs;
  const appRowH = appSize * 1.32;
  const titleSize = 31 * u * fs;
  const titleH = titleSize * 1.24;
  const bodySize = 24 * u * fs;
  const bodyLH = bodySize * 1.34;
  const gap1 = 5 * u * fs;
  const gap2 = 5 * u * fs;
  const textW = Math.max(60 * u, cardW - padX * 2 - icon - gap);
  const bodyLines = d.body.trim() ? Math.min(maxBodyLines, wrapLines(ctx, d.body, textW, bodySize, 450).length) : 0;
  const contentH = appRowH + gap1 + titleH + (bodyLines > 0 ? gap2 + bodyLines * bodyLH : 0);
  const h = Math.max(icon, contentH) + padY * 2;
  return {
    w: cardW,
    h,
    padY,
    padX,
    icon,
    gap,
    appSize,
    timeSize,
    appRowH,
    titleSize,
    titleH,
    bodySize,
    bodyLH,
    bodyLines,
    gap1,
    gap2,
    contentH,
    textW,
  };
}

export function drawNotifCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  d: NotifData,
  lay: NotifLayout,
  theme: Theme,
  accent: string,
  primary: string,
  muted: string,
  u: number,
): void {
  notifCardPanel(ctx, x, y, lay.w, lay.h, 30 * u, theme);

  const iconCx = x + lay.padX + lay.icon / 2;
  const iconCy = y + lay.h / 2;
  drawNotifAppIcon(ctx, iconCx, iconCy, lay.icon, d.glyph, accent);

  const tx = x + lay.padX + lay.icon + lay.gap;
  const textTop = y + (lay.h - lay.contentH) / 2;
  const rowMid = textTop + lay.appRowH / 2;
  const timeReserve = d.time ? lay.timeSize * 4.4 : 0;
  drawText(ctx, d.appName, tx, rowMid, {
    size: lay.appSize,
    weight: 600,
    color: muted,
    baseline: "middle",
    maxWidth: Math.max(lay.appSize * 2, lay.textW - timeReserve),
  });
  if (d.time) {
    drawText(ctx, d.time, x + lay.w - lay.padX, rowMid, {
      size: lay.timeSize,
      weight: 500,
      color: muted,
      baseline: "middle",
      align: "right",
      maxWidth: lay.timeSize * 4,
    });
  }

  const titleMid = textTop + lay.appRowH + lay.gap1 + lay.titleH / 2;
  drawText(ctx, d.title, tx, titleMid, {
    size: lay.titleSize,
    weight: 650,
    color: primary,
    baseline: "middle",
    maxWidth: lay.textW,
  });

  if (lay.bodyLines > 0) {
    drawParagraph(ctx, d.body, tx, textTop + lay.appRowH + lay.gap1 + lay.titleH + lay.gap2, {
      size: lay.bodySize,
      weight: 450,
      color: muted,
      maxWidth: lay.textW,
      lineHeight: lay.bodyLH,
      maxLines: lay.bodyLines,
    });
  }
}
