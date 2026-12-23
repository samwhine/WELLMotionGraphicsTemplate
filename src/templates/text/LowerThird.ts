import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString } from '@/engine/canvas'

interface LowerThirdParams extends TemplateParams {
  name: string
  subtitle: string
  icon: string
  backgroundColor: Color
  lineColor: Color
  textColor: Color
  nameColor: Color
  subtitleColor: Color
  borderRadius: number
  padding: number
  lineWidth: number
  lineHeight: number
  fontSize: number
  nameFontSize: number
  subtitleFontSize: number
  gap: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  lineAnimation: 'draw' | 'grow' | 'slide'
}

const schema = {
  name: { key: 'name', label: 'Nama', type: 'text' as const, default: 'John Doe', group: 'Konten' },
  subtitle: { key: 'subtitle', label: 'Subjudul', type: 'text' as const, default: 'Senior Designer', group: 'Konten' },
  icon: { key: 'icon', label: 'Ikon (emoji)', type: 'text' as const, default: '👤', group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0.8 }, group: 'Gaya' },
  lineColor: { key: 'lineColor', label: 'Warna Garis', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  nameColor: { key: 'nameColor', label: 'Warna Nama', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  subtitleColor: { key: 'subtitleColor', label: 'Warna Subjudul', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 0.7 }, group: 'Gaya' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 8, min: 0, max: 24, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 20, min: 10, max: 48, step: 2, group: 'Layout' },
  lineWidth: { key: 'lineWidth', label: 'Lebar Garis', type: 'number' as const, default: 4, min: 2, max: 12, step: 1, group: 'Gaya' },
  lineHeight: { key: 'lineHeight', label: 'Tinggi Garis', type: 'number' as const, default: 60, min: 20, max: 120, step: 5, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 14, min: 10, max: 22, step: 1, group: 'Gaya' },
  nameFontSize: { key: 'nameFontSize', label: 'Ukuran Font Nama', type: 'number' as const, default: 24, min: 16, max: 36, step: 2, group: 'Gaya' },
  subtitleFontSize: { key: 'subtitleFontSize', label: 'Ukuran Font Subjudul', type: 'number' as const, default: 16, min: 11, max: 24, step: 1, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap Nama-Subjudul', type: 'number' as const, default: 6, min: 2, max: 20, step: 1, group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  lineAnimation: { key: 'lineAnimation', label: 'Animasi Garis', type: 'select' as const, default: 'draw', options: [
    { value: 'draw', label: 'Draw (Tulis)' },
    { value: 'grow', label: 'Grow (Memanjang)' },
    { value: 'slide', label: 'Slide (Geser)' },
  ], group: 'Animasi' },
}

