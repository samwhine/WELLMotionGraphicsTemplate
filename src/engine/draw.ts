import { clamp, clamp01, lerp } from "./easing";
import type { StyleMode, Theme } from "./types";

// System color-emoji fonts come before the bundled Noto subset: Chromium canvas draws that subset blank.
export const FONT =
  '"Inter Variable", "Inter", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif';

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

export function fillRR(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
): void {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRR(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  lineWidth = 2,
): void {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.closePath();
}

export function fillCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | CanvasGradient): void {
  circle(ctx, x, y, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function hexToRgba(hex: string, alpha: number): string {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length !== 6) return `rgba(128,128,128,${alpha})`;
  const n = parseInt(h, 16);
  if (!Number.isFinite(n)) return `rgba(128,128,128,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function withAlpha(color: string, alpha: number): string {
  if (color.startsWith("#")) return hexToRgba(color, alpha);
  if (color.startsWith("rgba(")) {
    const parts = color.slice(5, -1).split(",");
    if (parts.length === 4) return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`;
  }
  if (color.startsWith("rgb(")) return color.replace("rgb(", "rgba(").replace(")", `,${alpha})`);
  return color;
}

export function linearGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: [number, string][],
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(clamp01(o), c);
  return g;
}

export interface TextOpts {
  size: number;
  color: string;
  weight?: number;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  maxWidth?: number;
  alpha?: number;
  tracking?: number;
  shadow?: { color: string; blur: number; y: number };
  font?: string;
}

let activeFontStack: string | null = null;

/** Runs `fn` with an optional global font-family override (null = template fonts). */
export function withActiveFont<T>(stack: string | null, fn: () => T): T {
  const previous = activeFontStack;
  activeFontStack = stack;
  try {
    return fn();
  } finally {
    activeFontStack = previous;
  }
}

/** Family actually used for text: global override wins, else the requested template family. */
export function resolveFontFamily(family: string = FONT): string {
  return activeFontStack ?? family;
}

export function fontString(size: number, weight = 600, family = FONT): string {
  return `${weight} ${Math.max(1, size)}px ${resolveFontFamily(family)}`;
}

export function measureWidth(ctx: CanvasRenderingContext2D, text: string, size: number, weight = 600): number {
  ctx.save();
  ctx.font = fontString(size, weight);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

/** Draws one line, optionally capped to maxWidth by shrinking the font. Returns the width drawn. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: TextOpts): number {
  if (!text) return 0;
  ctx.save();
  let size = o.size;
  ctx.font = fontString(size, o.weight ?? 600, o.font);
  let width = ctx.measureText(text).width;
  if (o.maxWidth && width > o.maxWidth && width > 0) {
    size = size * (o.maxWidth / width);
    ctx.font = fontString(size, o.weight ?? 600, o.font);
    width = ctx.measureText(text).width;
  }
  if (o.tracking) {
    try {
      ctx.letterSpacing = `${o.tracking}px`;
    } catch {
      // Older engines without letterSpacing simply skip tracking.
    }
  }
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = o.baseline ?? "alphabetic";
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.fillStyle = o.color;
  if (o.shadow) {
    ctx.shadowColor = o.shadow.color;
    ctx.shadowBlur = o.shadow.blur;
    ctx.shadowOffsetY = o.shadow.y;
  }
  ctx.fillText(text, x, y);
  ctx.restore();
  return width;
}

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight = 500): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  ctx.save();
  ctx.font = fontString(size, weight);
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && ctx.measureText(candidate).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  ctx.restore();
  return lines;
}

export interface ParagraphOpts {
  size: number;
  color: string;
  weight?: number;
  maxWidth: number;
  lineHeight?: number;
  align?: CanvasTextAlign;
  maxLines?: number;
  alpha?: number;
  shadow?: { color: string; blur: number; y: number };
}

/** Wraps and draws a paragraph; returns total height. */
export function drawParagraph(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: ParagraphOpts): number {
  const lh = o.lineHeight ?? o.size * 1.28;
  let lines = wrapLines(ctx, text, o.maxWidth, o.size, o.weight ?? 500);
  if (o.maxLines && lines.length > o.maxLines) {
    lines = lines.slice(0, o.maxLines);
    const last = lines[o.maxLines - 1];
    lines[o.maxLines - 1] = last.length > 1 ? `${last.slice(0, -1)}…` : "…";
  }
  lines.forEach((line, i) => {
    drawText(ctx, line, x, y + i * lh, {
      size: o.size,
      color: o.color,
      weight: o.weight,
      align: o.align,
      baseline: "top",
      alpha: o.alpha,
      shadow: o.shadow,
    });
  });
  return lines.length * lh;
}

export function drawCheck(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, width = 3): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x - size * 0.45, y);
  ctx.lineTo(x - size * 0.1, y + size * 0.35);
  ctx.lineTo(x + size * 0.5, y - size * 0.35);
  ctx.stroke();
  ctx.restore();
}

