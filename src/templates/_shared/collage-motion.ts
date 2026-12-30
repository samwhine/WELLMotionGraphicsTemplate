import { clamp, clamp01, ease, lerp } from "../../engine/easing";
import type { Rect } from "./collage-layout";

/** Wraps any integer index into 0..count-1 (also for negative values). */
export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

export interface TrackStep {
  /** Photo shown before the transition. */
  from: number;
  /** Photo shown after the transition. */
  to: number;
  /** 0..1 transition progress; 1 when holding a settled photo. */
  p: number;
}

/**
 * Single-track slideshow timeline: holds each photo for `hold` seconds, then moves to the
 * next one over `trans` seconds. Stops on the last photo instead of wrapping around.
 * When `p === 1` the track is settled on `to` (and `from === to`).
 */
export function trackStep(local: number, count: number, hold: number, trans: number): TrackStep {
  const n = Math.max(0, Math.floor(count));
  if (n <= 1) return { from: 0, to: 0, p: 1 };
  const h = Math.max(0.02, hold);
  const d = Math.max(0.02, trans);
  const cycle = h + d;
  const t = Math.max(0, local);
  const step = Math.floor(t / cycle);
  const within = t - step * cycle;
  if (step >= n - 1) return { from: n - 1, to: n - 1, p: 1 };
  if (within <= h) return { from: step, to: step, p: 1 };
  return { from: step, to: step + 1, p: clamp01((within - h) / d) };
}

/**
 * Looping window timeline for staggered tracks (e.g. triptych columns):
 * `from`/`to` are unbounded window indices. During hold `from === to === k`;
 * during the transition `from === k` and `to === k + 1` with `p` in (0, 1).
 */
export function loopStep(local: number, hold: number, trans: number): TrackStep {
  const h = Math.max(0.02, hold);
  const d = Math.max(0.02, trans);
  const cycle = h + d;
  const t = Math.max(0, local);
  const step = Math.floor(t / cycle);
  const within = t - step * cycle;
  if (within <= h) return { from: step, to: step, p: 1 };
  return { from: step, to: step + 1, p: clamp01((within - h) / d) };
}

export type SlideDirection = "left" | "right" | "up" | "down";

export interface SlideOffset {
  outX: number;
  outY: number;
  inX: number;
  inY: number;
}

/** Offsets for an outgoing photo (towards `dir`) and the incoming one (from the opposite side). */
export function slideOffset(dir: SlideDirection, p: number, spanX: number, spanY: number): SlideOffset {
  const e = ease("ease-in-out", clamp01(p));
  const ax = dir === "left" ? -1 : dir === "right" ? 1 : 0;
  const ay = dir === "up" ? -1 : dir === "down" ? 1 : 0;
  return {
    outX: ax * e * spanX + 0,
    outY: ay * e * spanY + 0,
    inX: ax * (e - 1) * spanX + 0,
    inY: ay * (e - 1) * spanY + 0,
  };
}

/** Y-axis rotation angle (radians) for a 0..1 flip progress. */
export function flipAngle(p: number): number {
  return clamp01(p) * Math.PI;
}

/** Horizontal scale of a card rotated around its vertical axis; never collapses to zero. */
export function flipScaleX(angle: number): number {
  return Math.max(0.02, Math.abs(Math.cos(angle)));
}

/** Tunnel zoom scale: tiny in the distance, growing past the frame as p reaches 1. */
export function tunnelScale(p: number): number {
  return 0.16 * Math.pow(16, clamp01(p));
}

/** Fade in on arrival far away and fade out once the photo flies past the camera. */
export function tunnelAlpha(p: number, fadeIn = 0.1, fadeOut = 0.2): number {
  const cp = clamp01(p);
  return clamp01(cp / fadeIn) * clamp01((1 - cp) / fadeOut);
}

export interface TunnelItem {
  /** Wrapped photo index. */
  index: number;
  /** 0 = newest (smallest), higher = older (closer to the camera). */
  lane: number;
  p: number;
}

/** Active photos in the tunnel stream, sorted far-to-near (ascending p). */
export function tunnelItems(local: number, step: number, count: number, lanes = 3, lifeFactor = 3.1): TunnelItem[] {
  const n = Math.max(1, Math.floor(count));
  const s = Math.max(0.05, step);
  const life = s * lifeFactor;
  const t = Math.max(0, local);
  const base = Math.floor(t / s);
  const out: TunnelItem[] = [];
  for (let lane = 0; lane < lanes; lane++) {
    const slot = base - lane;
    if (slot < 0) continue;
    const p = (t - slot * s) / life;
    if (p < 0 || p >= 0.999) continue;
    out.push({ index: wrapIndex(slot, n), lane, p });
  }
  out.sort((a, b) => a.p - b.p);
  return out;
}

