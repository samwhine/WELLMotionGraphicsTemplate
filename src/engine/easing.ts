export type EasingName =
  | "linear"
  | "ease-in"
  | "ease-out"
  | "ease-in-out"
  | "expo-out"
  | "expo-in"
  | "back-out"
  | "spring";

export const EASING_OPTIONS: { value: EasingName; label: string }[] = [
  { value: "ease-out", label: "Ease out" },
  { value: "ease-in-out", label: "Ease in-out" },
  { value: "expo-out", label: "Expo out" },
  { value: "back-out", label: "Back out" },
  { value: "linear", label: "Linear" },
];

const EASINGS: Record<Exclude<EasingName, "spring">, (t: number) => number> = {
  linear: (t) => t,
  "ease-in": (t) => t * t * t,
  "ease-out": (t) => 1 - Math.pow(1 - t, 3),
  "ease-in-out": (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  "expo-out": (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  "expo-in": (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  "back-out": (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

export function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

export function clamp(t: number, min: number, max: number): number {
  return t < min ? min : t > max ? max : t;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Maps t from [a, b] into [0, 1] clamped. */
export function segment(t: number, a: number, b: number): number {
  if (b <= a) return t >= b ? 1 : 0;
  return clamp01((t - a) / (b - a));
}

export function ease(name: EasingName, t: number): number {
  const c = clamp01(t);
  if (name === "spring") {
    // Fallback sweetened curve; templates that need overshoot use springProgress().
    return 1 - Math.cos(c * Math.PI * 1.5) * Math.exp(-c * 5);
  }
  return EASINGS[name](c);
}

/** Cubic-bezier(x1,y1,x2,y2) evaluated by solving x(s) = t with Newton + bisection. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  const x = clamp01(t);
  const sampleX = (s: number) => ((1 - 3 * x2 + 3 * x1) * s + (3 * x2 - 6 * x1)) * s * s + 3 * x1 * s;
  const sampleY = (s: number) => ((1 - 3 * y2 + 3 * y1) * s + (3 * y2 - 6 * y1)) * s * s + 3 * y1 * s;
  let lo = 0;
  let hi = 1;
  let s = x;
  for (let i = 0; i < 18; i++) {
    const v = sampleX(s);
    if (Math.abs(v - x) < 1e-6) break;
    if (v < x) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return sampleY(s);
}