const defaults = {
  name: 'John Doe',
  subtitle: 'Senior Designer',
  icon: '👤',
  backgroundColor: { r: 0, g: 0, b: 0, a: 0.8 },
  lineColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  nameColor: { r: 255, g: 255, b: 255, a: 1 },
  subtitleColor: { r: 255, g: 255, b: 255, a: 0.7 },
  borderRadius: 8,
  padding: 20,
  lineWidth: 4,
  lineHeight: 60,
  fontSize: 14,
  nameFontSize: 24,
  subtitleFontSize: 16,
  gap: 6,
  animationPreset: 'gentle',
  lineAnimation: 'draw',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  return 6
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderLowerThird(
  renderCtx: RenderContext,
  params: LowerThirdParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { name, subtitle, icon, backgroundColor, lineColor, textColor, nameColor, subtitleColor, borderRadius, padding, lineWidth, lineHeight, fontSize, nameFontSize, subtitleFontSize, gap, lineAnimation } = params
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const enterProgress = Math.min(1, progress * 2)
  const easedEnter = evaluateAnimation(enterProgress, animConfig)
  const exitProgress = Math.max(0, (progress - 0.8) / 0.2)
  const easedExit = evaluateAnimation(1 - exitProgress, { type: 'easing', easing: 'var(--ease-out)', duration: 0.3 })
  
  const overallProgress = progress < 0.5 ? easedEnter : (1 - easedExit)
  
  const contentWidth = width * 0.6
  const contentHeight = lineHeight + padding * 2
  const x = padding
  const y = height - contentHeight - padding
  
  ctx.save()
  ctx.translate(x, y)
  
  const lineProgress = Math.min(1, overallProgress * 2)
  const textProgress = Math.max(0, (overallProgress - 0.3) / 0.7)
  const easedText = evaluateAnimation(textProgress, animConfig)
  
  let currentLineWidth = 0
  let currentLineHeight = 0
  
  if (lineAnimation === 'draw') {
    currentLineWidth = lineWidth
    currentLineHeight = lineHeight * lineProgress
  } else if (lineAnimation === 'grow') {
    currentLineWidth = lineWidth * lineProgress
    currentLineHeight = lineHeight
  } else {
    currentLineWidth = lineWidth
    currentLineHeight = lineHeight
    ctx.translate((1 - lineProgress) * 100, 0)
  }
  
  ctx.fillStyle = colorToString(backgroundColor)
  drawRoundedRect(ctx, 0, 0, contentWidth, contentHeight, borderRadius)
  ctx.fill()
  
  ctx.fillStyle = colorToString(lineColor)
  const lineX = padding
  const lineY = padding + (lineHeight - currentLineHeight) / 2
  drawRoundedRect(ctx, lineX, lineY, currentLineWidth, currentLineHeight, currentLineWidth / 2)
  ctx.fill()
  
  const contentX = lineX + currentLineWidth + 16
  const contentWidthAvail = contentWidth - contentX - padding
  
  const nameFontStyle: FontStyle = {
    family: 'Inter',
    size: nameFontSize,
    weight: 600,
    lineHeight: 1.25,
    letterSpacing: -0.02,
    color: nameColor,
    align: 'left',
    baseline: 'top',
  }
  
  const subtitleFontStyle: FontStyle = {
    family: 'Inter',
    size: subtitleFontSize,
    weight: 400,
    lineHeight: 1.35,
    letterSpacing: -0.01,
    color: subtitleColor,
    align: 'left',
    baseline: 'top',
  }
  
  ctx.save()
  ctx.translate(contentX, padding)
  ctx.scale(easedText, easedText)
  ctx.translate(-contentX, -padding)
  
  drawText(ctx, name, contentX, padding, nameFontStyle)
  drawText(ctx, subtitle, contentX, padding + nameFontSize * 1.25 + gap, subtitleFontStyle)
  
  ctx.restore()
  ctx.restore()
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderLowerThird(renderCtx, params as LowerThirdParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderLowerThird(renderCtx, params as LowerThirdParams, renderCtx.progress)
}

const lowerThirdTemplate: Template = {
  id: 'lower-third',
  name: 'Lower Third',
  category: 'Teks & Sosmed',
  description: 'Lower third dengan garis animasi (draw/grow/slide), nama dan subjudul, wipe text animation',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'light', name: 'Light', params: { backgroundColor: { r: 255, g: 255, b: 255, a: 0.9 }, lineColor: { r: 0, g: 122, b: 255, a: 1 }, textColor: { r: 0, g: 0, b: 0, a: 1 }, nameColor: { r: 0, g: 0, b: 0, a: 1 }, subtitleColor: { r: 0, g: 0, b: 0, a: 0.7 } } },
    { id: 'dark', name: 'Dark', params: { backgroundColor: { r: 0, g: 0, b: 0, a: 0.9 }, lineColor: { r: 255, g: 255, b: 255, a: 1 }, textColor: { r: 255, g: 255, b: 255, a: 1 }, nameColor: { r: 255, g: 255, b: 255, a: 1 }, subtitleColor: { r: 255, g: 255, b: 255, a: 0.7 } } },
    { id: 'brand', name: 'Brand', params: { backgroundColor: { r: 255, g: 255, b: 255, a: 0.9 }, lineColor: { r: 255, g: 59, b: 48, a: 1 }, textColor: { r: 0, g: 0, b: 0, a: 1 }, nameColor: { r: 255, g: 59, b: 48, a: 1 }, subtitleColor: { r: 255, g: 59, b: 48, a: 0.7 } } },
  ],
}

export default lowerThirdTemplate