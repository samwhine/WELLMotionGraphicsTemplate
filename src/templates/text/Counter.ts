import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawText, measureText, colorToString } from '@/engine/canvas'

interface CounterParams extends TemplateParams {
  startValue: number
  endValue: number
  prefix: string
  suffix: string
  separator: string
  decimals: number
  backgroundColor: Color
  textColor: Color
  fontSize: number
  fontWeight: number
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'ease-out' | 'ease-in-out' | 'linear'
  duration: number
  easing: 'ease-out' | 'ease-in-out' | 'linear' | 'spring'
}

const schema = {
  startValue: { key: 'startValue', label: 'Nilai Awal', type: 'number' as const, default: 0, min: -1000000, max: 1000000, step: 1, group: 'Konten' },
  endValue: { key: 'endValue', label: 'Nilai Akhir', type: 'number' as const, default: 10000, min: -1000000, max: 1000000, step: 1, group: 'Konten' },
  prefix: { key: 'prefix', label: 'Prefix', type: 'text' as const, default: '', group: 'Konten' },
  suffix: { key: 'suffix', label: 'Suffix', type: 'text' as const, default: '', group: 'Konten' },
  separator: { key: 'separator', label: 'Pemisah Ribuan', type: 'select' as const, default: ',', options: [
    { value: ',', label: 'Koma (1,000)' },
    { value: '.', label: 'Titik (1.000)' },
    { value: ' ', label: 'Spasi (1 000)' },
    { value: '', label: 'Tanpa (1000)' },
  ], group: 'Format' },
  decimals: { key: 'decimals', label: 'Desimal', type: 'number' as const, default: 0, min: 0, max: 4, step: 1, group: 'Format' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 72, min: 24, max: 200, step: 2, group: 'Gaya' },
  fontWeight: { key: 'fontWeight', label: 'Font Weight', type: 'number' as const, default: 700, min: 300, max: 800, step: 100, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'ease-out', options: [
    { value: 'ease-out', label: 'Ease Out' },
    { value: 'ease-in-out', label: 'Ease In Out' },
    { value: 'linear', label: 'Linear' },
    { value: 'spring', label: 'Spring' },
    { value: 'gentle', label: 'Spring Lembut' },
    { value: 'firm', label: 'Spring Tegas' },
    { value: 'bouncy', label: 'Spring Memantul' },
  ], group: 'Animasi' },
  duration: { key: 'duration', label: 'Durasi (detik)', type: 'number' as const, default: 2, min: 0.5, max: 10, step: 0.5, group: 'Animasi' },
  easing: { key: 'easing', label: 'Easing Type', type: 'select' as const, default: 'ease-out', options: [
    { value: 'ease-out', label: 'Ease Out' },
    { value: 'ease-in-out', label: 'Ease In Out' },
    { value: 'linear', label: 'Linear' },
    { value: 'spring', label: 'Spring' },
  ], group: 'Animasi' },
}

const defaults = {
  startValue: 0,
  endValue: 10000,
  prefix: '',
  suffix: '',
  separator: ',',
  decimals: 0,
  backgroundColor: { r: 0, g: 0, b: 0, a: 0 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  fontSize: 72,
  fontWeight: 700,
  animationPreset: 'ease-out',
  duration: 2,
  easing: 'ease-out',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.25 },
  'ease-out': { type: 'easing' as const, easing: 'var(--ease-out)', duration: 1 },
  'ease-in-out': { type: 'easing' as const, easing: 'var(--ease-in-out)', duration: 1 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
  spring: { type: 'spring' as const, duration: 1, bounce: 0.2 },
}

function getDuration(params: TemplateParams): number {
  const p = params as CounterParams
  return p.duration + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets['ease-out']
}

function formatNumber(value: number, separator: string, decimals: number): string {
  const fixed = value.toFixed(decimals)
  const parts = fixed.split('.')
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, separator)
  return parts.join('.')
}

function renderCounter(
  renderCtx: RenderContext,
  params: CounterParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { startValue, endValue, prefix, suffix, separator, decimals, backgroundColor, textColor, fontSize, fontWeight, animationPreset, duration, easing } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const animProgress = Math.min(1, progress * (getDuration(params) / params.duration))
  const easedProgress = evaluateAnimation(animProgress, animConfig)
  
  const currentValue = lerp(startValue, endValue, easedProgress)
  const formatted = formatNumber(currentValue, separator, decimals)
  const displayText = `${prefix}${formatted}${suffix}`
  
  const fontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: fontWeight,
    lineHeight: 1.1,
    letterSpacing: -0.02,
    color: textColor,
    align: 'center',
    baseline: 'middle',
  }
  
  drawText(ctx, displayText, width / 2, height / 2, fontStyle)
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderCounter(renderCtx, params as CounterParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderCounter(renderCtx, params as CounterParams, renderCtx.progress)
}

const counterTemplate: Template = {
  id: 'counter',
  name: 'Counter',
  category: 'Teks & Sosmed',
  description: 'Angka rolling dari awal ke akhir dengan prefix/suffix, pemisah ribuan, desimal, easing configurable',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'ease-out', name: 'Ease Out', params: { animationPreset: 'ease-out', duration: 2 } },
    { id: 'spring', name: 'Spring', params: { animationPreset: 'spring', duration: 2.5 } },
    { id: 'bouncy', name: 'Bouncy', params: { animationPreset: 'bouncy', duration: 3 } },
    { id: 'linear', name: 'Linear', params: { animationPreset: 'linear', duration: 1.5 } },
  ],
}

export default counterTemplate