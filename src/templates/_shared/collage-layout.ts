export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function r(x: number, y: number, w: number, h: number): Rect {
  return { x, y, w, h };
}

/** Mosaic grid layouts for 1–9 photos inside a rect, with uniform gaps. */
export function gridLayout(n: number, x: number, y: number, w: number, h: number, gap: number): Rect[] {
  const cols2 = (w - gap) / 2;
  const cols3 = (w - gap * 2) / 3;
  const cols4 = (w - gap * 3) / 4;
  const rows2 = (h - gap) / 2;
  const rows3 = (h - gap * 2) / 3;
  switch (n) {
    case 1:
      return [r(x, y, w, h)];
    case 2:
      return [r(x, y, cols2, h), r(x + cols2 + gap, y, cols2, h)];
    case 3:
      return [
        r(x, y, cols2 * 1.35, h),
        r(x + cols2 * 1.35 + gap, y, w - cols2 * 1.35 - gap, rows2),
        r(x + cols2 * 1.35 + gap, y + rows2 + gap, w - cols2 * 1.35 - gap, rows2),
      ];
    case 4:
      return [
        r(x, y, cols2, rows2),
        r(x + cols2 + gap, y, cols2, rows2),
        r(x, y + rows2 + gap, cols2, rows2),
        r(x + cols2 + gap, y + rows2 + gap, cols2, rows2),
      ];
    case 5: {
      const topH = h * 0.4 - gap / 2;
      const botH = h - topH - gap;
      const out: Rect[] = [];
      for (let i = 0; i < 2; i++) out.push(r(x + i * (cols2 + gap), y, cols2, topH));
      for (let i = 0; i < 3; i++) out.push(r(x + i * (cols3 + gap), y + topH + gap, cols3, botH));
      return out;
    }
    case 6:
      return Array.from({ length: 6 }, (_, i) => r(x + (i % 3) * (cols3 + gap), y + Math.floor(i / 3) * (rows2 + gap), cols3, rows2));
    case 7: {
      const topH = h * 0.45 - gap / 2;
      const botH = h - topH - gap;
      const out: Rect[] = [];
      for (let i = 0; i < 3; i++) out.push(r(x + i * (cols3 + gap), y, cols3, topH));
      for (let i = 0; i < 4; i++) out.push(r(x + i * (cols4 + gap), y + topH + gap, cols4, botH));
      return out;
    }
    case 8:
      return Array.from({ length: 8 }, (_, i) => r(x + (i % 4) * (cols4 + gap), y + Math.floor(i / 4) * (rows2 + gap), cols4, rows2));
    case 9:
      return Array.from({ length: 9 }, (_, i) => r(x + (i % 3) * (cols3 + gap), y + Math.floor(i / 3) * (rows3 + gap), cols3, rows3));
    default:
      return [];
  }
}

/** Asymmetric bento layouts on a 4-column unit grid for 2–6 photos. */
export function bentoLayout(n: number, x: number, y: number, w: number, h: number, gap: number): Rect[] {
  const cw = (w - gap * 3) / 4;
  const rows = n <= 4 ? 2 : 3;
  const ch = (h - gap * (rows - 1)) / rows;
  const cell = (col: number, row: number, cols: number, rowSpan: number): Rect =>
    r(x + col * (cw + gap), y + row * (ch + gap), cols * cw + (cols - 1) * gap, rowSpan * ch + (rowSpan - 1) * gap);
  switch (n) {
    case 1:
      return [r(x, y, w, h)];
    case 2:
      return [cell(0, 0, 2, 2), cell(2, 0, 2, 2)];
    case 3:
      return [cell(0, 0, 2, 2), cell(2, 0, 2, 1), cell(2, 1, 2, 1)];
    case 4:
      return [cell(0, 0, 2, 1), cell(2, 0, 2, 2), cell(0, 1, 1, 1), cell(1, 1, 1, 1)];
    case 5:
      return [cell(0, 0, 2, 2), cell(2, 0, 2, 1), cell(2, 1, 1, 1), cell(3, 1, 1, 1), cell(0, 2, 4, 1)];
    case 6:
      return [cell(0, 0, 2, 2), cell(2, 0, 1, 1), cell(3, 0, 1, 1), cell(2, 1, 2, 1), cell(0, 2, 2, 1), cell(2, 2, 2, 1)];
    default:
      return [];
  }
}

export interface FanPlacement {
  /** Bottom-center pivot in canvas coordinates. */
  bcx: number;
  bcy: number;
  angle: number;
  /** Draw order: index in the original photo list. */
  index: number;
}

