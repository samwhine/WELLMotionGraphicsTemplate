import { describe, it, expect, vi } from 'vitest'
import { colorToString, parseColor, hexToColor, colorToHex, getResolutionSize, getSafeAreaInsets } from '@/engine/canvas'
import type { Color } from '@/types/engine'

describe('canvas utilities', () => {
  describe('colorToString', () => {
    it('should convert color to rgb string when alpha is 1', () => {
      const color: Color = { r: 255, g: 128, b: 0, a: 1 }
      expect(colorToString(color)).toBe('rgb(255, 128, 0)')
    })

    it('should convert color to rgba string when alpha < 1', () => {
      const color: Color = { r: 255, g: 128, b: 0, a: 0.5 }
      expect(colorToString(color)).toBe('rgba(255, 128, 0, 0.5)')
    })

    it('should handle zero alpha', () => {
      const color: Color = { r: 0, g: 0, b: 0, a: 0 }
      expect(colorToString(color)).toBe('rgba(0, 0, 0, 0)')
    })
  })

  describe('hexToColor', () => {
    it('should parse 6-digit hex', () => {
      const color = hexToColor('#FF8000')
      expect(color.r).toBe(255)
      expect(color.g).toBe(128)
      expect(color.b).toBe(0)
      expect(color.a).toBe(1)
    })

    it('should parse 8-digit hex with alpha', () => {
      const color = hexToColor('#FF800080')
      expect(color.r).toBe(255)
      expect(color.g).toBe(128)
      expect(color.b).toBe(0)
      expect(color.a).toBeCloseTo(128 / 255, 2)
    })

    it('should handle lowercase hex', () => {
      const color = hexToColor('#ff8000')
      expect(color.r).toBe(255)
      expect(color.g).toBe(128)
      expect(color.b).toBe(0)
    })
  })

  describe('colorToHex', () => {
    it('should convert color to hex', () => {
      const color: Color = { r: 255, g: 128, b: 0, a: 1 }
      expect(colorToHex(color)).toBe('#ff8000')
    })

    it('should handle zero values', () => {
      const color: Color = { r: 0, g: 0, b: 0, a: 1 }
      expect(colorToHex(color)).toBe('#000000')
    })

    it('should handle max values', () => {
      const color: Color = { r: 255, g: 255, b: 255, a: 1 }
      expect(colorToHex(color)).toBe('#ffffff')
    })
  })

  describe('getResolutionSize', () => {
    it('should return correct size for 16:9', () => {
      const size = getResolutionSize('16:9', '1080p')
      expect(size.width).toBe(1920)
      expect(size.height).toBe(1080)
    })

    it('should return correct size for 9:16', () => {
      const size = getResolutionSize('9:16', '1080p')
      expect(size.width).toBe(1080)
      expect(size.height).toBe(1920)
    })

    it('should return correct size for 1:1', () => {
      const size = getResolutionSize('1:1', '1080p')
      expect(size.width).toBe(1080)
      expect(size.height).toBe(1080)
    })

    it('should return correct size for 4:5', () => {
      const size = getResolutionSize('4:5', '1080p')
      expect(size.width).toBe(864)
      expect(size.height).toBe(1080)
    })

    it('should default to 16:9 for unknown ratio', () => {
      const size = getResolutionSize('unknown', '1080p')
      expect(size.width).toBe(1920)
      expect(size.height).toBe(1080)
    })
  })

  describe('getSafeAreaInsets', () => {
    it('should return consistent insets for all ratios', () => {
      const insets16 = getSafeAreaInsets('16:9')
      const insets9 = getSafeAreaInsets('9:16')
      const insets1 = getSafeAreaInsets('1:1')
      
      expect(insets16.top).toBe(24)
      expect(insets16.bottom).toBe(24)
      expect(insets16.left).toBe(24)
      expect(insets16.right).toBe(24)
      
      expect(insets9).toEqual(insets16)
      expect(insets1).toEqual(insets16)
    })
  })
})