export interface Point {
  x: number;
  y: number;
}

export interface DuoGeometry {
  left: Point[];
  right: Point[];
  line: { x1: number; y1: number; x2: number; y2: number };
  topX: number;
  bottomX: number;
}

/** Splits a rect into left/right polygons along a slanted divider, leaving a gap between them. */
export function splitDuoGeometry(x: number, y: number, w: number, h: number, slantDeg: number, gap: number): DuoGeometry {
  const cx = x + w / 2;
  const phi = (clamp(slantDeg, -35, 35) * Math.PI) / 180;
  const half = Math.tan(phi) * (h / 2);
  const lo = x + w * 0.16;
  const hi = x + w * 0.84;
  const topX = clamp(cx - half, lo, hi);
  const bottomX = clamp(cx + half, lo, hi);
  const slope = (bottomX - topX) / Math.max(1, h);
  const hgx = Math.min(Math.max(0, gap) / 2, w * 0.08) * Math.sqrt(1 + slope * slope);
  return {
    left: [
      { x, y },
      { x: topX - hgx, y },
      { x: bottomX - hgx, y: y + h },
      { x, y: y + h },
    ],
    right: [
      { x: topX + hgx, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x: bottomX + hgx, y: y + h },
    ],
    line: { x1: topX, y1: y, x2: bottomX, y2: y + h },
    topX,
    bottomX,
  };
}

export interface DuoPhase {
  from: number;
  to: number;
  p: number;
}

export interface DuoState {
  step: number;
  side: "left" | "right";
  left: DuoPhase;
  right: DuoPhase;
}

/**
 * Alternating panes timeline: even steps switch the left pane, odd steps the right one.
 * Each pane holds for `hold` seconds and then transitions for `trans` seconds.
 * `p === 1` means the pane is settled on `to`.
 */
export function duoState(local: number, hold: number, trans: number, leftCount: number, rightCount: number): DuoState {
  const lc = Math.max(1, Math.floor(leftCount));
  const rc = Math.max(1, Math.floor(rightCount));
  const h = Math.max(0.02, hold);
  const d = Math.max(0.02, trans);
  const cycle = h + d;
  const t = Math.max(0, local);
  const step = Math.floor(t / cycle);
  const within = t - step * cycle;
  const rawP = (within - h) / d;
  const p = clamp01(rawP);
  const side: "left" | "right" = step % 2 === 0 ? "left" : "right";
  const leftDone = Math.floor(step / 2) + 1;
  const rightDone = Math.floor((step + 1) / 2);
  const settled = (count: number, done: number): DuoPhase => {
    const i = wrapIndex(done, count);
    return { from: i, to: i, p: 1 };
  };
  const pending = (count: number, done: number): DuoPhase => {
    const i = wrapIndex(done - 1, count);
    return { from: i, to: i, p: 1 };
  };
  const active = (count: number, done: number): DuoPhase =>
    count <= 1
      ? settled(count, done)
      : {
          from: wrapIndex(done - 1, count),
          to: wrapIndex(done, count),
          p,
        };
  if (side === "left") {
    if (rawP <= 0) return { step, side, left: pending(lc, leftDone), right: settled(rc, rightDone) };
    if (rawP >= 1) return { step, side, left: settled(lc, leftDone), right: settled(rc, rightDone) };
    return { step, side, left: active(lc, leftDone), right: settled(rc, rightDone) };
  }
  if (rawP <= 0) return { step, side, left: settled(lc, leftDone), right: pending(rc, rightDone) };
  if (rawP >= 1) return { step, side, left: settled(lc, leftDone), right: settled(rc, rightDone) };
  return { step, side, left: settled(lc, leftDone), right: active(rc, rightDone) };
}

export interface OrbitPlacement {
  index: number;
  angle: number;
  x: number;
  y: number;
  /** 1 at the front of the orbit, 0 at the back. */
  depth: number;
  scale: number;
  alpha: number;
}

