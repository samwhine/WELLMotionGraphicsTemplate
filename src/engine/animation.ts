import type { AnimationConfig, SpringConfig, EasingConfig, Transform, Point, Color } from '@/types/engine'

export const SPRING_PRESETS = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
  snappy: { type: 'spring' as const, duration: 0.3, bounce: 0.1 },
  smooth: { type: 'spring' as const, duration: 0.7, bounce: 0.2 },
} as const satisfies Record<string, SpringConfig>

export const EASING_PRESETS = {
  easeOut: { type: 'easing' as const, easing: 'var(--ease-out)', duration: 0.25 },
  easeInOut: { type: 'easing' as const, easing: 'var(--ease-in-out)', duration: 0.3 },
  easeDrawer: { type: 'easing' as const, easing: 'var(--ease-drawer)', duration: 0.5 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
  quick: { type: 'easing' as const, easing: 'var(--ease-out)', duration: 0.15 },
  slow: { type: 'easing' as const, easing: 'var(--ease-in-out)', duration: 0.5 },
} as const satisfies Record<string, EasingConfig>

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function lerpColor(a: Color, b: Color, t: number): Color {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
    a: lerp(a.a, b.a, t),
  }
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }
}

export function lerpTransform(a: Transform, b: Transform, t: number): Transform {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    scaleX: lerp(a.scaleX, b.scaleX, t),
    scaleY: lerp(a.scaleY, b.scaleY, t),
    rotation: lerp(a.rotation, b.rotation, t),
    opacity: lerp(a.opacity, b.opacity, t),
  }
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
}

export function easeInOutExpo(t: number): number {
  return t === 0 ? 0 : t === 1 ? 1 : t < 0.5
    ? Math.pow(2, 20 * t - 10) / 2
    : (2 - Math.pow(2, -20 * t + 10)) / 2
}

export function spring(t: number, config: SpringConfig): number {
  const { duration, bounce } = config
  const omega = 2 * Math.PI / duration
  const zeta = 1 - bounce
  const dampedOmega = omega * Math.sqrt(1 - zeta * zeta)
  
  if (zeta >= 1) {
    return 1 - Math.exp(-omega * t) * (1 + omega * t)
  }
  
  return 1 - Math.exp(-zeta * omega * t) * (
    Math.cos(dampedOmega * t) + 
    (zeta * omega / dampedOmega) * Math.sin(dampedOmega * t)
  )
}

export function evaluateSpring(progress: number, config: SpringConfig): number {
  const clampedProgress = Math.max(0, Math.min(1, progress))
  return spring(clampedProgress, config)
}

export function evaluateEasing(progress: number, config: EasingConfig): number {
  const clampedProgress = Math.max(0, Math.min(1, progress))
  const { easing } = config
  
  switch (easing) {
    case 'var(--ease-out)':
      return easeOut(clampedProgress)
    case 'var(--ease-in-out)':
      return easeInOut(clampedProgress)
    case 'var(--ease-drawer)':
      return easeOutExpo(clampedProgress)
    case 'linear':
      return clampedProgress
    default:
      return easeOut(clampedProgress)
  }
}

export function evaluateAnimation(progress: number, config: AnimationConfig): number {
  if (config.type === 'spring') {
    return evaluateSpring(progress, config)
  }
  return evaluateEasing(progress, config)
}

export function getValueAtTime<T>(
  keyframes: { time: number; value: T; easing?: string }[],
  time: number,
  defaultValue: T
): T {
  if (keyframes.length === 0) return defaultValue
  if (keyframes.length === 1) return keyframes[0].value
  
  const sorted = [...keyframes].sort((a, b) => a.time - b.time)
  
  if (time <= sorted[0].time) return sorted[0].value
  if (time >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value
  
  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i]
    const next = sorted[i + 1]
    
    if (time >= current.time && time <= next.time) {
      const localProgress = (time - current.time) / (next.time - current.time)
      const easing = current.easing || 'ease-out'
      const easedProgress = applyEasing(localProgress, easing)
      return interpolate(current.value, next.value, easedProgress)
    }
  }
  
  return sorted[sorted.length - 1].value
}

function applyEasing(t: number, easing: string): number {
  switch (easing) {
    case 'ease-out':
    case 'var(--ease-out)':
      return easeOut(t)
    case 'ease-in-out':
    case 'var(--ease-in-out)':
      return easeInOut(t)
    case 'ease-drawer':
    case 'var(--ease-drawer)':
      return easeOutExpo(t)
    case 'linear':
      return t
    default:
      return easeOut(t)
  }
}

function interpolate<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') {
    return lerp(a, b, t) as T
  }
  if (isColor(a) && isColor(b)) {
    return lerpColor(a, b, t) as T
  }
  if (isPoint(a) && isPoint(b)) {
    return lerpPoint(a, b, t) as T
  }
  if (isTransform(a) && isTransform(b)) {
    return lerpTransform(a, b, t) as T
  }
  return t < 0.5 ? a : b
}

function isColor(v: unknown): v is Color {
  return typeof v === 'object' && v !== null && 'r' in v && 'g' in v && 'b' in v && 'a' in v
}

function isPoint(v: unknown): v is Point {
  return typeof v === 'object' && v !== null && 'x' in v && 'y' in v
}

function isTransform(v: unknown): v is Transform {
  return typeof v === 'object' && v !== null && 
    'x' in v && 'y' in v && 'scaleX' in v && 'scaleY' in v && 'rotation' in v && 'opacity' in v
}

export function createSpringConfig(preset: keyof typeof SPRING_PRESETS): SpringConfig {
  return SPRING_PRESETS[preset]
}

export function createEasingConfig(preset: keyof typeof EASING_PRESETS): EasingConfig {
  return EASING_PRESETS[preset]
}

export function staggerDelay(index: number, baseDelay: number, stagger: number): number {
  return baseDelay + index * stagger
}

export function calculateStaggerDelays(count: number, totalDuration: number, staggerMs: number): number[] {
  const delays: number[] = []
  const maxStagger = (count - 1) * staggerMs
  const startDelay = Math.max(0, (totalDuration - maxStagger) / 2)
  
  for (let i = 0; i < count; i++) {
    delays.push(startDelay + i * staggerMs)
  }
  
  return delays
}