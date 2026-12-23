import { describe, it, expect } from 'vitest'
import { lerp, lerpColor, lerpPoint, lerpTransform, easeOut, easeInOut, evaluateAnimation, SPRING_PRESETS, EASING_PRESETS } from '@/engine/animation'
import type { Color, Point, Transform, SpringConfig, EasingConfig } from '@/types/engine'

describe('animation utilities', () => {
  describe('lerp', () => {
    it('should interpolate between two numbers', () => {
      expect(lerp(0, 10, 0)).toBe(0)
      expect(lerp(0, 10, 0.5)).toBe(5)
      expect(lerp(0, 10, 1)).toBe(10)
      expect(lerp(10, 0, 0.5)).toBe(5)
    })
  })

  describe('lerpColor', () => {
    it('should interpolate between two colors', () => {
      const colorA: Color = { r: 0, g: 0, b: 0, a: 1 }
      const colorB: Color = { r: 255, g: 255, b: 255, a: 1 }
      
      const mid = lerpColor(colorA, colorB, 0.5)
      expect(mid.r).toBe(128)
      expect(mid.g).toBe(128)
      expect(mid.b).toBe(128)
      expect(mid.a).toBe(1)
    })

    it('should interpolate alpha', () => {
      const colorA: Color = { r: 255, g: 0, b: 0, a: 0 }
      const colorB: Color = { r: 255, g: 0, b: 0, a: 1 }
      
      const mid = lerpColor(colorA, colorB, 0.5)
      expect(mid.a).toBe(0.5)
    })
  })

  describe('lerpPoint', () => {
    it('should interpolate between two points', () => {
      const a: Point = { x: 0, y: 0 }
      const b: Point = { x: 10, y: 20 }
      
      const mid = lerpPoint(a, b, 0.5)
      expect(mid.x).toBe(5)
      expect(mid.y).toBe(10)
    })
  })

  describe('lerpTransform', () => {
    it('should interpolate between two transforms', () => {
      const a: Transform = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 }
      const b: Transform = { x: 100, y: 100, scaleX: 2, scaleY: 2, rotation: Math.PI, opacity: 0 }
      
      const mid = lerpTransform(a, b, 0.5)
      expect(mid.x).toBe(50)
      expect(mid.y).toBe(50)
      expect(mid.scaleX).toBe(1.5)
      expect(mid.scaleY).toBe(1.5)
      expect(mid.rotation).toBe(Math.PI / 2)
      expect(mid.opacity).toBe(0.5)
    })
  })

  describe('easing functions', () => {
    it('easeOut should start fast and end slow', () => {
      expect(easeOut(0)).toBe(0)
      expect(easeOut(1)).toBe(1)
      expect(easeOut(0.5)).toBeGreaterThan(0.5)
    })

    it('easeInOut should be symmetric', () => {
      expect(easeInOut(0)).toBe(0)
      expect(easeInOut(1)).toBe(1)
      expect(easeInOut(0.5)).toBe(0.5)
      expect(easeInOut(0.25)).toBeLessThan(0.25)
      expect(easeInOut(0.75)).toBeGreaterThan(0.75)
    })
  })

  describe('evaluateAnimation', () => {
    it('should evaluate spring config', () => {
      const springConfig: SpringConfig = { type: 'spring', duration: 0.5, bounce: 0.2 }
      expect(evaluateAnimation(0, springConfig)).toBe(0)
      expect(evaluateAnimation(1, springConfig)).toBeGreaterThan(0.99)
      expect(evaluateAnimation(0.5, springConfig)).toBeGreaterThan(0)
    })

    it('should evaluate easing config', () => {
      const easingConfig: EasingConfig = { type: 'easing', easing: 'var(--ease-out)', duration: 0.25 }
      expect(evaluateAnimation(0, easingConfig)).toBe(0)
      expect(evaluateAnimation(1, easingConfig)).toBe(1)
      expect(evaluateAnimation(0.5, easingConfig)).toBeGreaterThan(0.5)
    })
  })

  describe('SPRING_PRESETS', () => {
    it('should have all required presets', () => {
      expect(SPRING_PRESETS.gentle).toBeDefined()
      expect(SPRING_PRESETS.firm).toBeDefined()
      expect(SPRING_PRESETS.bouncy).toBeDefined()
      expect(SPRING_PRESETS.snappy).toBeDefined()
      expect(SPRING_PRESETS.smooth).toBeDefined()
    })

    it('should have correct types', () => {
      Object.values(SPRING_PRESETS).forEach(preset => {
        expect(preset.type).toBe('spring')
        expect(preset.duration).toBeGreaterThan(0)
        expect(preset.bounce).toBeGreaterThanOrEqual(0)
      })
    })
  })

  describe('EASING_PRESETS', () => {
    it('should have all required presets', () => {
      expect(EASING_PRESETS.easeOut).toBeDefined()
      expect(EASING_PRESETS.easeInOut).toBeDefined()
      expect(EASING_PRESETS.easeDrawer).toBeDefined()
      expect(EASING_PRESETS.linear).toBeDefined()
      expect(EASING_PRESETS.quick).toBeDefined()
      expect(EASING_PRESETS.slow).toBeDefined()
    })

    it('should have correct types', () => {
      Object.values(EASING_PRESETS).forEach(preset => {
        expect(preset.type).toBe('easing')
        expect(preset.duration).toBeGreaterThan(0)
        expect(typeof preset.easing).toBe('string')
      })
    })
  })
})