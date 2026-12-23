'use client'

import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { colorToString, parseColor } from '@/engine/canvas'
import type { Color } from '@/types/engine'

interface ColorPickerProps {
  color: Color
  onChange: (color: Color) => void
  className?: string
}

const PRESET_COLORS: Color[] = [
  { r: 255, g: 0, b: 0, a: 1 },
  { r: 255, g: 165, b: 0, a: 1 },
  { r: 255, g: 255, b: 0, a: 1 },
  { r: 0, g: 255, b: 0, a: 1 },
  { r: 0, g: 255, b: 255, a: 1 },
  { r: 0, g: 0, b: 255, a: 1 },
  { r: 128, g: 0, b: 128, a: 1 },
  { r: 255, g: 0, b: 255, a: 1 },
  { r: 255, g: 255, b: 255, a: 1 },
  { r: 128, g: 128, b: 128, a: 1 },
  { r: 0, g: 0, b: 0, a: 1 },
  { r: 0, g: 122, b: 255, a: 1 },
  { r: 229, g: 229, b: 234, a: 1 },
  { r: 242, g: 242, b: 247, a: 1 },
]

export function ColorPicker({ color, onChange, className }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [hue, setHue] = useState(0)
  const [saturation, setSaturation] = useState(1)
  const [lightness, setLightness] = useState(0.5)
  const [alpha, setAlpha] = useState(1)
  const pickerRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLInputElement>(null)
  const saturationRef = useRef<HTMLInputElement>(null)
  
  useEffect(() => {
    const { r, g, b, a } = color
    const max = Math.max(r, g, b) / 255
    const min = Math.min(r, g, b) / 255
    let h = 0
    const l = (max + min) / 2
    const d = max - min
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
    
    if (d !== 0) {
      switch (max) {
        case r / 255: h = (g - b) / d / 255 + (g < b ? 6 : 0); break
        case g / 255: h = (b - r) / d / 255 + 2; break
        case b / 255: h = (r - g) / d / 255 + 4; break
      }
      h /= 6
    }
    
    setHue(h * 360)
    setSaturation(s)
    setLightness(l)
    setAlpha(a)
  }, [color])
  
  const hslToRgb = (h: number, s: number, l: number): { r: number; g: number; b: number } => {
    h /= 360
    const a = s * Math.min(l, 1 - l)
    const f = (n: number) => {
      const k = (n + h * 12) % 12
      return l - a * Math.max(Math.min(k - 3, 9 - k), -1)
    }
    return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) }
  }
  
  const currentColor = hslToRgb(hue, saturation, lightness)
  const currentColorWithAlpha = { ...currentColor, a: alpha }
  const colorString = colorToString(currentColorWithAlpha)
  
  const handleHueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setHue(parseFloat(e.target.value))
    onChange({ ...currentColor, a: alpha })
  }
  
  const handleAlphaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newAlpha = parseFloat(e.target.value)
    setAlpha(newAlpha)
    onChange({ ...currentColor, a: newAlpha })
  }
  
  const handlePickerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = 1 - (e.clientY - rect.top) / rect.height
    setSaturation(x)
    setLightness(y)
    onChange({ ...hslToRgb(hue, x, y), a: alpha })
  }
  
  const handlePresetClick = (preset: Color) => {
    const hex = colorToString(preset)
    const parsed = parseColor(hex)
    onChange(parsed)
    setIsOpen(false)
  }
  
  const handleClickOutside = (e: MouseEvent) => {
    if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
      setIsOpen(false)
    }
  }
  
  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
  
  return (
    <div className={cn('relative inline-block', className)} ref={pickerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-10 h-10 rounded-lg border border-border overflow-hidden transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ background: colorString }}
        aria-label="Color picker"
        aria-expanded={isOpen}
      >
        {alpha < 1 && (
          <div className="absolute inset-0" style={{
            backgroundImage: `repeating-conic-gradient(#ccc 0 25%, transparent 0 50%)`,
            backgroundSize: '20px 20px'
          }} />
        )}
      </button>
      
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 p-4 bg-popover border border-border rounded-lg shadow-lg animate-in fade-in-0 zoom-in-95">
          <div className="space-y-3">
            <div>
              <div
                className="relative h-32 w-full rounded-md cursor-crosshair"
                style={{
                  background: `linear-gradient(to right, hsl(${hue}, 0%, 50%), hsl(${hue}, 100%, 50%))`,
                }}
                onMouseDown={handlePickerClick}
                onMouseMove={(e) => e.buttons === 1 && handlePickerClick(e)}
              >
                <div
                  className="absolute w-4 h-4 rounded-full border-2 border-white shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${saturation * 100}%`,
                    top: `${(1 - lightness) * 100}%`,
                    borderColor: lightness > 0.5 ? '#000' : '#fff',
                  }}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <span className="w-16">Hue</span>
                <input
                  ref={hueRef}
                  type="range"
                  min="0"
                  max="360"
                  value={hue}
                  onChange={handleHueChange}
                  className="flex-1 h-2 appearance-none bg-transparent"
                  style={{
                    background: 'linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red)',
                  }}
                />
                <span className="w-12 text-right font-mono">{Math.round(hue)}°</span>
              </label>
              
              <label className="flex items-center gap-2 text-sm">
                <span className="w-16">Alpha</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={alpha}
                  onChange={handleAlphaChange}
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono">{Math.round(alpha * 100)}%</span>
              </label>
            </div>
            
            <div>
              <p className="text-xs text-muted-foreground mb-2">Preset</p>
              <div className="flex flex-wrap gap-1">
                {PRESET_COLORS.map((preset, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className="w-6 h-6 rounded border border-border hover:scale-110 transition-transform"
                    style={{ background: colorToString(preset) }}
                    aria-label={colorToString(preset)}
                  />
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={colorString}
                onChange={(e) => {
                  try {
                    const parsed = parseColor(e.target.value)
                    onChange(parsed)
                  } catch {}
                }}
                className="flex-1 text-xs font-mono"
                placeholder="rgba(r, g, b, a)"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

import { Input } from './ui/input'