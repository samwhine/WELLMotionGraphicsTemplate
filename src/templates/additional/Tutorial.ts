import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface TutorialParams extends TemplateParams {
  type: 'callout' | 'arrow' | 'highlight' | 'magnifier'
  title: string
  description: string
  backgroundColor: Color
  panelColor: Color
  textColor: Color
  accentColor: Color
  arrowColor: Color
  fontSize: number
  titleFontSize: number
  padding: number
  borderRadius: number
  arrowSize: number
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'pulse'
  pulseSpeed: number
  showClose: boolean
  targetPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'
  offset: number
}

const schema = {
  type: { key: 'type', label: 'Tipe Tutorial', type: 'select' as const, default: 'callout', options: [
    { value: 'callout', label: 'Callout' },
    { value: 'arrow', label: 'Arrow Pointer' },
    { value: 'highlight', label: 'Highlight Area' },
    { value: 'magnifier', label: 'Magnifier' },
  ], group: 'Konten' },
  title: { key: 'title', label: 'Judul', type: 'text' as const, default: 'Tip', group: 'Konten' },
  description: { key: 'description', label: 'Deskripsi', type: 'text' as const, default: 'This is a helpful tip!', group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0.5 }, group: 'Gaya' },
  panelColor: { key: 'panelColor', label: 'Warna Panel', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  accentColor: { key: 'accentColor', label: 'Warna Aksen', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Gaya' },
  arrowColor: { key: 'arrowColor', label: 'Warna Arrow', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 14, min: 10, max: 22, step: 1, group: 'Gaya' },
  titleFontSize: { key: 'titleFontSize', label: 'Ukuran Font Judul', type: 'number' as const, default: 18, min: 12, max: 28, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 20, min: 10, max: 48, step: 2, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 12, min: 4, max: 28, step: 1, group: 'Gaya' },
  arrowSize: { key: 'arrowSize', label: 'Ukuran Arrow', type: 'number' as const, default: 24, min: 12, max: 48, step: 2, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'pulse', label: 'Pulse' },
  ], group: 'Animasi' },
  pulseSpeed: { key: 'pulseSpeed', label: 'Kecepatan Pulse', type: 'number' as const, default: 1.5, min: 0.5, max: 3, step: 0.1, group: 'Animasi' },
  showClose: { key: 'showClose', label: 'Tampilkan Close', type: 'boolean' as const, default: true, group: 'Tampilan' },
  targetPosition: { key: 'targetPosition', label: 'Posisi Target', type: 'select' as const, default: 'center', options: [
    { value: 'top-left', label: 'Kiri Atas' },
    { value: 'top-right', label: 'Kanan Atas' },
    { value: 'bottom-left', label: 'Kiri Bawah' },
    { value: 'bottom-right', label: 'Kanan Bawah' },
    { value: 'center', label: 'Tengah' },
  ], group: 'Layout' },
  offset: { key: 'offset', label: 'Offset', type: 'number' as const, default: 20, min: 0, max: 100, step: 5, group: 'Layout' },
}

const defaults = {
  type: 'callout',
  title: 'Tip',
  description: 'This is a helpful tip!',
  backgroundColor: { r: 0, g: 0, b: 0, a: 0.5 },
  panelColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 0, g: 0, b: 0, a: 1 },
  accentColor: { r: 0, g: 122, b: 255, a: 1 },
  arrowColor: { r: 0, g: 122, b: 255, a: 1 },
  fontSize: 14,
  titleFontSize: 18,
  padding: 20,
  borderRadius: 12,
  arrowSize: 24,
  animationPreset: 'gentle',
  pulseSpeed: 1.5,
  showClose: true,
  targetPosition: 'center',
  offset: 20,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
  pulse: { type: 'spring' as const, duration: 1, bounce: 0.3 },
}

function getDuration(params: TemplateParams): number {
  return 5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawCallout(renderCtx: RenderContext, params: TutorialParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { title, description, backgroundColor, panelColor, textColor, accentColor, padding, borderRadius, titleFontSize, fontSize } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const panelWidth = Math.min(340, width * 0.8)
  const panelHeight = 140
  const centerX = width / 2
  const centerY = height / 2
  
  const panelX = centerX - panelWidth / 2
  const panelY = centerY - panelHeight / 2
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-centerX, -centerY)
  
  drawRoundedRect(ctx, panelX, panelY, panelWidth, panelHeight, borderRadius)
  ctx.fillStyle = colorToString(panelColor)
  ctx.fill()
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.1)'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 8
  ctx.shadowBlur = 24
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const accentBarWidth = 4
  drawRoundedRect(ctx, panelX, panelY, accentBarWidth, panelHeight, accentBarWidth / 2)
  ctx.fillStyle = colorToString(accentColor)
  ctx.fill()
  
  const titleFontStyle = {
    family: 'Inter',
    size: titleFontSize,
    weight: 600,
    lineHeight: 1.3,
    letterSpacing: -0.02,
    color: textColor,
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.title, panelX + padding + accentBarWidth + 8, panelY + padding, titleFontStyle)
  
  const descFontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.01,
    color: { ...textColor, a: 0.7 },
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.description, panelX + padding + accentBarWidth + 8, panelY + padding + titleFontSize * 1.3 + 8, descFontStyle)
  
  if (params.showClose) {
    const closeSize = 24
    const closeX = panelX + panelWidth - padding - closeSize
    const closeY = panelY + padding
    
    ctx.strokeStyle = colorToString({ ...textColor, a: 0.4 })
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(closeX, closeY)
    ctx.lineTo(closeX + closeSize, closeY + closeSize)
    ctx.moveTo(closeX + closeSize, closeY)
    ctx.lineTo(closeX, closeY + closeSize)
    ctx.stroke()
  }
  
  ctx.restore()
}

