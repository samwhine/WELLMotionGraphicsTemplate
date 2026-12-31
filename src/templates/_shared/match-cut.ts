import { FONT, drawText, fillRR, fontString } from "../../engine/draw";
import { makeRng } from "../../engine/random";

export type MarkerStyle = "stabilo" | "blok" | "hand-drawn";

export const MARKER_STYLE_OPTIONS = [
  { value: "stabilo", label: "Highlighter" },
  { value: "blok", label: "Block" },
  { value: "hand-drawn", label: "Hand drawn" },
];

export const NEWS_PAGE_OPTIONS = [
  { value: "color", label: "Colour" },
  { value: "faded", label: "Faded" },
  { value: "bw", label: "B&W" },
  { value: "noir", label: "Noir" },
  { value: "sepia", label: "Sepia" },
  { value: "print", label: "Print" },
];

export const BOOK_PAGE_OPTIONS = [
  { value: "old-book", label: "Old books" },
  { value: "ink", label: "Ink" },
  { value: "lines", label: "Lines" },
  { value: "photocopy", label: "Photocopy" },
];

export function resolveMarkerStyle(value: unknown): MarkerStyle {
  return value === "blok" || value === "hand-drawn" ? value : "stabilo";
}

/** Default marker color/alpha for a style. */
export function markerInk(style: MarkerStyle): { color: string; alpha: number; radiusMul: number } {
  if (style === "blok") return { color: "#ffc400", alpha: 1, radiusMul: 0.12 };
  if (style === "hand-drawn") return { color: "#ffd60a", alpha: 0.92, radiusMul: 0.1 };
  return { color: "#ffe14d", alpha: 0.62, radiusMul: 0.3 };
}

export type PageTexture = "paper" | "aged" | "print" | "photocopy" | "ruled" | "clean";

export interface MatchCutPalette {
  paper: string;
  ink: string;
  inkSoft: string;
  rule: string;
  accent: string;
  photoFilter: string;
  photoWash: string;
  texture: PageTexture;
  speckle: string;
  speckleCount: number;
  dark: boolean;
}

/** Palet halaman koran untuk tiap gaya cetak. */
export function newsPalette(style: string, accent: string): MatchCutPalette {
  switch (style) {
    case "faded":
      return {
        paper: "#e9e2d3",
        ink: "#524c43",
        inkSoft: "rgba(82,76,67,0.72)",
        rule: "rgba(82,76,67,0.4)",
        accent: "#a45850",
        photoFilter: "saturate(0.42) contrast(0.86) brightness(1.06)",
        photoWash: "rgba(233,226,211,0.22)",
        texture: "paper",
        speckle: "rgba(82,76,67,0.10)",
        speckleCount: 260,
        dark: false,
      };
    case "bw":
      return {
        paper: "#f3f3f0",
        ink: "#101010",
        inkSoft: "rgba(16,16,16,0.74)",
        rule: "rgba(16,16,16,0.44)",
        accent: "#111111",
        photoFilter: "grayscale(1) contrast(1.14)",
        photoWash: "rgba(16,16,16,0.04)",
        texture: "paper",
        speckle: "rgba(16,16,16,0.10)",
        speckleCount: 300,
        dark: false,
      };
    case "noir":
      return {
        paper: "#101114",
        ink: "#f4f1e8",
        inkSoft: "rgba(244,241,232,0.72)",
        rule: "rgba(244,241,232,0.36)",
        accent: "#ff453a",
        photoFilter: "grayscale(1) contrast(1.4) brightness(0.78)",
        photoWash: "rgba(8,9,12,0.32)",
        texture: "print",
        speckle: "rgba(244,241,232,0.10)",
        speckleCount: 420,
        dark: true,
      };
    case "sepia":
      return {
        paper: "#e8d5b2",
        ink: "#3b2a1a",
        inkSoft: "rgba(59,42,26,0.74)",
        rule: "rgba(59,42,26,0.44)",
        accent: "#7e4318",
        photoFilter: "sepia(0.82) contrast(1.02) brightness(0.98)",
        photoWash: "rgba(120,72,28,0.14)",
        texture: "paper",
        speckle: "rgba(59,42,26,0.12)",
        speckleCount: 340,
        dark: false,
      };
    case "print":
      return {
        paper: "#efebe1",
        ink: "#191919",
        inkSoft: "rgba(25,25,25,0.76)",
        rule: "rgba(25,25,25,0.5)",
        accent: "#191919",
        photoFilter: "grayscale(1) contrast(1.55) brightness(0.92)",
        photoWash: "rgba(25,25,25,0.08)",
        texture: "print",
        speckle: "rgba(25,25,25,0.14)",
        speckleCount: 520,
        dark: false,
      };
    case "color":
    default:
      return {
        paper: "#f4efe2",
        ink: "#15130f",
        inkSoft: "rgba(21,19,15,0.76)",
        rule: "rgba(21,19,15,0.42)",
        accent,
        photoFilter: "contrast(1.06) saturate(1.06)",
        photoWash: "rgba(21,19,15,0.03)",
        texture: "paper",
        speckle: "rgba(21,19,15,0.08)",
        speckleCount: 220,
        dark: false,
      };
  }
}

