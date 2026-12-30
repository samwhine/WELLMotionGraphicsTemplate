export type SpringPreset = "lembut" | "tegas" | "memantul";

export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
}

export const SPRING_PRESETS: Record<SpringPreset, SpringConfig> = {
  lembut: { stiffness: 120, damping: 20, mass: 1 },
  tegas: { stiffness: 260, damping: 28, mass: 1 },
  memantul: { stiffness: 210, damping: 11, mass: 1 },
};

export const SPRING_OPTIONS: { value: SpringPreset; label: string }[] = [
  { value: "lembut", label: "Lembut" },
  { value: "tegas", label: "Tegas" },
  { value: "memantul", label: "Memantul" },
];

export function springConfig(preset: string): SpringConfig {
  return SPRING_PRESETS[(preset as SpringPreset) in SPRING_PRESETS ? (preset as SpringPreset) : "lembut"];
}

/**
 * Analytic step response of a damped spring from 0 to 1.
 * Deterministic: depends only on time and config.
 */
export function springValue(time: number, config: SpringConfig): number {
  if (time <= 0) return 0;
  const { stiffness: k, damping: c, mass: m } = config;
  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const envelope = Math.exp(-zeta * omega0 * time);
    return 1 - envelope * (Math.cos(omegaD * time) + ((zeta * omega0) / omegaD) * Math.sin(omegaD * time));
  }
  if (zeta === 1) {
    const envelope = Math.exp(-omega0 * time);
    return 1 - envelope * (1 + omega0 * time);
  }
  const alpha = omega0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * omega0 + alpha;
  const r2 = -zeta * omega0 - alpha;
  return 1 - (r2 * Math.exp(r1 * time) - r1 * Math.exp(r2 * time)) / (r2 - r1);
}

/** Spring progress after a delay, clamped so fully-settled values read as 1. */
export function springProgress(
  t: number,
  delay: number,
  preset: SpringPreset | string = "lembut",
  settle = 1.1,
): number {
  const local = t - delay;
  if (local <= 0) return 0;
  if (local >= settle) return 1;
  return springValue(local, springConfig(preset));
}

/** Simple deterministic overshoot curve for pop animations. */
export function popValue(t: number, preset: SpringPreset | string = "memantul"): number {
  return springProgress(t, 0, preset, 0.9);
}
