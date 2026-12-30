import { FONT, drawText, fillRR } from "../../engine/draw";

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
  ctx.font = `${weight} ${size}px ${font}`;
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
): PhraseLayout {
  const rawWords = text.trim().split(/\s+/).filter(Boolean).slice(0, 80);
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
  ctx.font = `${weight} ${size}px ${font}`;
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
  o: { markerColor?: string; markerAlpha?: number; radius?: number; textAlpha?: number } = {},
): void {
  const { size, lineH, weight, font } = lay;
  const boxTop = size * 0.08;
  const boxH = size * 1.02;
  if (o.markerColor && (o.markerAlpha ?? 1) > 0.001) {
    ctx.save();
    ctx.globalAlpha *= o.markerAlpha ?? 1;
    for (const m of lay.markers) {
      fillRR(
        ctx,
        x + m.x0,
        y + m.line * lineH + boxTop,
        m.x1 - m.x0,
        boxH,
        o.radius ?? size * 0.12,
        o.markerColor,
      );
    }
    ctx.restore();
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
