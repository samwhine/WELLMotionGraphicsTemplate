import { fontString } from "../../engine/draw";
import { counterDigit, type CounterSlot } from "./counter-motion";

export interface CounterNumberStyle {
  color: string;
  /** Colour of the digit sliding in; defaults to `color`. */
  rollColor?: string;
  separatorColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  shadowColor?: string;
  shadowOffsetY?: number;
  weight?: number;
  /** Extra scale at mid-roll (0 = none, 0.12 = 12% pop). */
  pop?: number;
}

export interface DrawCounterNumberOptions {
  slots: CounterSlot[];
  value: number;
  /** Horizontal centre of the whole number. */
  cx: number;
  /** Vertical centre of the digit cells. */
  cy: number;
  /** Digit font size in pixels. */
  size: number;
  digitW: number;
  sepW: number;
  /** +1 rolls upward while counting up, -1 rolls downward while counting down. */
  direction: 1 | -1;
  style: CounterNumberStyle;
}

/** Widest digit advance for the current font, so every cell has the same width. */
export function counterDigitWidth(ctx: CanvasRenderingContext2D, size: number, weight = 700): number {
  ctx.save();
  ctx.font = fontString(size, weight);
  let w = 0;
  for (const d of "0123456789") w = Math.max(w, ctx.measureText(d).width);
  ctx.restore();
  return w;
}

export function counterNumberWidth(slots: CounterSlot[], digitW: number, sepW: number): number {
  let total = 0;
  for (const s of slots) total += s.kind === "separator" ? sepW : digitW;
  return total;
}

/** Draws the rolling odometer number centred on (cx, cy). */
export function drawCounterNumber(ctx: CanvasRenderingContext2D, o: DrawCounterNumberOptions): void {
  const { slots, value, cx, cy, size, digitW, sepW, direction, style } = o;
  const weight = style.weight ?? 700;
  const rollDir = direction >= 0 ? 1 : -1;
  // Window slightly taller than the cap height: at rest the digit sits centred, and while
  // rolling you see the bottom of the outgoing digit and the top of the incoming one,
  // like a mechanical odometer, without either drifting far off the baseline.
  const cellH = size * 1.02;
  const pad = size * 0.03;
  const total = counterNumberWidth(slots, digitW, sepW);
  const startX = cx - total / 2;

  ctx.save();
  ctx.font = fontString(size, weight);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  let x = startX;
  let hasVisibleLeft = false;
  for (const slot of slots) {
    if (slot.kind === "separator") {
      if (hasVisibleLeft) {
        ctx.save();
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = style.separatorColor ?? style.color;
        ctx.fillText(".", x + sepW / 2, cy + size * 0.37);
        ctx.restore();
      }
      x += sepW;
      continue;
    }
    const st = counterDigit(value, slot.place);
    if (!st.visible) {
      x += digitW;
      continue;
    }
    hasVisibleLeft = true;
    const cellX = x + digitW / 2;
    const frac = st.frac;
    const popScale = 1 + (style.pop ?? 0) * Math.sin(Math.PI * frac);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x - pad, cy - cellH / 2, digitW + pad * 2, cellH);
    ctx.clip();
    ctx.translate(cellX, cy);
    ctx.scale(popScale, popScale);

    const paint = (digit: number, incoming: boolean, dy: number): void => {
      ctx.save();
      ctx.translate(0, dy);
      if (style.strokeColor && style.strokeWidth) {
        ctx.strokeStyle = style.strokeColor;
        ctx.lineWidth = style.strokeWidth;
        ctx.strokeText(String(digit), 0, 0);
      }
      if (style.shadowColor) {
        ctx.shadowColor = style.shadowColor;
        ctx.shadowOffsetY = style.shadowOffsetY ?? 0;
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = incoming && style.rollColor ? style.rollColor : style.color;
      ctx.fillText(String(digit), 0, 0);
      ctx.restore();
    };

    const yCur = -frac * rollDir * cellH;
    paint(st.current, false, yCur);
    if (frac > 0.0001) paint(st.next, true, yCur + rollDir * cellH);
    ctx.restore();
    x += digitW;
  }
  ctx.restore();
}
