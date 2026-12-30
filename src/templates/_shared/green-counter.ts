import { fontString, measureWidth } from "../../engine/draw";
import { str } from "../../engine/schema";
import type { RenderContext } from "../../engine/types";
import { counterSlots, type CounterSlot } from "./counter-motion";
import { counterDigitWidth, counterNumberWidth } from "./counter-ui";

/** Broadcast-standard chroma green. */
export const DEFAULT_CHROMA = "#00B140";

/** Chroma colour from params, falling back to the default when the value is not a hex colour. */
export function greenChroma(c: RenderContext): string {
  const v = str(c.params, "chroma", DEFAULT_CHROMA).trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v) ? v : DEFAULT_CHROMA;
}

/** Paints the full canvas with the chroma colour, unless the user explicitly chose a transparent background. */
export function paintGreenScreen(c: RenderContext): void {
  if (str(c.params, "bg", "solid") === "transparent") return;
  const { ctx, width: W, height: H } = c;
  ctx.save();
  ctx.fillStyle = greenChroma(c);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export interface GreenNumberLayout {
  slots: CounterSlot[];
  size: number;
  digitW: number;
  sepW: number;
  numW: number;
  auxSize: number;
  prefixW: number;
  suffixW: number;
  gap: number;
  totalW: number;
  startX: number;
  prefixX: number;
  suffixX: number;
  numberCx: number;
  numberCy: number;
}

/**
 * Fits prefix + rolling digits + suffix inside `maxW`, capped by `maxSize`.
 * Digit cells share one advance so the layout never shifts while counting.
 */
export function layoutGreenNumber(
  ctx: CanvasRenderingContext2D,
  o: {
    cx: number;
    cy: number;
    maxW: number;
    maxSize: number;
    prefix: string;
    suffix: string;
    from: number;
    to: number;
    separator: boolean;
    weight?: number;
    auxScale?: number;
    gapScale?: number;
  },
): GreenNumberLayout {
  const weight = o.weight ?? 800;
  const auxScale = o.auxScale ?? 0.46;
  const gapScale = o.gapScale ?? 0.08;
  const slots = counterSlots(Math.max(Math.abs(Math.round(o.from)), Math.abs(Math.round(o.to))), o.separator);
  const digitW100 = counterDigitWidth(ctx, 100, weight);
  const sepW100 = digitW100 * 0.48;
  const numW100 = counterNumberWidth(slots, digitW100, sepW100);
  const aux100 = 100 * auxScale;
  const prefixW100 = o.prefix ? measureWidth(ctx, o.prefix, aux100, weight) : 0;
  const suffixW100 = o.suffix ? measureWidth(ctx, o.suffix, aux100, weight) : 0;
  const gap100 = 100 * gapScale;
  const totalW100 = prefixW100 + (o.prefix ? gap100 : 0) + numW100 + (o.suffix ? gap100 : 0) + suffixW100;
  const size = Math.max(8, Math.min(o.maxSize, (o.maxW * 100) / Math.max(1, totalW100)));
  const s = size / 100;
  const digitW = digitW100 * s;
  const sepW = sepW100 * s;
  const numW = numW100 * s;
  const auxSize = aux100 * s;
  const prefixW = prefixW100 * s;
  const suffixW = suffixW100 * s;
  const gap = gap100 * s;
  const totalW = totalW100 * s;
  const startX = o.cx - totalW / 2;
  const prefixX = startX;
  const numberCx = startX + prefixW + (o.prefix ? gap : 0) + numW / 2;
  const suffixX = startX + prefixW + (o.prefix ? gap : 0) + numW + (o.suffix ? gap : 0);
  return {
    slots,
    size,
    digitW,
    sepW,
    numW,
    auxSize,
    prefixW,
    suffixW,
    gap,
    totalW,
    startX,
    prefixX,
    suffixX,
    numberCx,
    numberCy: o.cy,
  };
}

/** Centered uppercase label with stroke outline, shrinking to fit `maxWidth`. */
export function outlinedLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  size: number,
  fill: string,
  stroke: string,
  strokeW: number,
  weight: number,
  maxWidth: number,
): void {
  if (!text) return;
  ctx.save();
  let s = size;
  ctx.font = fontString(s, weight);
  const w = ctx.measureText(text).width;
  if (w > maxWidth && w > 0) {
    s *= maxWidth / w;
    ctx.font = fontString(s, weight);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeW;
  ctx.strokeText(text, cx, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, cx, y);
  ctx.restore();
}
