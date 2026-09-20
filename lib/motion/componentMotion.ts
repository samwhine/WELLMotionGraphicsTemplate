import type { AnimatableProperty, Track } from "./keyframes";
import type { EasingName } from "./easing";

/**
 * Reusable component motion recipe: a short enter, a stable hold, and a
 * reversible exit inside a longer composition. Times are normalized to the
 * component's own clip, so a 0.6s icon animation can live inside a 5s scene.
 */
export function inOutTrack(
  property: AnimatableProperty,
  from: number,
  settled: number,
  exit: number,
  enterEase: EasingName = "cubicOut",
  exitEase: EasingName = "cubicIn",
  enterEnd = 0.22,
  exitStart = 0.78,
): Track {
  return {
    property,
    keyframes: [
      { time: 0, value: from },
      { time: enterEnd, value: settled, easing: enterEase },
      { time: exitStart, value: settled, easing: "linear" },
      { time: 1, value: exit, easing: exitEase },
    ],
  };
}

export const inOutOpacity = (enterEnd = 0.22, exitStart = 0.78) =>
  inOutTrack("opacity", 0, 1, 0, "cubicOut", "cubicIn", enterEnd, exitStart);

export const inOutSlide = (from: number, axis: "x" | "y" = "y", enterEnd = 0.22, exitStart = 0.78) =>
  inOutTrack(axis, from, 0, from * -0.72, "cubicOut", "cubicIn", enterEnd, exitStart);

export const inOutScale = (from = 0.92, exit = 0.96, enterEnd = 0.22, exitStart = 0.78) =>
  inOutTrack("scale", from, 1, exit, "backOut", "cubicIn", enterEnd, exitStart);

export const inOutBlur = (from = 16, exit = 10, enterEnd = 0.22, exitStart = 0.78) =>
  inOutTrack("blur", from, 0, exit, "cubicOut", "cubicIn", enterEnd, exitStart);