function drawArrow(renderCtx: RenderContext, params: TutorialParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, panelColor, textColor, accentColor, arrowColor, padding, borderRadius, titleFontSize, fontSize, arrowSize, targetPosition, offset } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const panelWidth = 280
  const panelHeight = 100
  
  let panelX: number
  let panelY: number
  let arrowX: number
  let arrowY: number
  let arrowRotation: number
  
  switch (params.targetPosition) {
    case 'top-left':
      panelX = offset
      panelY = offset
      arrowX = panelX + panelWidth / 2
      arrowY = panelY + panelHeight
      arrowRotation = Math.PI / 2
      break
    case 'top-right':
      panelX = width - panelWidth - offset
      panelY = offset
      arrowX = panelX + panelWidth / 2
      arrowY = panelY + panelHeight
      arrowRotation = Math.PI / 2
      break
    case 'bottom-left':
      panelX = offset
      panelY = height - panelHeight - offset
      arrowX = panelX + panelWidth / 2
      arrowY = panelY
      arrowRotation = -Math.PI / 2
      break
    case 'bottom-right':
      panelX = width - panelWidth - offset
      panelY = height - panelHeight - offset
      arrowX = panelX + panelWidth / 2
      arrowY = panelY
      arrowRotation = -Math.PI / 2
      break
    default:
      panelX = (width - panelWidth) / 2
      panelY = (height - panelHeight) / 2
      arrowX = panelX + panelWidth / 2
      arrowY = panelY + panelHeight / 2
      arrowRotation = 0
  }
  
  ctx.save()
  ctx.translate(panelX + panelWidth / 2, panelY + panelHeight / 2)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-(panelX + panelWidth / 2), -(panelY + panelHeight / 2))
  
  drawRoundedRect(ctx, panelX, panelY, panelWidth, panelHeight, borderRadius)
  ctx.fillStyle = colorToString(panelColor)
  ctx.fill()
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.1)'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 8
  ctx.shadowBlur = 24
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const titleFontStyle = {
    family: 'Inter',
    size: titleFontSize,
    weight: 600,
    lineHeight: 1.3,
    letterSpacing: -0.02,
    color: textColor,
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.title, panelX + padding, panelY + padding, titleFontStyle)
  
  const descFontStyle = {
    family: 'Inter',
    size: params.fontSize,
    weight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.01,
    color: { ...textColor, a: 0.7 },
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.description, panelX + padding, panelY + padding + titleFontSize * 1.3 + 4, descFontStyle)
  
  ctx.save()
  ctx.translate(arrowX, arrowY)
  ctx.rotate(arrowRotation)
  
  const pulseScale = 1 + Math.sin(renderCtx.time * params.pulseSpeed * 2) * 0.15
  ctx.scale(pulseScale, pulseScale)
  
  ctx.fillStyle = colorToString(arrowColor)
  ctx.beginPath()
  ctx.moveTo(-arrowSize / 2, -arrowSize / 4)
  ctx.lineTo(0, arrowSize / 4)
  ctx.lineTo(arrowSize / 2, -arrowSize / 4)
  ctx.lineTo(arrowSize / 2, arrowSize / 4)
  ctx.lineTo(-arrowSize / 2, arrowSize / 4)
  ctx.closePath()
  ctx.fill()
  
  ctx.restore()
  ctx.restore()
}

