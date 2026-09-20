import type { Clip } from "./keyframes";

/** Stretch every clip on a template timeline without changing its animation curves. */
export function stretchClips(clips: Clip[], factor: number): Clip[] {
  const safeFactor = Math.max(0.1, factor);
  return clips.map((clip) => ({
    ...clip,
    delay: (clip.delay ?? 0) * safeFactor,
    duration: clip.duration * safeFactor,
  }));
}