/** Ring of photos around an ellipse; front items come last (drawn on top) and larger. */
export function orbitPlacements(
  n: number,
  phase: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  backScale = 0.6,
  frontScale = 1.15,
): OrbitPlacement[] {
  const count = Math.max(0, Math.floor(n));
  const out: OrbitPlacement[] = [];
  for (let i = 0; i < count; i++) {
    const angle = phase + (i * Math.PI * 2) / Math.max(1, count);
    const depth = (Math.cos(angle) + 1) / 2;
    out.push({
      index: i,
      angle,
      x: cx + Math.sin(angle) * rx,
      y: cy + Math.cos(angle) * ry,
      depth,
      scale: lerp(backScale, frontScale, Math.pow(depth, 1.15)),
      alpha: lerp(0.62, 1, depth),
    });
  }
  out.sort((a, b) => a.depth - b.depth);
  return out;
}

export interface TiltedRect {
  rect: Rect;
  angle: number;
}

export interface EditorialLayout {
  big: TiltedRect;
  small: TiltedRect[];
}

/** Insets a rect so its rotated corners stay inside the unrotated cell. */
function insetForTilt(r: Rect, angle: number): Rect {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  const dx = (r.w * c + r.h * s - r.w) / 2;
  const dy = (r.w * s + r.h * c - r.h) / 2;
  const w = Math.max(8, r.w - dx * 2);
  const h = Math.max(8, r.h - dy * 2);
  return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
}

/**
 * Editorial collage layout for 1 big photo + 2..4 small tilted photos (total count 3..5).
 * Landscape puts the big photo on the left; portrait/square stacks it on top.
 */
export function editorialLayout(count: number, x: number, y: number, w: number, h: number, tiltDeg: number, gap: number): EditorialLayout {
  const n = clamp(Math.floor(count), 3, 5);
  const g = Math.max(0, gap);
  const tilt = (clamp(tiltDeg, 0, 10) * Math.PI) / 180;
  const m = n - 1;
  const landscape = w >= h * 1.08;
  const cells: Rect[] = [];
  let bigCell: Rect;
  if (landscape) {
    const leftW = (w - g) * 0.6;
    bigCell = { x, y, w: leftW, h };
    const rx = x + leftW + g;
    const rw = w - leftW - g;
    if (m === 2) {
      const ch = (h - g) / 2;
      for (let i = 0; i < 2; i++) cells.push({ x: rx, y: y + i * (ch + g), w: rw, h: ch });
    } else if (m === 3) {
      const topH = (h - g) * 0.54;
      const botH = h - g - topH;
      const cw = (rw - g) / 2;
      cells.push({ x: rx, y, w: cw, h: topH });
      cells.push({ x: rx + cw + g, y, w: cw, h: topH });
      cells.push({ x: rx, y: y + topH + g, w: rw, h: botH });
    } else {
      const cw = (rw - g) / 2;
      const ch = (h - g) / 2;
      for (let i = 0; i < 4; i++) cells.push({ x: rx + (i % 2) * (cw + g), y: y + Math.floor(i / 2) * (ch + g), w: cw, h: ch });
    }
  } else {
    const bigH = (h - g) * 0.52;
    bigCell = { x, y, w, h: bigH };
    const sy = y + bigH + g;
    const sh = h - bigH - g;
    if (m === 2) {
      const cw = (w - g) / 2;
      for (let i = 0; i < 2; i++) cells.push({ x: x + i * (cw + g), y: sy, w: cw, h: sh });
    } else if (m === 3) {
      const cw = (w - 2 * g) / 3;
      for (let i = 0; i < 3; i++) cells.push({ x: x + i * (cw + g), y: sy, w: cw, h: sh });
    } else {
      const cw = (w - g) / 2;
      const ch = (sh - g) / 2;
      for (let i = 0; i < 4; i++) cells.push({ x: x + (i % 2) * (cw + g), y: sy + Math.floor(i / 2) * (ch + g), w: cw, h: ch });
    }
  }
  const bigAngle = -tilt * 0.25;
  return {
    big: { rect: insetForTilt(bigCell, bigAngle), angle: bigAngle },
    small: cells.map((c, i) => {
      const angle = (i % 2 === 0 ? -1 : 1) * tilt * (1 - 0.12 * (i % 3));
      return { rect: insetForTilt(c, angle), angle };
    }),
  };
}

export interface ScrapbookPlacement {
  /** Center as a fraction of the card area (0..1). */
  x: number;
  y: number;
  angle: number;
  scale: number;
}