/** Palet halaman buku untuk tiap gaya kertas. */
export function bookPalette(style: string, accent: string): MatchCutPalette {
  switch (style) {
    case "ink":
      return {
        paper: "#fbfaf6",
        ink: "#101010",
        inkSoft: "rgba(16,16,16,0.68)",
        rule: "rgba(16,16,16,0.3)",
        accent: "#111111",
        photoFilter: "grayscale(1) contrast(1.1)",
        photoWash: "rgba(16,16,16,0.03)",
        texture: "clean",
        speckle: "rgba(16,16,16,0.06)",
        speckleCount: 90,
        dark: false,
      };
    case "lines":
      return {
        paper: "#f8f5ec",
        ink: "#1e2c4d",
        inkSoft: "rgba(30,44,77,0.72)",
        rule: "rgba(40,104,180,0.32)",
        accent: "#b3261e",
        photoFilter: "saturate(0.8) contrast(1.02)",
        photoWash: "rgba(30,44,77,0.03)",
        texture: "ruled",
        speckle: "rgba(30,44,77,0.08)",
        speckleCount: 140,
        dark: false,
      };
    case "photocopy":
      return {
        paper: "#e7e7e3",
        ink: "#0e0e0e",
        inkSoft: "rgba(14,14,14,0.76)",
        rule: "rgba(14,14,14,0.48)",
        accent: "#111111",
        photoFilter: "grayscale(1) contrast(1.6) brightness(0.9)",
        photoWash: "rgba(14,14,14,0.06)",
        texture: "photocopy",
        speckle: "rgba(14,14,14,0.22)",
        speckleCount: 900,
        dark: false,
      };
    case "old-book":
    default:
      return {
        paper: "#ebdfc4",
        ink: "#2a2018",
        inkSoft: "rgba(42,32,24,0.76)",
        rule: "rgba(42,32,24,0.36)",
        accent: accent || "#8a4a20",
        photoFilter: "sepia(0.45) contrast(0.96) brightness(1.02)",
        photoWash: "rgba(110,72,34,0.12)",
        texture: "aged",
        speckle: "rgba(86,56,26,0.14)",
        speckleCount: 520,
        dark: false,
      };
  }
}

/** Deterministic paper grain / toner speckles for the page styles. */
export function drawPaperTexture(ctx: CanvasRenderingContext2D, W: number, H: number, pal: MatchCutPalette, seed = 7): void {
  const rng = makeRng(seed);
  ctx.save();
  if (pal.texture === "aged") {
    for (let i = 0; i < 9; i++) {
      const cx = rng() * W;
      const cy = rng() * H;
      const r = 30 + rng() * 110;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(105,70,30,0.10)");
      g.addColorStop(1, "rgba(105,70,30,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.strokeStyle = "rgba(70,45,20,0.22)";
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, W - 6, H - 6);
  }
  if (pal.texture === "photocopy") {
    for (let i = 0; i < 5; i++) {
      const x = rng() * W;
      ctx.fillStyle = "rgba(20,20,20,0.06)";
      ctx.fillRect(x, 0, 14 + rng() * 36, H);
    }
    ctx.fillStyle = "rgba(16,16,16,0.07)";
    ctx.fillRect(0, 0, W, 12);
    ctx.fillRect(0, H - 10, W, 10);
  }
  if (pal.texture === "print") {
    ctx.fillStyle = pal.dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.035)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  }
  for (let i = 0; i < pal.speckleCount; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const w = 0.6 + rng() * 2.4;
    ctx.fillStyle = pal.speckle;
    ctx.fillRect(x, y, w, w * (0.5 + rng() * 1.2));
  }
  ctx.restore();
}

