import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Point, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, colorToString, colorToHex } from '@/engine/canvas'

interface GridParams extends TemplateParams {
  images: string[]
  backgroundColor: Color
  gap: number
  borderRadius: number
  padding: number
  backgroundType: 'color' | 'gradient' | 'transparent'
  gradientColors: Color[]
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  staggerDelay: number
  maxImages: number
  aspectRatio: 'square' | 'portrait' | 'landscape' | 'auto'
  kenBurns: boolean
  kenBurnsSpeed: number
}

const schema = {
  images: { key: 'images', label: 'Gambar (URL atau emoji)', type: 'array' as const, default: ['🖼️', '🖼️', '🖼️', '🖼️'], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap', type: 'number' as const, default: 8, min: 0, max: 32, step: 1, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 12, min: 0, max: 32, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 24, min: 0, max: 64, step: 4, group: 'Layout' },
  backgroundType: { key: 'backgroundType', label: 'Tipe Background', type: 'select' as const, default: 'color', options: [
    { value: 'color', label: 'Warna Solid' },
    { value: 'gradient', label: 'Gradient' },
    { value: 'transparent', label: 'Transparan' },
  ], group: 'Gaya' },
  gradientColors: { key: 'gradientColors', label: 'Warna Gradient', type: 'array' as const, default: [{ r: 0, g: 122, b: 255, a: 1 }, { r: 88, g: 86, b: 214, a: 1 }], group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  staggerDelay: { key: 'staggerDelay', label: 'Delay Stagger (ms)', type: 'number' as const, default: 60, min: 20, max: 150, step: 10, group: 'Animasi' },
  maxImages: { key: 'maxImages', label: 'Max Gambar', type: 'number' as const, default: 9, min: 1, max: 9, step: 1, group: 'Layout' },
  aspectRatio: { key: 'aspectRatio', label: 'Rasio Gambar', type: 'select' as const, default: 'square', options: [
    { value: 'square', label: 'Square (1:1)' },
    { value: 'portrait', label: 'Portrait (4:5)' },
    { value: 'landscape', label: 'Landscape (16:9)' },
    { value: 'auto', label: 'Auto' },
  ], group: 'Layout' },
  kenBurns: { key: 'kenBurns', label: 'Ken Burns Effect', type: 'boolean' as const, default: false, group: 'Animasi' },
  kenBurnsSpeed: { key: 'kenBurnsSpeed', label: 'Kecepatan Ken Burns', type: 'number' as const, default: 0.5, min: 0.1, max: 2, step: 0.1, group: 'Animasi' },
}

const defaults = {
  images: ['🖼️', '🖼️', '🖼️', '🖼️'],
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  gap: 8,
  borderRadius: 12,
  padding: 24,
  backgroundType: 'color',
  gradientColors: [{ r: 0, g: 122, b: 255, a: 1 }, { r: 88, g: 86, b: 214, a: 1 }],
  animationPreset: 'gentle',
  staggerDelay: 60,
  maxImages: 9,
  aspectRatio: 'square',
  kenBurns: false,
  kenBurnsSpeed: 0.5,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as GridParams
  const count = Math.min(p.images.length, p.maxImages)
  return 0.5 + count * p.staggerDelay / 1000 + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function calculateGridLayout(count: number, cols: number): { rows: number; cols: number } {
  const rows = Math.ceil(count / cols)
  return { rows, cols }
}

function getGridDimensions(count: number, maxCols: number): { cols: number; rows: number } {
  if (count <= 2) return { cols: count, rows: 1 }
  if (count === 3) return { cols: 3, rows: 1 }
  if (count === 4) return { cols: 2, rows: 2 }
  if (count <= 6) return { cols: 3, rows: 2 }
  if (count <= 9) return { cols: 3, rows: 3 }
  return { cols: maxCols, rows: Math.ceil(count / maxCols) }
}

function renderGridImage(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  imageSrc: string,
  rect: Rect,
  radius: number,
  progress: number,
  kenBurns: boolean,
  kenBurnsSpeed: number,
  time: number
): void {
  const { x, y, width, height } = rect
  
  ctx.save()
  drawRoundedRect(ctx, x, y, width, height, radius)
  ctx.clip()
  
  if (kenBurns) {
    const scale = 1.1 + Math.sin(time * kenBurnsSpeed) * 0.05
    const translateX = Math.sin(time * kenBurnsSpeed * 0.7) * width * 0.05
    const translateY = Math.cos(time * kenBurnsSpeed * 0.7) * height * 0.05
    
    ctx.translate(x + width / 2 + translateX, y + height / 2 + translateY)
    ctx.scale(scale, scale)
    ctx.translate(-(x + width / 2), -(y + height / 2))
  }
  
  if (imageSrc.startsWith('🖼️') || imageSrc.length === 1) {
    ctx.fillStyle = '#e0e0e0'
    ctx.fillRect(x, y, width, height)
    ctx.font = `${Math.min(width, height) * 0.4}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(imageSrc, x + width / 2, y + height / 2)
  } else {
    const img = new Image()
    img.src = imageSrc
    if (img.complete) {
      const scale = Math.max(width / img.width, height / img.height)
      const drawWidth = img.width * scale
      const drawHeight = img.height * scale
      const drawX = x + (width - drawWidth) / 2
      const drawY = y + (height - drawHeight) / 2
      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
    }
  }
  
  ctx.restore()
}

function renderGrid(
  renderCtx: RenderContext,
  params: GridParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { images, backgroundColor, gap, borderRadius, padding, backgroundType, gradientColors, kenBurns, kenBurnsSpeed } = params
  
  drawBackground(ctx, { 
    type: backgroundType, 
    color: backgroundColor, 
    gradient: backgroundType === 'gradient' ? {
      type: 'linear',
      stops: gradientColors.map((c, i) => ({ color: c, position: i / (gradientColors.length - 1) })),
      angle: 45
    } : undefined
  }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const count = Math.min(params.images.length, params.maxImages)
  const { cols, rows } = getGridDimensions(count, 3)
  
  const availableWidth = width - padding * 2 - gap * (cols - 1)
  const availableHeight = height - padding * 2 - gap * (rows - 1)
  const cellWidth = availableWidth / cols
  const cellHeight = availableHeight / rows
  
  params.images.slice(0, count).forEach((imageSrc, index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    
    const x = padding + col * (cellWidth + gap)
    const y = padding + row * (cellHeight + gap)
    
    const itemProgress = Math.max(0, Math.min(1, progress * getDuration(params) / 0.8 - index * params.staggerDelay / 1000))
    const easedProgress = evaluateAnimation(itemProgress, getAnimationConfig(params.animationPreset))
    
    const scale = 0.8 + 0.2 * easedProgress
    const opacity = easedProgress
    const translateY = (1 - easedProgress) * 30
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(x + cellWidth / 2, y + cellHeight / 2)
    ctx.scale(scale, scale)
    ctx.translate(-(x + cellWidth / 2), -(y + cellHeight / 2))
    ctx.translate(0, translateY)
    
    renderGridImage(ctx, imageSrc, { x, y, width: cellWidth, height: cellHeight }, borderRadius, easedProgress, kenBurns, kenBurnsSpeed, renderCtx.time)
    
    ctx.restore()
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderGrid(renderCtx, params as GridParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderGrid(renderCtx, params as GridParams, renderCtx.progress)
}

const gridTemplate: Template = {
  id: 'grid-collage',
  name: 'Grid Rapi',
  category: 'Foto: Kolase',
  description: 'Grid kolase rapi 1-9 foto, gap/radius/background customizable, Ken Burns opsional, stagger 40-80ms',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: '2x2', name: '2x2', params: { images: ['🖼️', '🖼️', '🖼️', '🖼️'], maxImages: 4 } },
    { id: '3x3', name: '3x3', params: { images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], maxImages: 9 } },
    { id: 'ken-burns', name: 'Ken Burns', params: { kenBurns: true, kenBurnsSpeed: 0.3, staggerDelay: 80 } },
  ],
}

export default gridTemplate