export function drawDoubleCheck(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, width = 3): void {
  drawCheck(ctx, x - size * 0.32, y, size * 0.9, color, width);
  drawCheck(ctx, x + size * 0.2, y, size * 0.9, color, width);
}

export type GlyphName =
  | "upload"
  | "bell"
  | "play"
  | "pause"
  | "next"
  | "prev"
  | "phone"
  | "phone-down"
  | "heart"
  | "comment"
  | "share"
  | "send"
  | "bookmark"
  | "more"
  | "check"
  | "search"
  | "mic"
  | "camera"
  | "lock"
  | "eye"
  | "star"
  | "arrow-right"
  | "arrow-left"
  | "plus"
  | "chevron-down"
  | "volume"
  | "bell-off"
  | "user"
  | "image"
  | "smile"
  | "video"
  | "grid"
  | "home"
  | "cursor";

/** Simple stroked vector glyphs drawn with canvas paths (never DOM icons). Size = bounding box. */
export function drawGlyph(
  ctx: CanvasRenderingContext2D,
  name: GlyphName,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth?: number,
): void {
  const s = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth ?? Math.max(1.5, size * 0.09);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const begin = () => ctx.beginPath();
  switch (name) {
    case "upload":
      begin();
      ctx.moveTo(0, s * 0.55);
      ctx.lineTo(0, -s * 0.55);
      ctx.moveTo(-s * 0.45, -s * 0.1);
      ctx.lineTo(0, -s * 0.55);
      ctx.lineTo(s * 0.45, -s * 0.1);
      ctx.moveTo(-s * 0.65, s * 0.55);
      ctx.lineTo(s * 0.65, s * 0.55);
      ctx.stroke();
      break;
    case "bell":
      begin();
      ctx.moveTo(-s * 0.55, s * 0.35);
      ctx.lineTo(-s * 0.48, s * 0.1);
      ctx.lineTo(-s * 0.48, -s * 0.15);
      ctx.arc(0, -s * 0.15, s * 0.48, Math.PI, 0);
      ctx.lineTo(s * 0.48, s * 0.1);
      ctx.lineTo(s * 0.55, s * 0.35);
      ctx.closePath();
      ctx.moveTo(-s * 0.2, s * 0.55);
      ctx.quadraticCurveTo(0, s * 0.8, s * 0.2, s * 0.55);
      ctx.stroke();
      break;
    case "bell-off":
      drawGlyph(ctx, "bell", 0, 0, size, color, lineWidth);
      begin();
      ctx.moveTo(-s * 0.75, -s * 0.65);
      ctx.lineTo(s * 0.75, s * 0.65);
      ctx.stroke();
      break;
    case "play":
      begin();
      ctx.moveTo(-s * 0.4, -s * 0.65);
      ctx.lineTo(s * 0.7, 0);
      ctx.lineTo(-s * 0.4, s * 0.65);
      ctx.closePath();
      ctx.fill();
      break;
    case "pause":
      fillRR(ctx, -s * 0.55, -s * 0.65, s * 0.4, s * 1.3, s * 0.12, color);
      fillRR(ctx, s * 0.15, -s * 0.65, s * 0.4, s * 1.3, s * 0.12, color);
      break;
    case "next":
      begin();
      ctx.moveTo(-s * 0.65, -s * 0.55);
      ctx.lineTo(s * 0.05, 0);
      ctx.lineTo(-s * 0.65, s * 0.55);
      ctx.closePath();
      ctx.fill();
      begin();
      ctx.moveTo(s * 0.05, -s * 0.55);
      ctx.lineTo(s * 0.75, 0);
      ctx.lineTo(s * 0.05, s * 0.55);
      ctx.closePath();
      ctx.fill();
      break;
    case "prev":
      begin();
      ctx.moveTo(s * 0.65, -s * 0.55);
      ctx.lineTo(-s * 0.05, 0);
      ctx.lineTo(s * 0.65, s * 0.55);
      ctx.closePath();
      ctx.fill();
      begin();
      ctx.moveTo(-s * 0.05, -s * 0.55);
      ctx.lineTo(-s * 0.75, 0);
      ctx.lineTo(-s * 0.05, s * 0.55);
      ctx.closePath();
      ctx.fill();
      break;
    case "phone":
      begin();
      ctx.moveTo(-s * 0.55, -s * 0.65);
      ctx.quadraticCurveTo(-s * 0.8, -s * 0.2, -s * 0.2, s * 0.3);
      ctx.quadraticCurveTo(s * 0.35, s * 0.85, s * 0.65, s * 0.55);
      ctx.lineTo(s * 0.4, s * 0.25);
      ctx.lineTo(s * 0.1, s * 0.42);
      ctx.quadraticCurveTo(-s * 0.15, s * 0.2, -s * 0.35, -s * 0.1);
      ctx.lineTo(-s * 0.2, -s * 0.4);
      ctx.closePath();
      ctx.fill();
      break;
    case "phone-down":
      ctx.save();
      ctx.rotate((135 * Math.PI) / 180);
      drawGlyph(ctx, "phone", 0, 0, size, color, lineWidth);
      ctx.restore();
      break;
    case "heart":
      begin();
      ctx.moveTo(0, s * 0.7);
      ctx.bezierCurveTo(-s * 1.1, 0, -s * 0.55, -s * 0.85, 0, -s * 0.3);
      ctx.bezierCurveTo(s * 0.55, -s * 0.85, s * 1.1, 0, 0, s * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    case "comment":
      begin();
      ctx.moveTo(-s * 0.7, -s * 0.55);
      ctx.lineTo(s * 0.7, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.8, -s * 0.55, s * 0.8, -s * 0.4);
      ctx.lineTo(s * 0.8, s * 0.25);
      ctx.quadraticCurveTo(s * 0.8, s * 0.4, s * 0.65, s * 0.4);
      ctx.lineTo(-s * 0.1, s * 0.4);
      ctx.lineTo(-s * 0.5, s * 0.72);
      ctx.lineTo(-s * 0.45, s * 0.4);
      ctx.lineTo(-s * 0.68, s * 0.4);
      ctx.quadraticCurveTo(-s * 0.8, s * 0.4, -s * 0.8, s * 0.25);
      ctx.lineTo(-s * 0.8, -s * 0.4);
      ctx.quadraticCurveTo(-s * 0.8, -s * 0.55, -s * 0.7, -s * 0.55);
      ctx.closePath();
      ctx.stroke();
      break;
    case "share":
      begin();
      ctx.moveTo(s * 0.55, -s * 0.35);
      ctx.lineTo(-s * 0.35, -s * 0.35);
      ctx.lineTo(-s * 0.35, s * 0.6);
      ctx.lineTo(s * 0.65, s * 0.6);
      ctx.moveTo(s * 0.25, -s * 0.65);
      ctx.lineTo(s * 0.6, -s * 0.35);
      ctx.lineTo(s * 0.25, -s * 0.05);
      ctx.stroke();
      break;
    case "send":
      begin();
      ctx.moveTo(-s * 0.7, -s * 0.55);
      ctx.lineTo(s * 0.75, 0);
      ctx.lineTo(-s * 0.7, s * 0.55);
      ctx.lineTo(-s * 0.45, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    case "bookmark":
      begin();
      ctx.moveTo(-s * 0.45, -s * 0.7);
      ctx.lineTo(s * 0.45, -s * 0.7);
      ctx.lineTo(s * 0.45, s * 0.72);
      ctx.lineTo(0, s * 0.35);
      ctx.lineTo(-s * 0.45, s * 0.72);
      ctx.closePath();
      ctx.stroke();
      break;
    case "more":
      for (const dx of [-0.55, 0, 0.55]) fillCircle(ctx, dx * s, 0, s * 0.13, color);
      break;
    case "check":
      drawCheck(ctx, 0, 0, size * 0.9, color, lineWidth ?? Math.max(1.5, size * 0.1));
      break;
    case "search":
      begin();
      ctx.arc(-s * 0.15, -s * 0.15, s * 0.45, 0, Math.PI * 2);
      ctx.moveTo(s * 0.2, s * 0.2);
      ctx.lineTo(s * 0.65, s * 0.65);
      ctx.stroke();
      break;
    case "mic":
      fillRR(ctx, -s * 0.25, -s * 0.7, s * 0.5, s * 0.95, s * 0.25, color);
      begin();
      ctx.arc(0, -s * 0.05, s * 0.48, 0, Math.PI);
      ctx.moveTo(0, s * 0.43);
      ctx.lineTo(0, s * 0.72);
      ctx.moveTo(-s * 0.3, s * 0.72);
      ctx.lineTo(s * 0.3, s * 0.72);
      ctx.stroke();
      break;
    case "camera":
      fillRR(ctx, -s * 0.75, -s * 0.4, s * 1.5, s * 1.0, s * 0.22, color);
      fillCircle(ctx, 0, s * 0.1, s * 0.28, "rgba(0,0,0,0.45)");
      break;
    case "lock":
      fillRR(ctx, -s * 0.55, -s * 0.05, s * 1.1, s * 0.8, s * 0.18, color);
      begin();
      ctx.arc(0, -s * 0.08, s * 0.34, Math.PI, 0);
      ctx.stroke();
      break;
    case "eye":
      begin();
      ctx.moveTo(-s * 0.8, 0);
      ctx.quadraticCurveTo(0, -s * 0.75, s * 0.8, 0);
      ctx.quadraticCurveTo(0, s * 0.75, -s * 0.8, 0);
      ctx.stroke();
      fillCircle(ctx, 0, 0, s * 0.22, color);
      break;
    case "star": {
      begin();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? s * 0.78 : s * 0.34;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "arrow-right":
      begin();
      ctx.moveTo(-s * 0.65, 0);
      ctx.lineTo(s * 0.6, 0);
      ctx.moveTo(s * 0.2, -s * 0.4);
      ctx.lineTo(s * 0.6, 0);
      ctx.lineTo(s * 0.2, s * 0.4);
      ctx.stroke();
      break;
    case "arrow-left":
      begin();
      ctx.moveTo(s * 0.65, 0);
      ctx.lineTo(-s * 0.6, 0);
      ctx.moveTo(-s * 0.2, -s * 0.4);
      ctx.lineTo(-s * 0.6, 0);
      ctx.lineTo(-s * 0.2, s * 0.4);
      ctx.stroke();
      break;
    case "plus":
      begin();
      ctx.moveTo(-s * 0.55, 0);
      ctx.lineTo(s * 0.55, 0);
      ctx.moveTo(0, -s * 0.55);
      ctx.lineTo(0, s * 0.55);
      ctx.stroke();
      break;
    case "chevron-down":
      begin();
      ctx.moveTo(-s * 0.45, -s * 0.2);
      ctx.lineTo(0, s * 0.25);
      ctx.lineTo(s * 0.45, -s * 0.2);
      ctx.stroke();
      break;
    case "volume":
      begin();
      ctx.moveTo(-s * 0.65, -s * 0.22);
      ctx.lineTo(-s * 0.3, -s * 0.22);
      ctx.lineTo(s * 0.08, -s * 0.55);
      ctx.lineTo(s * 0.08, s * 0.55);
      ctx.lineTo(-s * 0.3, s * 0.22);
      ctx.lineTo(-s * 0.65, s * 0.22);
      ctx.closePath();
      ctx.fill();
      begin();
      ctx.arc(s * 0.12, 0, s * 0.42, -0.9, 0.9);
      ctx.stroke();
      break;
    case "user":
      fillCircle(ctx, 0, -s * 0.35, s * 0.32, color);
      begin();
      ctx.arc(0, s * 0.65, s * 0.62, Math.PI, Math.PI * 2);
      ctx.fill();
      break;
    case "image":
      roundRectPath(ctx, -s * 0.75, -s * 0.6, s * 1.5, s * 1.2, s * 0.2);
      ctx.stroke();
      fillCircle(ctx, -s * 0.35, -s * 0.22, s * 0.12, color);
      begin();
      ctx.moveTo(-s * 0.6, s * 0.42);
      ctx.lineTo(-s * 0.15, s * 0.02);
      ctx.lineTo(s * 0.15, s * 0.3);
      ctx.lineTo(s * 0.4, s * 0.08);
      ctx.lineTo(s * 0.66, s * 0.42);
      ctx.stroke();
      break;
    case "smile":
      begin();
      ctx.arc(0, 0, s * 0.65, 0, Math.PI * 2);
      ctx.moveTo(-s * 0.32, s * 0.12);
      ctx.quadraticCurveTo(0, s * 0.42, s * 0.32, s * 0.12);
      ctx.stroke();
      fillCircle(ctx, -s * 0.24, -s * 0.15, s * 0.07, color);
      fillCircle(ctx, s * 0.24, -s * 0.15, s * 0.07, color);
      break;
    case "video":
      fillRR(ctx, -s * 0.75, -s * 0.45, s * 1.05, s * 0.9, s * 0.2, color);
      begin();
      ctx.moveTo(s * 0.35, -s * 0.1);
      ctx.lineTo(s * 0.75, -s * 0.4);
      ctx.lineTo(s * 0.75, s * 0.4);
      ctx.lineTo(s * 0.35, s * 0.1);
      ctx.closePath();
      ctx.fill();
      break;
    case "grid":
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          roundRectPath(ctx, -s * 0.65 + i * s * 0.72, -s * 0.65 + j * s * 0.72, s * 0.56, s * 0.56, s * 0.12);
          ctx.fill();
        }
      break;
    case "home":
      begin();
      ctx.moveTo(-s * 0.7, -s * 0.05);
      ctx.lineTo(0, -s * 0.68);
      ctx.lineTo(s * 0.7, -s * 0.05);
      ctx.moveTo(-s * 0.5, -s * 0.15);
      ctx.lineTo(-s * 0.5, s * 0.62);
      ctx.lineTo(s * 0.5, s * 0.62);
      ctx.lineTo(s * 0.5, -s * 0.15);
      ctx.stroke();
      break;
    case "cursor": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.75);
      ctx.lineTo(-s * 0.35, s * 0.45);
      ctx.lineTo(-s * 0.05, s * 0.15);
      ctx.lineTo(s * 0.2, s * 0.7);
      ctx.lineTo(s * 0.42, s * 0.58);
      ctx.lineTo(s * 0.17, s * 0.06);
      ctx.lineTo(s * 0.58, s * 0.02);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = Math.max(1, size * 0.06);
      ctx.stroke();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

export interface PanelOpts {
  radius?: number;
  shadow?: boolean;
  border?: boolean;
  tone?: "surface" | "surface2" | "accent" | "glass";
  alpha?: number;
  accent?: string;
}

/** Theme-aware surface: flat card for Light/Dark, liquid-glass panel for Glass mode. */
export function drawPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: Theme,
  o: PanelOpts = {},
): void {
  const r = o.radius ?? Math.min(w, h) * 0.12;
  const glass = o.tone === "glass" || (theme.isGlass && o.tone !== "accent" && o.tone !== "surface2");
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.shadow !== false) {
    ctx.save();
    ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.38)" : "rgba(20,24,40,0.16)";
    ctx.shadowBlur = Math.max(12, Math.min(w, h) * 0.09);
    ctx.shadowOffsetY = Math.max(6, Math.min(w, h) * 0.035);
    fillRR(ctx, x, y, w, h, r, glass ? "rgba(18,20,28,0.62)" : theme.surfaceSolid);
    ctx.restore();
  }
  if (glass) {
    const g = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.26)");
    g.addColorStop(0.35, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(16,18,26,0.58)");
    fillRR(ctx, x, y, w, h, r, "rgba(20,22,30,0.5)");
    fillRR(ctx, x, y, w, h, r, g);
    // Top rim highlight + diagonal refraction streak.
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    const rim = ctx.createLinearGradient(x, y, x, y + Math.min(h * 0.5, 90));
    rim.addColorStop(0, "rgba(255,255,255,0.5)");
    rim.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.012);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, y + h);
    ctx.lineTo(x + w * 0.34, y);
    ctx.lineTo(x + w * 0.46, y);
    ctx.lineTo(x + w * 0.2, y + h);
    ctx.closePath();
    const streak = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    streak.addColorStop(0, "rgba(255,255,255,0.16)");
    streak.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = streak;
    ctx.fill();
    ctx.restore();
    strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, r, "rgba(255,255,255,0.34)", Math.max(1.2, Math.min(w, h) * 0.006));
  } else {
    let fill: string | CanvasGradient = theme.surface;
    if (o.tone === "surface2") fill = theme.surface2;
    if (o.tone === "accent") fill = o.accent ?? theme.accent;
    fillRR(ctx, x, y, w, h, r, fill);
    if (o.border !== false) {
      strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, r, o.tone === "accent" ? "rgba(255,255,255,0.16)" : theme.border, Math.max(1, Math.min(w, h) * 0.005));
    }
  }
  ctx.restore();
}