/** Fanned stack of polaroid cards pivoting from the bottom center. */
export function polaroidFan(n: number, cx: number, baseY: number, cardW: number): FanPlacement[] {
  if (n <= 0) return [];
  const maxAngle = n === 1 ? 0 : Math.min(0.42, 0.07 * n);
  const out: FanPlacement[] = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0.5 : i / (n - 1);
    const angle = -maxAngle + k * maxAngle * 2;
    out.push({
      bcx: cx + Math.sin(angle) * cardW * 0.42,
      bcy: baseY - (1 - Math.cos(angle)) * cardW * 0.2,
      angle,
      index: i,
    });
  }
  return out;
}

export interface PhotoLimits {
  min: number;
  max: number;
  label: string;
}

export const PHOTO_LIMITS: Record<string, PhotoLimits> = {
  grid: { min: 1, max: 9, label: "Neat grid" },
  bento: { min: 2, max: 6, label: "Bento" },
  polaroid: { min: 2, max: 8, label: "Polaroid" },
  filmstrip: { min: 3, max: 12, label: "Film strips" },
  "carousel-3d": { min: 2, max: 10, label: "3D Carousel" },
  "swipe-cards": { min: 2, max: 10, label: "Swipe cards" },
  "loop-marquee": { min: 1, max: 20, label: "Loop marquee" },
  "carousel-feed": { min: 1, max: 10, label: "Carousel feeds" },
  "slide-left": { min: 2, max: 10, label: "Left slide" },
  "slide-right": { min: 2, max: 10, label: "Slide right" },
  "slide-up": { min: 2, max: 10, label: "Top slide" },
  "slide-down": { min: 2, max: 10, label: "Slide down" },
  "card-stack": { min: 2, max: 10, label: "Card stacks" },
  "flip-deck": { min: 2, max: 10, label: "Flip decks" },
  "photo-tunnel": { min: 2, max: 10, label: "Photo tunnel" },
  "split-duo": { min: 2, max: 10, label: "Split duos" },
  triptych: { min: 3, max: 10, label: "Triptych" },
  "orbit-ring": { min: 2, max: 10, label: "Ring orbits" },
  "editorial-collage": { min: 3, max: 5, label: "Editorial collage" },
  scrapbook: { min: 2, max: 6, label: "Scrapbooks" },
};

import { PHOTO_TRANSITION_OPTIONS } from "../../engine/schema";
import { defaultPhotos } from "../../engine/schema";
import type { ParamField, Params } from "../../engine/types";

export function photoFields(maxPhotos: number, minPhotos: number, includeTransition = true, omit: string[] = []): ParamField[] {
  const fields: ParamField[] = [
    { key: "photos", label: "Photo", type: "photos", group: "Content", maxPhotos, minPhotos },
    ...(includeTransition
      ? ([{ key: "photoTransition", label: "Photo transition", type: "select", group: "Motion", options: PHOTO_TRANSITION_OPTIONS }] as ParamField[])
      : []),
    { key: "kenBurns", label: "Ken Burns (smooth zoom)", type: "boolean", group: "Motion" },
    { key: "gap", label: "Distance between photos", type: "slider", group: "Style", min: 0, max: 80, step: 2 },
    { key: "radius", label: "Corner radius", type: "slider", group: "Style", min: 0, max: 80, step: 2 },
    { key: "photoStagger", label: "Delay between photos (sec)", type: "slider", group: "Motion", min: 0.02, max: 0.4, step: 0.01 },
  ];
  return fields.filter((f) => !omit.includes(f.key));
}

export function photoBaseDefaults(count: number, overrides: Params = {}): Params {
  return {
    photos: defaultPhotos(count),
    photoTransition: "zoom",
    kenBurns: false,
    gap: 16,
    radius: 28,
    photoStagger: 0.1,
    ...overrides,
  };
}

export function validatePhotoCount(templateId: string, count: number): { ok: boolean; message: string } {
  const lim = PHOTO_LIMITS[templateId];
  if (!lim) return { ok: true, message: "" };
  if (count > lim.max) {
    return { ok: false, message: `${lim.label} allows up to ${lim.max} photos. You picked ${count}, so ${count - lim.max} were rejected.` };
  }
  if (count < lim.min) {
    return { ok: false, message: `${lim.label} needs at least ${lim.min} photos. Add ${lim.min - count} more.` };
  }
  return { ok: true, message: "" };
}
