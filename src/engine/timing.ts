import { clamp01, ease, type EasingName } from "./easing";
import { num, str } from "./schema";
import { springValue, springConfig } from "./spring";
import type { Params, RenderContext } from "./types";

export interface ContentTiming {
  /** Seconds since the delayed start (can be negative before delay). */
  local: number;
  /** Seconds available from delayed start until the exit animation begins. */
  avail: number;
  /** Absolute time at which the exit starts. */
  exitStart: number;
  /** 0..1 progress through the active window. */
  progress: number;
}

export function contentTiming(c: Pick<RenderContext, "t" | "duration" | "params">): ContentTiming {
  const delay = num(c.params, "delay", 0);
  const exitDur = num(c.params, "exitDur", 0.35);
  const exitStart = Math.max(delay + 0.2, c.duration - exitDur);
  const avail = Math.max(0.2, exitStart - delay);
  const local = c.t - delay;
  return { local, avail, exitStart, progress: clamp01(local / avail) };
}

export interface FrameTransform {
  alpha: number;
  tx: number;
  ty: number;
  scaleX: number;
  scaleY: number;
  blur: number;
  wipe: number | null;
  mask: number | null;
}

export function neutralTransform(): FrameTransform {
  return { alpha: 1, tx: 0, ty: 0, scaleX: 1, scaleY: 1, blur: 0, wipe: null, mask: null };
}

/** Transform produced by an enter/exit effect at progress p (0 = hidden, 1 = settled). */
export function effectTransform(effect: string, p: number, W: number, H: number): FrameTransform {
  const t = neutralTransform();
  if (effect === "none") {
    // "none" still fades in from 0 over the first frames so content isn't abruptly visible before start.
    t.alpha = clamp01(p * 4);
    return t;
  }
  const cp = clamp01(p);
  const dist = Math.min(W, H);
  switch (effect) {
    case "fade":
      t.alpha = cp;
      break;
    case "slide-up":
      t.ty = (1 - p) * dist * 0.22;
      t.alpha = cp;
      break;
    case "slide-down":
      t.ty = -(1 - p) * dist * 0.22;
      t.alpha = cp;
      break;
    case "slide-left":
      t.tx = (1 - p) * dist * 0.28;
      t.alpha = cp;
      break;
    case "slide-right":
      t.tx = -(1 - p) * dist * 0.28;
      t.alpha = cp;
      break;
    case "scale":
      t.scaleX = t.scaleY = 0.82 + 0.18 * cp;
      t.alpha = cp;
      break;
    case "pop":
      t.scaleX = t.scaleY = Math.max(0, p);
      t.alpha = clamp01(p * 2.5);
      break;
    case "blur":
      t.blur = (1 - cp) * Math.max(10, dist * 0.035);
      t.alpha = cp;
      break;
    case "wipe":
      t.wipe = cp;
      break;
    case "mask-reveal":
      t.mask = cp;
      break;
    case "flip-3d": {
      t.scaleX = Math.max(0.02, p);
      t.scaleY = 1 + 0.04 * Math.sin(cp * Math.PI);
      t.alpha = clamp01(p * 3);
      break;
    }
    default:
      t.alpha = cp;
  }
  return t;
}

export function transitionValue(p: number, easing: EasingName, springPreset: string, seconds: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (easing === "spring") {
    return Math.min(1.2, springValue(seconds, springConfig(springPreset)));
  }
  return ease(easing, p);
}

/** Full enter/exit transform for the template layer at time t. */
export function frameTransform(params: Params, duration: number, t: number, W: number, H: number): FrameTransform {
  const delay = num(params, "delay", 0);
  const enterDur = Math.max(0.05, num(params, "enterDur", 0.55));
  const exitDur = Math.max(0.05, num(params, "exitDur", 0.35));
  const enterName = str(params, "enter", "slide-up");
  const exitName = str(params, "exit", "fade");
  const easing = str(params, "easing", "spring") as EasingName;
  const springPreset = str(params, "spring", "lembut");

  const enterSec = t - delay;
  const pIn = clamp01(enterSec / enterDur);
  const vIn = transitionValue(pIn, easing, springPreset, enterSec);
  const inT = effectTransform(enterName, vIn, W, H);

  const exitStart = Math.max(delay, duration - exitDur);
  const pOut = clamp01((t - exitStart) / exitDur);
  const vOut = ease(easing === "spring" ? "ease-in-out" : easing, pOut);
  // After exit finishes the content is gone; before exit starts this is neutral.
  const outT = effectTransform(exitName, 1 - vOut, W, H);

  const out: FrameTransform = {
    alpha: clamp01(inT.alpha) * clamp01(outT.alpha),
    tx: inT.tx + outT.tx,
    ty: inT.ty + outT.ty,
    scaleX: inT.scaleX * outT.scaleX,
    scaleY: inT.scaleY * outT.scaleY,
    blur: inT.blur + outT.blur,
    wipe: inT.wipe === null ? outT.wipe : outT.wipe === null ? inT.wipe : Math.min(inT.wipe, outT.wipe),
    mask: inT.mask === null ? outT.mask : outT.mask === null ? inT.mask : Math.min(inT.mask, outT.mask),
  };
  if (pIn <= 0 && enterName !== "none") out.alpha = 0;
  if (pOut >= 1) out.alpha = 0;
  return out;
}