export interface ImageSize {
  w: number;
  h: number;
}

export function imageSize(img: CanvasImageSource): ImageSize | null {
  if (typeof HTMLImageElement !== "undefined" && img instanceof HTMLImageElement) {
    return img.naturalWidth && img.naturalHeight ? { w: img.naturalWidth, h: img.naturalHeight } : null;
  }
  if (typeof HTMLVideoElement !== "undefined" && img instanceof HTMLVideoElement) {
    return img.videoWidth && img.videoHeight ? { w: img.videoWidth, h: img.videoHeight } : null;
  }
  if (typeof HTMLCanvasElement !== "undefined" && img instanceof HTMLCanvasElement) return { w: img.width, h: img.height };
  if (typeof OffscreenCanvas !== "undefined" && img instanceof OffscreenCanvas) return { w: img.width, h: img.height };
  if (typeof ImageBitmap !== "undefined" && img instanceof ImageBitmap) return { w: img.width, h: img.height };
  const maybe = img as unknown as { width?: number; height?: number };
  if (maybe.width && maybe.height) return { w: maybe.width, h: maybe.height };
  return null;
}

export interface PhotoFit {
  zoom?: number;
  panX?: number;
  panY?: number;
  radius?: number;
  /** 0..1 progress for draw-in (optional). */
  clipProgress?: number;
}