const SCRAPBOOK_TABLE: Record<number, ScrapbookPlacement[]> = {
  2: [
    { x: 0.34, y: 0.44, angle: -0.1, scale: 1 },
    { x: 0.65, y: 0.56, angle: 0.08, scale: 0.98 },
  ],
  3: [
    { x: 0.28, y: 0.42, angle: -0.11, scale: 1 },
    { x: 0.52, y: 0.6, angle: 0.05, scale: 0.95 },
    { x: 0.74, y: 0.38, angle: 0.1, scale: 0.92 },
  ],
  4: [
    { x: 0.24, y: 0.4, angle: -0.12, scale: 1 },
    { x: 0.47, y: 0.6, angle: 0.04, scale: 0.95 },
    { x: 0.71, y: 0.42, angle: 0.11, scale: 0.98 },
    { x: 0.5, y: 0.304, angle: -0.06, scale: 0.88 },
  ],
  5: [
    { x: 0.22, y: 0.42, angle: -0.12, scale: 0.97 },
    { x: 0.45, y: 0.61, angle: 0.05, scale: 0.93 },
    { x: 0.66, y: 0.41, angle: 0.11, scale: 0.95 },
    { x: 0.43, y: 0.3, angle: -0.07, scale: 0.86 },
    { x: 0.85, y: 0.67, angle: 0.08, scale: 0.83 },
  ],
  6: [
    { x: 0.16, y: 0.55, angle: -0.1, scale: 0.94 },
    { x: 0.27, y: 0.34, angle: 0.05, scale: 0.9 },
    { x: 0.47, y: 0.63, angle: -0.04, scale: 0.92 },
    { x: 0.78, y: 0.58, angle: 0.09, scale: 0.93 },
    { x: 0.68, y: 0.32, angle: -0.06, scale: 0.88 },
    { x: 0.47, y: 0.27, angle: 0.07, scale: 0.84 },
  ],
};

/**
 * Polaroid placements for the scrapbook (2..6 photos), as fractions of the card area.
 * Landscape areas use the hand-tuned scatter table. Portrait/square areas lay the cards out in
 * up to three staggered rows, drawn bottom-to-top so each upper row overlaps only photos and tape,
 * never the caption strip of the row underneath.
 */
export function scrapbookPlacements(n: number, area?: { w: number; h: number }): ScrapbookPlacement[] {
  const count = clamp(Math.floor(n), 2, 6);
  const portrait = area != null && area.w > 0 && area.h > 0 && area.w < area.h * 1.15;
  if (!portrait || area == null) return SCRAPBOOK_TABLE[count].map((p) => ({ ...p }));

  const m = scrapbookMetrics(area.w, area.h);
  const halfH = m.cardH / 2 / area.h;
  const rows = Math.ceil(count / 2);
  const yMin = Math.min(0.45, halfH + 0.03);
  const yMax = 1 - yMin;
  const scales = [0.97, 0.94, 0.96];
  const out: ScrapbookPlacement[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 2); // 0 = bottom row (drawn first)
    const col = i % 2;
    const singleTop = row === rows - 1 && count % 2 === 1;
    const y = rows === 1 ? 0.5 : yMax - ((yMax - yMin) * row) / (rows - 1);
    const x = singleTop ? 0.5 : col === 0 ? 0.275 : 0.725;
    const dir = singleTop ? 0.045 : col === 0 ? -0.07 : 0.06;
    const wave = 0.88 + 0.12 * ((row + col) % 2);
    out.push({ x, y, angle: dir * wave, scale: scales[(i + row) % scales.length] });
  }
  return out;
}

export interface ScrapbookMetrics {
  cardW: number;
  cardH: number;
  pad: number;
  captionH: number;
  photoH: number;
  /** Local top of the caption strip, relative to the card centre. */
  captionTop: number;
}

/** Polaroid proportions for the scrapbook layout, derived from the card area size. */
export function scrapbookMetrics(cardAreaW: number, cardAreaH: number): ScrapbookMetrics {
  const landscape = cardAreaW >= cardAreaH * 1.15;
  const cardW = Math.min(cardAreaW * (landscape ? 0.29 : 0.44), cardAreaH * (landscape ? 0.46 : 0.42));
  const cardH = cardW * 1.28;
  const pad = cardW * 0.075;
  const captionH = cardW * 0.22;
  const photoH = cardH - pad * 2 - captionH;
  return { cardW, cardH, pad, captionH, photoH, captionTop: -cardH / 2 + pad + photoH };
}
