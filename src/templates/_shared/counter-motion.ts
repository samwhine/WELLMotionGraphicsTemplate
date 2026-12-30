import { clamp01 } from "../../engine/easing";

/** One horizontal cell of a formatted counter: a rolling digit or a thousands separator. */
export interface CounterSlot {
  kind: "digit" | "separator";
  /** Place value of the digit (1, 10, 100, ...); 0 for a separator. */
  place: number;
}

/** State of one digit wheel at a point in time. */
export interface CounterDigitState {
  /** Digit currently centred in the wheel (the outgoing one while rolling). */
  current: number;
  /** Digit sliding in from the roll direction. */
  next: number;
  /** 0..1 roll progress between current and next. */
  frac: number;
  /** False for leading zero slots that should stay blank. */
  visible: boolean;
}

/**
 * Builds the cell list for a counter that can reach `maxAbs`.
 * Separators are placed every three digits from the right, matching `12.480`.
 */
export function counterSlots(maxAbs: number, separator: boolean): CounterSlot[] {
  const digits = Math.max(1, String(Math.floor(Math.abs(maxAbs))).length);
  const slots: CounterSlot[] = [];
  for (let i = digits - 1; i >= 0; i--) {
    if (separator && i % 3 === 2 && i !== digits - 1) slots.push({ kind: "separator", place: 0 });
    slots.push({ kind: "digit", place: Math.pow(10, i) });
  }
  return slots;
}

/**
 * Counter value for a progress 0..1. Targets are rounded to whole numbers so the
 * final frame always equals the rounded end value, regardless of float error.
 */
export function counterValueAt(from: number, to: number, progress: number): number {
  const p = clamp01(progress);
  const a = Math.round(from);
  const b = Math.round(to);
  if (p <= 0) return a;
  if (p >= 1) return b;
  return a + (b - a) * p;
}

/**
 * Mechanical odometer wheel state for one place value.
 * - place > 1 only rolls during the last unit of the lower digits (so tens rest until
 *   the ones wrap, hundreds rest until tens wrap, ...).
 * - place === 1 spins continuously with the fractional part of the value.
 * The same arithmetic works for counting down; only the visual roll direction differs.
 */
export function counterDigit(value: number, place: number): CounterDigitState {
  const abs = Math.abs(value);
  const p = Math.max(1, place);
  const whole = Math.floor(abs / p + 1e-9);
  const current = ((whole % 10) + 10) % 10;
  const next = (current + 1) % 10;
  let fracRaw: number;
  if (p === 1) {
    fracRaw = abs - Math.floor(abs + 1e-9);
  } else {
    const lower = abs - Math.floor(abs / p + 1e-9) * p;
    fracRaw = lower - (p - 1);
  }
  const roll = clamp01(fracRaw);
  const visible = whole > 0 || p === 1 || roll > 0;
  // Float dust right at the end of a roll: snap to the incoming digit so no sliver is drawn.
  if (roll >= 0.999999) return { current: next, next: (next + 1) % 10, frac: 0, visible };
  return { current, next, frac: roll, visible };
}