/** Draws an image covering a rounded rect with per-photo zoom and pan (crop). */
export function drawPhotoCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource | null,
  x: number,
  y: number,
  w: number,
  h: number,
  o: PhotoFit = {},
): void {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, o.radius ?? 0);
  ctx.clip();
  const size = img ? imageSize(img) : null;
  if (img && size) {
    const zoom = Math.max(1, (o.zoom ?? 1) / 1) * 1;
    const base = Math.max(w / size.w, h / size.h);
    const scale = base * Math.max(1, zoom);
    const dW = size.w * scale;
    const dH = size.h * scale;
    const spareX = Math.max(0, dW - w) / 2;
    const spareY = Math.max(0, dH - h) / 2;
    const px = clamp(o.panX ?? 0, -1, 1);
    const py = clamp(o.panY ?? 0, -1, 1);
    const dx = x + (w - dW) / 2 - px * spareX;
    const dy = y + (h - dH) / 2 - py * spareY;
    ctx.drawImage(img, dx, dy, dW, dH);
  } else {
    // Procedural placeholder so layout still looks intentional before an image loads.
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "#3b4a66");
    g.addColorStop(0.55, "#6d5b8a");
    g.addColorStop(1, "#d0926b");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    fillCircle(ctx, x + w * 0.72, y + h * 0.28, Math.min(w, h) * 0.12, "rgba(255,240,210,0.85)");
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w * 0.32, y + h * 0.52);
    ctx.lineTo(x + w * 0.58, y + h * 0.8);
    ctx.lineTo(x + w * 0.78, y + h * 0.58);
    ctx.lineTo(x + w, y + h * 0.82);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = "rgba(20,24,40,0.45)";
    ctx.fill();
  }
  ctx.restore();
}