/** Draws one highlighter box in a chosen marker style. `progress` clips from the left (0..1). */
export function drawMarkerShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: MarkerStyle,
  color: string,
  o: { alpha?: number; radius?: number; seed?: number; progress?: number } = {},
): void {
  const progress = Math.max(0, Math.min(1, o.progress ?? 1));
  if (w <= 0 || h <= 0 || progress <= 0.001) return;
  const alpha = (o.alpha ?? 1) * markerInk(style).alpha;
  const seed = o.seed ?? 3;
  ctx.save();
  if (progress < 1) {
    ctx.beginPath();
    ctx.rect(x, y - h * 0.3, w * progress + 2, h * 1.6);
    ctx.clip();
  }
  if (style === "hand-drawn") {
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, h * 0.34);
    const strokes = 4;
    for (let s = 0; s < strokes; s++) {
      const cy = y + h * (0.22 + (0.56 * s) / (strokes - 1));
      const amp = h * 0.13;
      ctx.beginPath();
      const steps = Math.max(8, Math.ceil(w / Math.max(6, h * 0.22)));
      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const px = x + w * p;
        const py = cy + Math.sin(p * 11 + s * 2.1 + seed * 1.3) * amp + Math.sin(p * 27 + seed + s) * amp * 0.35;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (style === "blok") {
    const r = Math.min(o.radius ?? h * 0.12, h * 0.2);
    ctx.globalAlpha *= alpha;
    fillRR(ctx, x - w * 0.015, y - h * 0.02, w * 1.03, h * 1.04, r, color);
  } else {
    const r = Math.min(o.radius ?? h * 0.3, h * 0.45);
    ctx.globalAlpha *= alpha;
    fillRR(ctx, x, y + h * 0.04, w, h * 0.94, r, color);
    ctx.globalAlpha *= 0.45;
    fillRR(ctx, x + w * 0.02, y + h * 0.16, w * 0.96, h * 0.3, r * 0.8, color);
  }
  ctx.restore();
}

/** One word placed on a phrase line, in block-local coordinates. */
export interface PhraseWord {
  text: string;
  x: number;
  w: number;
  hl: boolean;
}

export interface PhraseLine {
  words: PhraseWord[];
  width: number;
}

export interface MarkerBox {
  /** Line index (0-based). */
  line: number;
  x0: number;
  x1: number;
}

export interface PhraseLayout {
  lines: PhraseLine[];
  /** Marker boxes (one per highlighted line run), in block-local coordinates. */
  markers: MarkerBox[];
  /** Union of all markers, or null when nothing is highlighted. */
  hlBox: { x: number; y: number; w: number; h: number } | null;
  lineH: number;
  size: number;
  weight: number;
  font: string;
  /** Total block height. */
  h: number;
}

function norm(token: string): string {
  return token.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

function measureWord(ctx: CanvasRenderingContext2D, text: string, size: number, weight: number, font: string): number {
  ctx.save();
  ctx.font = fontString(size, weight, font);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

/**
 * Lays out `text` into lines, marking the first occurrence of the word phrase `highlight`.
 * All positions are block-local (0,0 = top-left of the first line's em box).
 */
export function layoutPhrase(
  ctx: CanvasRenderingContext2D,
  text: string,
  highlight: string,
  maxW: number,
  size: number,
  weight: number,
  lineHeightMul = 1.14,
  font: string = FONT,
  maxWords = 80,
): PhraseLayout {
  const rawWords = text.trim().split(/\s+/).filter(Boolean).slice(0, maxWords);
  const hlTokens = highlight.trim().split(/\s+/).filter(Boolean).map(norm).filter(Boolean);
  const marks = new Array<boolean>(rawWords.length).fill(false);
  if (hlTokens.length > 0) {
    const wordsNorm = rawWords.map(norm);
    outer: for (let i = 0; i + hlTokens.length <= rawWords.length; i++) {
      for (let j = 0; j < hlTokens.length; j++) {
        if (wordsNorm[i + j] !== hlTokens[j]) continue outer;
      }
      for (let j = 0; j < hlTokens.length; j++) marks[i + j] = true;
      break;
    }
  }

  ctx.save();
  ctx.font = fontString(size, weight, font);
  const spaceW = ctx.measureText(" ").width || size * 0.26;
  ctx.restore();

  const lines: PhraseLine[] = [];
  let cur: PhraseWord[] = [];
  let curW = 0;
  const flush = (): void => {
    if (cur.length === 0) return;
    lines.push({ words: cur, width: curW });
    cur = [];
    curW = 0;
  };
  for (let i = 0; i < rawWords.length; i++) {
    const w = measureWord(ctx, rawWords[i], size, weight, font);
    const add = cur.length === 0 ? w : spaceW + w;
    if (cur.length > 0 && curW + add > maxW) flush();
    const x = cur.length === 0 ? 0 : curW + spaceW;
    cur.push({ text: rawWords[i], x, w, hl: marks[i] });
    curW = x + w;
  }
  flush();

  const lineH = size * lineHeightMul;
  const padX = size * 0.16;
  const boxTop = size * 0.08;
  const boxH = size * 1.02;
  const markers: MarkerBox[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let firstLine = -1;
  let lastLine = -1;
  for (let li = 0; li < lines.length; li++) {
    const words = lines[li].words;
    let start = -1;
    for (let i = 0; i <= words.length; i++) {
      const on = i < words.length && words[i].hl;
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        const end = i - 1;
        const x0 = words[start].x - padX;
        const x1 = words[end].x + words[end].w + padX;
        markers.push({ line: li, x0, x1 });
        minX = Math.min(minX, x0);
        maxX = Math.max(maxX, x1);
        if (firstLine < 0) firstLine = li;
        lastLine = li;
        start = -1;
      }
    }
  }
  const h = Math.max(1, lines.length) * lineH;
  const hlBox =
    markers.length > 0
      ? {
          x: minX,
          y: firstLine * lineH + boxTop,
          w: maxX - minX,
          h: (lastLine - firstLine) * lineH + boxH,
        }
      : null;
  return { lines, markers, hlBox, lineH, size, weight, font, h };
}

/** Shrinks the size until the phrase fits `maxLines` and no word is wider than `maxW`. */
export function fitPhrase(
  ctx: CanvasRenderingContext2D,
  text: string,
  highlight: string,
  maxW: number,
  startSize: number,
  weight: number,
  maxLines: number,
  opts: { lineHeightMul?: number; font?: string; minSize?: number } = {},
): PhraseLayout {
  const font = opts.font ?? FONT;
  const minSize = opts.minSize ?? 12;
  let size = startSize;
  for (let guard = 0; guard < 24; guard++) {
    const lay = layoutPhrase(ctx, text, highlight, maxW, size, weight, opts.lineHeightMul ?? 1.14, font);
    const widest = lay.lines.reduce((m, l) => (l.words.length === 1 ? Math.max(m, l.width) : m), 0);
    if ((lay.lines.length <= maxLines || size <= minSize) && (widest <= maxW + 0.5 || size <= minSize)) return lay;
    size = Math.max(minSize, size * 0.92);
  }
  return layoutPhrase(ctx, text, highlight, maxW, minSize, weight, opts.lineHeightMul ?? 1.14, font);
}

/** Draws the marker boxes and words of a layout at (x, y). Markers are painted under the text. */
export function drawPhrase(
  ctx: CanvasRenderingContext2D,
  lay: PhraseLayout,
  x: number,
  y: number,
  ink: string,
  o: {
    markerColor?: string;
    markerAlpha?: number;
    radius?: number;
    textAlpha?: number;
    markerStyle?: MarkerStyle;
    markerSeed?: number;
  } = {},
): void {
  const { size, lineH, weight, font } = lay;
  const boxTop = size * 0.08;
  const boxH = size * 1.02;
  if (o.markerColor && (o.markerAlpha ?? 1) > 0.001) {
    const style = o.markerStyle ?? "stabilo";
    for (const m of lay.markers) {
      drawMarkerShape(ctx, x + m.x0, y + m.line * lineH + boxTop, m.x1 - m.x0, boxH, style, o.markerColor, {
        alpha: o.markerAlpha,
        radius: o.radius ?? size * 0.12,
        seed: (o.markerSeed ?? 1) + m.line,
      });
    }
  }
  for (let li = 0; li < lay.lines.length; li++) {
    for (const word of lay.lines[li].words) {
      drawText(ctx, word.text, x + word.x, y + li * lineH, {
        size,
        weight,
        color: ink,
        baseline: "top",
        alpha: o.textAlpha,
        font,
      });
    }
  }
}

/** Overshoot-free damped settle used right after a match cut (0 before `at`, then snap + settle). */
export function cutSettle(t: number, at: number, dur = 0.3): number {
  if (t <= at) return 0;
  const p = Math.min(1, (t - at) / dur);
  const e = 1 - Math.pow(1 - p, 3);
  const pulse = Math.exp(-p * 5) * Math.sin(p * 9) * 0.035;
  return e + pulse;
}

export interface ColumnBox {
  x: number;
  top: number;
  bottom: number;
}

export interface FlowLine {
  line: PhraseLine;
  x: number;
  y: number;
}

export interface FlowMarker {
  x0: number;
  x1: number;
  y: number;
  h: number;
  line: number;
}

export interface ColumnFlow {
  lines: FlowLine[];
  markers: FlowMarker[];
  hlBox: { x: number; y: number; w: number; h: number } | null;
  /** Lines that did not fit in any column. */
  overflow: number;
  lineH: number;
  size: number;
  weight: number;
  font: string;
}

/**
 * Flows a highlighted phrase through newspaper-style columns. Words stay in `colW`-wide
 * lines; lines are distributed top-to-bottom across columns with individual top/bottom.
 */
export function flowPhraseColumns(
  ctx: CanvasRenderingContext2D,
  text: string,
  highlight: string,
  colW: number,
  columns: ColumnBox[],
  size: number,
  weight: number,
  lineHeightMul: number,
  font: string = FONT,
): ColumnFlow {
  const lay = layoutPhrase(ctx, text, highlight, colW, size, weight, lineHeightMul, font, 1200);
  const lines: FlowLine[] = [];
  const posByLine: Array<{ x: number; y: number } | undefined> = [];
  let li = 0;
  for (const col of columns) {
    const cap = Math.max(0, Math.floor((col.bottom - col.top) / lay.lineH));
    for (let row = 0; row < cap && li < lay.lines.length; row++, li++) {
      const y = col.top + row * lay.lineH;
      lines.push({ line: lay.lines[li], x: col.x, y });
      posByLine[li] = { x: col.x, y };
    }
  }
  const markers: FlowMarker[] = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const m of lay.markers) {
    const pos = posByLine[m.line];
    if (!pos) continue;
    const marker: FlowMarker = {
      x0: pos.x + m.x0,
      x1: pos.x + m.x1,
      y: pos.y + lay.size * 0.08,
      h: lay.size * 1.02,
      line: m.line,
    };
    markers.push(marker);
    minX = Math.min(minX, marker.x0);
    maxX = Math.max(maxX, marker.x1);
    minY = Math.min(minY, marker.y);
    maxY = Math.max(maxY, marker.y + marker.h);
  }
  const hlBox = markers.length > 0 ? { x: minX, y: minY, w: maxX - minX, h: maxY - minY } : null;
  return {
    lines,
    markers,
    hlBox,
    overflow: Math.max(0, lay.lines.length - li),
    lineH: lay.lineH,
    size,
    weight,
    font,
  };
}

/** Draws a column flow with marker shapes under the words. */
export function drawColumnFlow(
  ctx: CanvasRenderingContext2D,
  flow: ColumnFlow,
  ink: string,
  o: { markerColor?: string; markerStyle?: MarkerStyle; markerAlpha?: number; markerSeed?: number } = {},
): void {
  if (o.markerColor && (o.markerAlpha ?? 1) > 0.001) {
    const style = o.markerStyle ?? "stabilo";
    for (const m of flow.markers) {
      drawMarkerShape(ctx, m.x0, m.y, m.x1 - m.x0, m.h, style, o.markerColor, {
        alpha: o.markerAlpha,
        radius: flow.size * 0.14,
        seed: (o.markerSeed ?? 1) + m.line,
      });
    }
  }
  for (const item of flow.lines) {
    for (const word of item.line.words) {
      drawText(ctx, word.text, item.x + word.x, item.y, {
        size: flow.size,
        weight: flow.weight,
        color: ink,
        baseline: "top",
        font: flow.font,
      });
    }
  }
}
