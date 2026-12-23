import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawText, measureText, colorToString, colorToHex, drawRoundedRect } from '@/engine/canvas'

interface TitleParams extends TemplateParams {
  type: 'kinetic' | 'quote' | 'countdown' | 'year-change' | 'end-credits'
  text: string
  lines: string[]
  backgroundColor: Color
  textColor: Color
  accentColor: Color
  fontSize: number
  fontWeight: number
  lineHeight: number
  letterSpacing: number
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear' | 'typewriter'
  staggerDelay: number
  direction: 'up' | 'down' | 'left' | 'right' | 'scale' | 'blur'
  countdownTarget: number
  countdownStart: number
  yearFrom: number
  yearTo: number
  credits: Array<{ role: string; name: string }>
  padding: number
}

const schema = {
  type: { key: 'type', label: 'Tipe Title', type: 'select' as const, default: 'kinetic', options: [
    { value: 'kinetic', label: 'Kinetic Typography' },
    { value: 'quote', label: 'Quote Card' },
    { value: 'countdown', label: 'Countdown' },
    { value: 'year-change', label: 'Year Change' },
    { value: 'end-credits', label: 'End Credits' },
  ], group: 'Konten' },
  text: { key: 'text', label: 'Teks Utama', type: 'text' as const, default: 'Hello World', group: 'Konten' },
  lines: { key: 'lines', label: 'Baris Teks', type: 'array' as const, default: ['Line 1', 'Line 2', 'Line 3'], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  accentColor: { key: 'accentColor', label: 'Warna Aksen', type: 'color' as const, default: { r: 255, g: 59, b: 48, a: 1 }, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 64, min: 24, max: 200, step: 2, group: 'Gaya' },
  fontWeight: { key: 'fontWeight', label: 'Font Weight', type: 'number' as const, default: 700, min: 300, max: 900, step: 100, group: 'Gaya' },
  lineHeight: { key: 'lineHeight', label: 'Line Height', type: 'number' as const, default: 1.2, min: 1, max: 2, step: 0.1, group: 'Gaya' },
  letterSpacing: { key: 'letterSpacing', label: 'Letter Spacing', type: 'number' as const, default: -0.02, min: -0.1, max: 0.1, step: 0.01, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'linear', label: 'Linear' },
    { value: 'typewriter', label: 'Typewriter' },
  ], group: 'Animasi' },
  staggerDelay: { key: 'staggerDelay', label: 'Delay Stagger (ms)', type: 'number' as const, default: 80, min: 20, max: 200, step: 10, group: 'Animasi' },
  direction: { key: 'direction', label: 'Arah Animasi', type: 'select' as const, default: 'up', options: [
    { value: 'up', label: 'Naik' },
    { value: 'down', label: 'Turun' },
    { value: 'left', label: 'Kiri' },
    { value: 'right', label: 'Kanan' },
    { value: 'scale', label: 'Scale' },
    { value: 'blur', label: 'Blur to Sharp' },
  ], group: 'Animasi' },
  countdownTarget: { key: 'countdownTarget', label: 'Target Countdown', type: 'number' as const, default: 0, min: 0, max: 3600, step: 1, group: 'Konten' },
  countdownStart: { key: 'countdownStart', label: 'Start Countdown', type: 'number' as const, default: 10, min: 1, max: 3600, step: 1, group: 'Konten' },
  yearFrom: { key: 'yearFrom', label: 'Tahun Awal', type: 'number' as const, default: 2024, min: 2000, max: 2100, step: 1, group: 'Konten' },
  yearTo: { key: 'yearTo', label: 'Tahun Akhir', type: 'number' as const, default: 2025, min: 2000, max: 2100, step: 1, group: 'Konten' },
  credits: { key: 'credits', label: 'Kredit', type: 'array' as const, default: [
    { role: 'Director', name: 'John Doe' },
    { role: 'Producer', name: 'Jane Smith' },
    { role: 'Writer', name: 'Bob Wilson' },
  ], group: 'Konten' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 60, min: 20, max: 200, step: 10, group: 'Layout' },
}