export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  opts: { asset?: CanvasImageSource | null; initials?: string; accent?: string; ring?: string; ringWidth?: number },
): void {
  const accent = opts.accent ?? "#0a84ff";
  ctx.save();
  if (opts.ring) {
    fillCircle(ctx, cx, cy, r + (opts.ringWidth ?? 4), opts.ring);
  }
  circle(ctx, cx, cy, r);
  ctx.clip();
  if (opts.asset) {
    drawPhotoCover(ctx, opts.asset, cx - r, cy - r, r * 2, r * 2);
  } else {
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, withAlpha(accent, 1));
    g.addColorStop(1, "rgba(40,44,60,0.95)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    const initials = (opts.initials ?? "A").trim().slice(0, 2).toUpperCase() || "A";
    drawText(ctx, initials, cx, cy + r * 0.03, {
      size: r * 0.82,
      weight: 700,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
    });
  }
  ctx.restore();
}

/** Soft multi-layer shadow wrapper. */
export function withShadow(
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

export function pill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  label: string,
  color: string,
  size: number,
  weight = 600,
): void {
  fillRR(ctx, x, y, w, h, h / 2, fill);
  drawText(ctx, label, x + w / 2, y + h / 2 + size * 0.02, { size, weight, color, align: "center", baseline: "middle" });
}

/** Draws text character-by-character with a reveal fraction, returning the revealed width. */
export function drawRevealedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  o: TextOpts & { reveal: number },
): number {
  const reveal = clamp01(o.reveal);
  if (reveal <= 0) return 0;
  ctx.save();
  ctx.font = fontString(o.size, o.weight ?? 600, o.font);
  const full = ctx.measureText(text).width;
  const target = full * reveal;
  ctx.beginPath();
  ctx.rect(x - 10, y - o.size * 1.4, target + 20, o.size * 2.2);
  ctx.clip();
  drawText(ctx, text, x, y, { ...o, reveal: undefined } as TextOpts);
  ctx.restore();
  return target;
}

/** Standard easing between two values. */
export function mix(a: number, b: number, t: number): number {
  return lerp(a, b, t);
}