function drawHighlight(renderCtx: RenderContext, params: TutorialParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, panelColor, textColor, accentColor, padding, borderRadius, titleFontSize, fontSize } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const targetX = width / 2
  const targetY = height / 2
  const targetWidth = 200
  const targetHeight = 120
  const targetX1 = targetX - targetWidth / 2
  const targetY1 = targetY - targetHeight / 2
  
  ctx.strokeStyle = colorToString(accentColor)
  ctx.lineWidth = 3
  ctx.setLineDash([10, 5])
  ctx.lineDashOffset = -renderCtx.time * 50
  
  const pulseScale = 1 + Math.sin(renderCtx.time * params.pulseSpeed * 2) * 0.05
  ctx.save()
  ctx.translate(targetX, targetY)
  ctx.scale(pulseScale * easedProgress, pulseScale * easedProgress)
  ctx.translate(-targetX, -targetY)
  
  drawRoundedRect(ctx, targetX1, targetY1, targetWidth, targetHeight, borderRadius)
  ctx.stroke()
  ctx.restore()
  
  const panelWidth = 280
  const panelHeight = 100
  const panelX = targetX1 - panelWidth - 20
  const panelY = targetY1
  
  ctx.save()
  ctx.translate(panelX + panelWidth / 2, panelY + panelHeight / 2)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-(panelX + panelWidth / 2), -(panelY + panelHeight / 2))
  
  drawRoundedRect(ctx, panelX, panelY, panelWidth, panelHeight, 12)
  ctx.fillStyle = colorToString(panelColor)
  ctx.fill()
  
  const titleFontStyle = {
    family: 'Inter',
    size: titleFontSize,
    weight: 600,
    lineHeight: 1.3,
    letterSpacing: -0.02,
    color: params.textColor,
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.title, panelX + padding, panelY + padding, titleFontStyle)
  
  const descFontStyle = {
    family: 'Inter',
    size: params.fontSize,
    weight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.01,
    color: { ...params.textColor, a: 0.7 },
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.description, panelX + padding, panelY + padding + titleFontSize * 1.3 + 4, descFontStyle)
  
  ctx.restore()
}

function drawMagnifier(renderCtx: RenderContext, params: TutorialParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, panelColor, textColor, accentColor, padding, borderRadius, titleFontSize, fontSize } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const centerX = width / 2
  const centerY = height / 2
  const magnifierRadius = 100
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-centerX, -centerY)
  
  ctx.strokeStyle = colorToString(accentColor)
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(centerX, centerY, magnifierRadius, 0, Math.PI * 2)
  ctx.stroke()
  
  ctx.beginPath()
  ctx.arc(centerX, centerY, magnifierRadius, 0, Math.PI * 2)
  ctx.clip()
  
  const magX = centerX - magnifierRadius
  const magY = centerY - magnifierRadius
  
  ctx.fillStyle = '#f0f0f0'
  ctx.fillRect(magX, magY, magnifierRadius * 2, magnifierRadius * 2)
  
  ctx.font = `${magnifierRadius * 0.3}px "Noto Color Emoji"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('🔍', centerX, centerY)
  
  ctx.restore()
  
  const panelWidth = 280
  const panelHeight = 100
  const panelX = centerX - panelWidth / 2
  const panelY = centerY + magnifierRadius + 30
  
  ctx.save()
  ctx.translate(panelX + panelWidth / 2, panelY + panelHeight / 2)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-(panelX + panelWidth / 2), -(panelY + panelHeight / 2))
  
  drawRoundedRect(ctx, panelX, panelY, panelWidth, panelHeight, 12)
  ctx.fillStyle = colorToString(panelColor)
  ctx.fill()
  
  const titleFontStyle = {
    family: 'Inter',
    size: titleFontSize,
    weight: 600,
    lineHeight: 1.3,
    letterSpacing: -0.02,
    color: params.textColor,
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.title, panelX + padding, panelY + padding, titleFontStyle)
  
  const descFontStyle = {
    family: 'Inter',
    size: params.fontSize,
    weight: 400,
    lineHeight: 1.5,
    letterSpacing: -0.01,
    color: { ...params.textColor, a: 0.7 },
    align: 'left' as const,
    baseline: 'top' as const,
  }
  drawText(ctx, params.description, panelX + padding, panelY + padding + titleFontSize * 1.3 + 4, descFontStyle)
  
  ctx.restore()
}

function renderTutorial(
  renderCtx: RenderContext,
  params: TutorialParams,
  progress: number
): void {
  switch (params.type) {
    case 'callout':
      drawCallout(renderCtx, params, progress)
      break
    case 'arrow':
      drawArrow(renderCtx, params, progress)
      break
    case 'highlight':
      drawHighlight(renderCtx, params, progress)
      break
    case 'magnifier':
      drawMagnifier(renderCtx, params, progress)
      break
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderTutorial(renderCtx, params as TutorialParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderTutorial(renderCtx, params as TutorialParams, renderCtx.progress)
}

const tutorialTemplate: Template = {
  id: 'tutorial',
  name: 'Tutorial',
  category: 'Tambahan',
  description: 'Tutorial: callout, arrow pointer, highlight area, magnifier dengan pulse animation',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'callout', name: 'Callout', params: { type: 'callout' } },
    { id: 'arrow', name: 'Arrow', params: { type: 'arrow', targetPosition: 'bottom-right' } },
    { id: 'highlight', name: 'Highlight', params: { type: 'highlight' } },
    { id: 'magnifier', name: 'Magnifier', params: { type: 'magnifier' } },
  ],
}

export default tutorialTemplate