import { drawPhotoCover, roundRectPath } from "./draw";
import { clamp01, ease } from "./easing";
import { springProgress } from "./spring";
import type { PhotoRef } from "./types";
import type { RenderAssets } from "./types";

export type PhotoTransition = "crossfade" | "zoom" | "push" | "page-curl";

export interface PhotoDrawOpts {
  radius?: number;
  /** Timeline-seconds local time when the photo starts entering. */
  delay?: number;
  spring?: string;
}

/** Per-photo entrance progress (0..1, may overshoot slightly with the playful spring). */
export function photoEnterProgress(t: number, delay: number, spring: string): number {
  return springProgress(t, delay, spring, 0.95);
}

/**
 * Draws a photo inside a rect with zoom/pan crop and a transition from `progress` 0→1.
 * `t` is only used for deterministic detail (none currently); transitions depend on progress.
 */
export function drawPhotoInSlot(
  ctx: CanvasRenderingContext2D,
  assets: RenderAssets,
  photo: PhotoRef,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  transition: PhotoTransition,
  radius: number,
): void {
  const img = assets.getImage(photo.src);
  const p = clamp01(progress);
  if (p <= 0.001) return;
  const fit = { zoom: photo.zoom ?? 1, panX: photo.panX ?? 0, panY: photo.panY ?? 0 };
  const r = radius;

  if (transition === "crossfade") {
    ctx.save();
    ctx.globalAlpha *= p;
    drawPhotoCover(ctx, img, x, y, w, h, { ...fit, radius: r });
    ctx.restore();
    return;
  }

  if (transition === "zoom") {
    const s = 1.12 - 0.12 * ease("expo-out", p);
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(s, s);
    ctx.translate(-(x + w / 2), -(y + h / 2));
    drawPhotoCover(ctx, img, x, y, w, h, { ...fit, radius: r });
    ctx.restore();
    return;
  }

  if (transition === "push") {
    const e = ease("expo-out", p);
    const dx = (1 - e) * w * 0.9;
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    drawPhotoCover(ctx, img, x + dx, y, w, h, { ...fit, radius: 0 });
    ctx.restore();
    return;
  }

  // page-curl: diagonal reveal with a soft crease shadow.
  const e = ease("ease-out", p);
  const slant = h * 0.28;
  const xTop = x - slant * 0.5 + e * (w + slant * 1.2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(Math.min(x + w, xTop), y);
  ctx.lineTo(Math.min(x + w, xTop + slant) - 0, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.clip();
  drawPhotoCover(ctx, img, x, y, w, h, { ...fit, radius: 0 });
  if (e < 1) {
    const g = ctx.createLinearGradient(xTop - h * 0.12, 0, xTop + h * 0.12, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

let reflectionCanvas: HTMLCanvasElement | null = null;

/** Reflective floor reflection of a rounded photo (used by coverflow). */
export function drawPhotoReflection(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource | null,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  strength = 0.22,
): void {
  if (!img || typeof document === "undefined") return;
  if (!reflectionCanvas) reflectionCanvas = document.createElement("canvas");
  const c = reflectionCanvas;
  const cw = Math.max(1, Math.round(w));
  const ch = Math.max(1, Math.round(h));
  if (c.width !== cw) c.width = cw;
  if (c.height !== ch) c.height = ch;
  const off = c.getContext("2d");
  if (!off) return;
  off.setTransform(1, 0, 0, 1, 0, 0);
  off.globalAlpha = 1;
  off.globalCompositeOperation = "source-over";
  off.clearRect(0, 0, cw, ch);
  drawPhotoCover(off, img, 0, 0, cw, ch, { radius });
  const g = off.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, `rgba(0,0,0,${1 - strength})`);
  g.addColorStop(1, "rgba(0,0,0,1)");
  off.globalCompositeOperation = "destination-out";
  off.fillStyle = g;
  off.fillRect(0, 0, cw, ch);
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(1, -1);
  ctx.globalAlpha *= 0.9;
  ctx.drawImage(c, -w / 2, -h * 0.92, w, h);
  ctx.restore();
}