const defaults = {
  type: 'kinetic',
  text: 'Hello World',
  lines: ['Line 1', 'Line 2', 'Line 3'],
  backgroundColor: { r: 0, g: 0, b: 0, a: 0 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  accentColor: { r: 255, g: 59, b: 48, a: 1 },
  fontSize: 64,
  fontWeight: 700,
  lineHeight: 1.2,
  letterSpacing: -0.02,
  animationPreset: 'gentle',
  staggerDelay: 80,
  direction: 'up',
  countdownTarget: 0,
  countdownStart: 10,
  yearFrom: 2024,
  yearTo: 2025,
  credits: [
    { role: 'Director', name: 'John Doe' },
    { role: 'Producer', name: 'Jane Smith' },
    { role: 'Writer', name: 'Bob Wilson' },
  ],
  padding: 60,
}

function getDuration(params: TemplateParams): number {
  const p = params as TitleParams
  if (p.type === 'kinetic') return 0.5 + p.lines.length * p.staggerDelay / 1000 + 1
  if (p.type === 'quote') return 3
  if (p.type === 'countdown') return p.countdownStart + 1
  if (p.type === 'year-change') return 4
  if (p.type === 'end-credits') return 10
  return 5
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.25 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
  typewriter: { type: 'spring' as const, duration: 0.5, bounce: 0.1 },
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderKinetic(renderCtx: RenderContext, params: TitleParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { lines, textColor, accentColor, fontSize, fontWeight, lineHeight, letterSpacing, staggerDelay, direction, padding } = params
  
  drawBackground(ctx, { type: 'color', color: params.backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const totalDuration = getDuration(params)
  const lineDuration = staggerDelay / 1000
  
  const totalHeight = lines.length * fontSize * lineHeight
  const startY = (height - totalHeight) / 2
  
  lines.forEach((line, index) => {
    const lineStartTime = index * lineDuration
    const lineProgress = Math.max(0, Math.min(1, (progress * totalDuration - lineStartTime) / lineDuration))
    const easedProgress = evaluateAnimation(lineProgress, getAnimationConfig(params.animationPreset))
    
    let translateX = 0
    let translateY = 0
    let scale = 1
    let opacity = easedProgress
    let blur = 0
    
    if (direction === 'up') {
      translateY = (1 - easedProgress) * 50
    } else if (direction === 'down') {
      translateY = (1 - easedProgress) * -50
    } else if (direction === 'left') {
      translateX = (1 - easedProgress) * 50
    } else if (direction === 'right') {
      translateX = (1 - easedProgress) * -50
    } else if (direction === 'scale') {
      scale = 0.5 + 0.5 * easedProgress
    } else if (direction === 'blur') {
      blur = (1 - easedProgress) * 8
    }
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(width / 2 + translateX, startY + index * fontSize * lineHeight + translateY)
    ctx.scale(scale, scale)
    ctx.filter = `blur(${blur}px)`
    
    const fontStyle = {
      family: 'Inter',
      size: fontSize,
      weight: fontWeight,
      lineHeight,
      letterSpacing,
      color: textColor,
      align: 'center' as const,
      baseline: 'middle' as const,
    }
    
    drawText(ctx, line, 0, 0, fontStyle)
    
    ctx.restore()
  })
}

function renderQuote(renderCtx: RenderContext, params: TitleParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { text, textColor, accentColor, fontSize, fontWeight, lineHeight, letterSpacing, padding } = params
  
  drawBackground(ctx, { type: 'color', color: params.backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const centerX = width / 2
  const centerY = height / 2
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-centerX, -centerY)
  
  const quoteLines = params.text.split('\n')
  const fontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: fontWeight,
    lineHeight,
    letterSpacing,
    color: textColor,
    align: 'center' as const,
    baseline: 'middle' as const,
  }
  
  quoteLines.forEach((line, index) => {
    const y = index * fontSize * params.lineHeight
    drawText(ctx, line, 0, y, fontStyle)
  })
  
  const authorY = quoteLines.length * fontSize * params.lineHeight + 40
  const authorFontStyle = {
    family: 'Inter',
    size: fontSize * 0.5,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: 0.05,
    color: accentColor,
    align: 'center' as const,
    baseline: 'middle' as const,
  }
  drawText(ctx, '— Anonymous', 0, authorY, authorFontStyle)
  
  ctx.restore()
}

function renderCountdown(renderCtx: RenderContext, params: TitleParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { textColor, accentColor, fontSize, fontWeight, padding } = params
  
  drawBackground(ctx, { type: 'color', color: params.backgroundColor }, width, height)
  
  const totalDuration = getDuration(params)
  const currentTime = Math.max(0, params.countdownStart - progress * totalDuration)
  const seconds = Math.ceil(currentTime)
  
  const centerX = width / 2
  const centerY = height / 2
  
  const fontStyle = {
    family: 'Inter',
    size: fontSize * 2,
    weight: 700,
    lineHeight: 1.1,
    letterSpacing: -0.03,
    color: textColor,
    align: 'center' as const,
    baseline: 'middle' as const,
  }
  
  drawText(ctx, seconds.toString(), centerX, centerY - fontSize, fontStyle)
  
  const labelFontStyle = {
    family: 'Inter',
    size: fontSize * 0.4,
    weight: 400,
    lineHeight: 1.3,
    letterSpacing: 0.1,
    color: { ...params.textColor, a: 0.7 },
    align: 'center' as const,
    baseline: 'middle' as const,
  }
  drawText(ctx, 'SECONDS', centerX, centerY + fontSize * 1.5, labelFontStyle)
  
  const progressY = centerY + fontSize * 3
  const progressWidth = width * 0.6
  const progressHeight = 4
  const progressX = (width - progressWidth) / 2
  const currentProgress = 1 - currentTime / params.countdownStart
  
  drawRoundedRect(ctx, progressX, progressY, progressWidth, progressHeight, progressHeight / 2)
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  ctx.fill()
  
  drawRoundedRect(ctx, progressX, progressY, progressWidth * currentProgress, progressHeight, progressHeight / 2)
  ctx.fillStyle = colorToString(params.accentColor)
  ctx.fill()
}

function renderYearChange(renderCtx: RenderContext, params: TitleParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { textColor, accentColor, fontSize, fontWeight, padding } = params
  
  drawBackground(ctx, { type: 'color', color: params.backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const centerX = width / 2
  const centerY = height / 2
  
  const fromYear = params.yearFrom.toString()
  const toYear = params.yearTo.toString()
  
  const fontStyle = {
    family: 'Inter',
    size: fontSize * 3,
    weight: 800,
    lineHeight: 1,
    letterSpacing: -0.03,
    color: textColor,
    align: 'center' as const,
    baseline: 'middle' as const,
  }
  
  if (easedProgress < 0.5) {
    const scale = 1 + (1 - easedProgress * 2) * 0.5
    const opacity = 1 - easedProgress * 2
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(centerX, centerY)
    ctx.scale(scale, scale)
    ctx.translate(-centerX, -centerY)
    
    drawText(ctx, fromYear, centerX, centerY, fontStyle)
    ctx.restore()
  } else {
    const scale = 0.5 + (easedProgress - 0.5) * 1
    const opacity = (easedProgress - 0.5) * 2
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(centerX, centerY)
    ctx.scale(scale, scale)
    ctx.translate(-centerX, -centerY)
    
    drawText(ctx, toYear, centerX, centerY, fontStyle)
    ctx.restore()
  }
  
  const accentStyle = {
    ...fontStyle,
    size: fontSize * 0.3,
    weight: 400,
    color: accentColor,
  }
  drawText(ctx, 'HAPPY NEW YEAR', centerX, centerY + fontSize * 2.5, accentStyle)
}

function renderEndCredits(renderCtx: RenderContext, params: TitleParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { credits, textColor, fontSize, fontWeight, lineHeight, letterSpacing, padding } = params
  
  drawBackground(ctx, { type: 'color', color: params.backgroundColor }, width, height)
  
  const totalDuration = getDuration(params)
  const scrollDistance = height + params.credits.length * fontSize * lineHeight * 1.5
  const scrollY = height - progress * scrollDistance
  
  const fontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: fontWeight,
    lineHeight,
    letterSpacing,
    color: textColor,
    align: 'center' as const,
    baseline: 'top' as const,
  }
  
  params.credits.forEach((credit, index) => {
    const y = scrollY + index * fontSize * lineHeight * 2
    
    const roleFontStyle = {
      ...fontStyle,
      size: fontSize * 0.6,
      weight: 400,
      color: { ...textColor, a: 0.7 },
    }
    drawText(ctx, credit.role, width / 2, y, roleFontStyle)
    
    const nameFontStyle = {
      ...fontStyle,
      size: fontSize * 1.2,
      weight: 600,
    }
    drawText(ctx, credit.name, width / 2, y + fontSize * 0.8, nameFontStyle)
  })
}

function renderTitle(
  renderCtx: RenderContext,
  params: TitleParams,
  progress: number
): void {
  switch (params.type) {
    case 'kinetic':
      renderKinetic(renderCtx, params, progress)
      break
    case 'quote':
      renderQuote(renderCtx, params, progress)
      break
    case 'countdown':
      renderCountdown(renderCtx, params, progress)
      break
    case 'year-change':
      renderYearChange(renderCtx, params, progress)
      break
    case 'end-credits':
      renderEndCredits(renderCtx, params, progress)
      break
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderTitle(renderCtx, params as TitleParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderTitle(renderCtx, params as TitleParams, renderCtx.progress)
}

const titleTemplate: Template = {
  id: 'title',
  name: 'Judul',
  category: 'Tambahan',
  description: 'Judul: kinetic typography, quote card, countdown, year change, end credits dengan berbagai animasi',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'kinetic', name: 'Kinetic', params: { type: 'kinetic', lines: ['Hello', 'World', 'Welcome'] } },
    { id: 'quote', name: 'Quote', params: { type: 'quote', text: 'Design is not just\nwhat it looks like\nand feels like.\nDesign is how it works.' } },
    { id: 'countdown', name: 'Countdown', params: { type: 'countdown', countdownStart: 10 } },
    { id: 'year', name: 'Year Change', params: { type: 'year-change', yearFrom: 2024, yearTo: 2025 } },
    { id: 'credits', name: 'End Credits', params: { type: 'end-credits', credits: [{ role: 'Director', name: 'John' }, { role: 'Producer', name: 'Jane' }] } },
  ],
}

export default titleTemplate