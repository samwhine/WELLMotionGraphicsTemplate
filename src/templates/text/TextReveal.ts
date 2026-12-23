import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawText, measureText, colorToString } from '@/engine/canvas'

interface TextRevealParams extends TemplateParams {
  text: string
  mode: 'character' | 'word' | 'line'
  backgroundColor: Color
  textColor: Color
  fontSize: number
  fontWeight: number
  lineHeight: number
  letterSpacing: number
  staggerDelay: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  blurStart: number
  blurEnd: number
}

const schema = {
  text: { key: 'text', label: 'Teks', type: 'text' as const, default: 'Hello World', group: 'Konten' },
  mode: { key: 'mode', label: 'Mode Reveal', type: 'select' as const, default: 'word', options: [
    { value: 'character', label: 'Per Karakter' },
    { value: 'word', label: 'Per Kata' },
    { value: 'line', label: 'Per Baris' },
  ], group: 'Animasi' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 48, min: 24, max: 120, step: 2, group: 'Gaya' },
  fontWeight: { key: 'fontWeight', label: 'Font Weight', type: 'number' as const, default: 600, min: 300, max: 800, step: 100, group: 'Gaya' },
  lineHeight: { key: 'lineHeight', label: 'Line Height', type: 'number' as const, default: 1.2, min: 1, max: 2, step: 0.1, group: 'Gaya' },
  letterSpacing: { key: 'letterSpacing', label: 'Letter Spacing', type: 'number' as const, default: -0.02, min: -0.1, max: 0.1, step: 0.01, group: 'Gaya' },
  staggerDelay: { key: 'staggerDelay', label: 'Delay Stagger (ms)', type: 'number' as const, default: 50, min: 10, max: 200, step: 5, group: 'Animasi' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  blurStart: { key: 'blurStart', label: 'Blur Awal', type: 'number' as const, default: 8, min: 0, max: 20, step: 1, group: 'Gaya' },
  blurEnd: { key: 'blurEnd', label: 'Blur Akhir', type: 'number' as const, default: 0, min: 0, max: 20, step: 1, group: 'Gaya' },
}

const defaults = {
  text: 'Hello World',
  mode: 'word',
  backgroundColor: { r: 0, g: 0, b: 0, a: 0 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  fontSize: 48,
  fontWeight: 600,
  lineHeight: 1.2,
  letterSpacing: -0.02,
  staggerDelay: 50,
  animationPreset: 'gentle',
  blurStart: 8,
  blurEnd: 0,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as TextRevealParams
  let units = 1
  if (p.mode === 'character') units = p.text.length
  else if (p.mode === 'word') units = p.text.split(' ').length
  else units = p.text.split('\n').length
  return 0.5 + units * p.staggerDelay / 1000 + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function splitText(text: string, mode: 'character' | 'word' | 'line'): string[] {
  if (mode === 'character') return text.split('')
  if (mode === 'word') return text.split(/(\s+)/).filter(s => s.trim() || s === ' ')
  return text.split('\n')
}

function renderTextReveal(
  renderCtx: RenderContext,
  params: TextRevealParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { text, mode, backgroundColor, textColor, fontSize, fontWeight, lineHeight, letterSpacing, staggerDelay, blurStart, blurEnd } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const units = splitText(text, mode)
  const unitCount = units.length
  
  const centerX = width / 2
  const centerY = height / 2
  
  const totalText = units.join('')
  const fontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: fontWeight,
    lineHeight,
    letterSpacing,
    color: textColor,
    align: 'center',
    baseline: 'middle',
  }
  
  ctx.font = `${fontStyle.weight} ${fontStyle.size}px "${fontStyle.family}"`
  const totalWidth = measureText(ctx, totalText, fontStyle).width
  const totalHeight = fontSize * lineHeight
  
  const startX = centerX - totalWidth / 2
  const startY = centerY - totalHeight / 2
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const unitDuration = staggerDelay / 1000
  const totalAnimDuration = unitCount * unitDuration
  
  let currentX = startX
  let currentY = startY
  
  units.forEach((unit, index) => {
    const unitStartTime = index * unitDuration
    const unitEndTime = unitStartTime + totalAnimDuration
    const unitProgress = Math.max(0, Math.min(1, (progress * getDuration(params) - unitStartTime) / unitDuration))
    const easedProgress = evaluateAnimation(unitProgress, animConfig)
    
    const blur = blurStart + (blurEnd - blurStart) * easedProgress
    const opacity = easedProgress
    const translateY = (1 - easedProgress) * 30
    const scale = 0.8 + 0.2 * easedProgress
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(currentX, currentY)
    ctx.translate(0, translateY)
    ctx.scale(scale, scale)
    ctx.translate(0, -translateY)
    ctx.filter = `blur(${blur}px)`
    
    ctx.font = `${fontStyle.weight} ${fontStyle.size}px "${fontStyle.family}"`
    ctx.fillStyle = colorToString(textColor)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(unit, 0, 0)
    
    ctx.restore()
    
    if (mode === 'character') {
      const metrics = ctx.measureText(unit)
      currentX += metrics.width
    } else if (mode === 'word') {
      const metrics = ctx.measureText(unit)
      currentX += metrics.width
    } else {
      currentX = startX
      currentY += fontSize * lineHeight
    }
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderTextReveal(renderCtx, params as TextRevealParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderTextReveal(renderCtx, params as TextRevealParams, renderCtx.progress)
}

const textRevealTemplate: Template = {
  id: 'text-reveal',
  name: 'Text Reveal',
  category: 'Teks & Sosmed',
  description: 'Text reveal per karakter/kata/baris dengan stagger, blur to sharp, stagger 40-80ms',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'character', name: 'Character', params: { mode: 'character', staggerDelay: 30, fontSize: 64 } },
    { id: 'word', name: 'Word', params: { mode: 'word', staggerDelay: 60, fontSize: 48 } },
    { id: 'line', name: 'Line', params: { mode: 'line', staggerDelay: 100, fontSize: 40 } },
  ],
}

export default textRevealTemplate