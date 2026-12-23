import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawRoundedRect, colorToString } from '@/engine/canvas'

interface BentoParams extends TemplateParams {
  images: string[]
  backgroundColor: Color
  gap: number
  borderRadius: number
  padding: number
  layout: 'bento-1' | 'bento-2' | 'bento-3' | 'bento-4' | 'bento-5' | 'bento-6'
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  staggerDelay: number
  maxImages: number
  kenBurns: boolean
  kenBurnsSpeed: number
}

const BENTO_LAYOUTS: Record<string, Rect[]> = {
  'bento-1': [{ x: 0, y: 0, width: 1, height: 1 }],
  'bento-2': [
    { x: 0, y: 0, width: 0.5, height: 1 },
    { x: 0.5, y: 0, width: 0.5, height: 1 }
  ],
  'bento-3': [
    { x: 0, y: 0, width: 0.6, height: 1 },
    { x: 0.6, y: 0, width: 0.4, height: 0.5 },
    { x: 0.6, y: 0.5, width: 0.4, height: 0.5 }
  ],
  'bento-4': [
    { x: 0, y: 0, width: 0.5, height: 0.5 },
    { x: 0.5, y: 0, width: 0.5, height: 0.5 },
    { x: 0, y: 0.5, width: 0.5, height: 0.5 },
    { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }
  ],
  'bento-5': [
    { x: 0, y: 0, width: 0.5, height: 1 },
    { x: 0.5, y: 0, width: 0.5, height: 0.33 },
    { x: 0.5, y: 0.33, width: 0.5, height: 0.33 },
    { x: 0.5, y: 0.66, width: 0.5, height: 0.34 }
  ],
  'bento-6': [
    { x: 0, y: 0, width: 0.6, height: 0.6 },
    { x: 0.6, y: 0, width: 0.4, height: 0.6 },
    { x: 0, y: 0.6, width: 0.3, height: 0.4 },
    { x: 0.3, y: 0.6, width: 0.3, height: 0.4 },
    { x: 0.6, y: 0.6, width: 0.4, height: 0.4 }
  ]
}

const schema = {
  images: { key: 'images', label: 'Gambar', type: 'array' as const, default: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap', type: 'number' as const, default: 8, min: 0, max: 32, step: 1, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 16, min: 0, max: 40, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 24, min: 0, max: 64, step: 4, group: 'Layout' },
  layout: { key: 'layout', label: 'Layout Bento', type: 'select' as const, default: 'bento-4', options: [
    { value: 'bento-1', label: '1 Item' },
    { value: 'bento-2', label: '2 Item (Split)' },
    { value: 'bento-3', label: '3 Item (Main + 2 Small)' },
    { value: 'bento-4', label: '4 Item (Grid)' },
    { value: 'bento-5', label: '5 Item (Main + 4 Small)' },
    { value: 'bento-6', label: '6 Item (Complex)' },
  ], group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  staggerDelay: { key: 'staggerDelay', label: 'Delay Stagger (ms)', type: 'number' as const, default: 60, min: 20, max: 150, step: 10, group: 'Animasi' },
  maxImages: { key: 'maxImages', label: 'Max Gambar', type: 'number' as const, default: 6, min: 1, max: 6, step: 1, group: 'Layout' },
  kenBurns: { key: 'kenBurns', label: 'Ken Burns Effect', type: 'boolean' as const, default: false, group: 'Animasi' },
  kenBurnsSpeed: { key: 'kenBurnsSpeed', label: 'Kecepatan Ken Burns', type: 'number' as const, default: 0.5, min: 0.1, max: 2, step: 0.1, group: 'Animasi' },
}

const defaults = {
  images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'],
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  gap: 8,
  borderRadius: 16,
  padding: 24,
  layout: 'bento-4',
  animationPreset: 'gentle',
  staggerDelay: 60,
  maxImages: 6,
  kenBurns: false,
  kenBurnsSpeed: 0.5,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as BentoParams
  const count = Math.min(p.images.length, p.maxImages)
  return 0.5 + count * p.staggerDelay / 1000 + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderBentoImage(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  imageSrc: string,
  rect: Rect,
  radius: number,
  kenBurns: boolean,
  kenBurnsSpeed: number,
  time: number
): void {
  const { x, y, width, height } = rect
  
  ctx.save()
  drawRoundedRect(ctx, x, y, width, height, radius)
  ctx.clip()
  
  if (kenBurns) {
    const scale = 1.12 + Math.sin(time * kenBurnsSpeed) * 0.06
    const translateX = Math.sin(time * kenBurnsSpeed * 0.7) * width * 0.06
    const translateY = Math.cos(time * kenBurnsSpeed * 0.7) * height * 0.06
    
    ctx.translate(x + width / 2 + translateX, y + height / 2 + translateY)
    ctx.scale(scale, scale)
    ctx.translate(-(x + width / 2), -(y + height / 2))
  }
  
  if (imageSrc.startsWith('🖼️') || imageSrc.length === 1) {
    ctx.fillStyle = '#e0e0e0'
    ctx.fillRect(x, y, width, height)
    ctx.font = `${Math.min(width, height) * 0.35}px "Noto Color Emoji"`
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

function renderBento(
  renderCtx: RenderContext,
  params: BentoParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { images, backgroundColor, gap, borderRadius, padding, layout, kenBurns, kenBurnsSpeed } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const count = Math.min(params.images.length, params.maxImages)
  const layoutRects = BENTO_LAYOUTS[params.layout] || BENTO_LAYOUTS['bento-4']
  const visibleRects = layoutRects.slice(0, count)
  
  visibleRects.forEach((rect, index) => {
    const x = padding + rect.x * (width - padding * 2 - gap * (count > 1 ? 1 : 0))
    const y = padding + rect.y * (height - padding * 2 - gap * (count > 1 ? 1 : 0))
    const w = rect.width * (width - padding * 2) - (index > 0 ? gap : 0)
    const h = rect.height * (height - padding * 2) - (index > 0 ? gap : 0)
    
    const itemProgress = Math.max(0, Math.min(1, progress * getDuration(params) / 0.8 - index * params.staggerDelay / 1000))
    const easedProgress = evaluateAnimation(itemProgress, getAnimationConfig(params.animationPreset))
    
    const scale = 0.85 + 0.15 * easedProgress
    const opacity = easedProgress
    const translateY = (1 - easedProgress) * 40
    const rotate = (1 - easedProgress) * 0.05 * (index % 2 === 0 ? 1 : -1)
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(x + w / 2, y + h / 2)
    ctx.scale(scale, scale)
    ctx.rotate(rotate)
    ctx.translate(-(x + w / 2), -(y + h / 2))
    ctx.translate(0, translateY)
    
    renderBentoImage(ctx, params.images[index] || '🖼️', { x, y, width: w, height: h }, borderRadius, kenBurns, kenBurnsSpeed, renderCtx.time)
    
    ctx.restore()
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderBento(renderCtx, params as BentoParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderBento(renderCtx, params as BentoParams, renderCtx.progress)
}

const bentoTemplate: Template = {
  id: 'bento-collage',
  name: 'Bento Collage',
  category: 'Foto: Kolase',
  description: 'Bento grid layout 2-6 item, layout preset (split, main+small, grid, complex), Ken Burns, stagger',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'split', name: 'Split', params: { layout: 'bento-2', images: ['🖼️', '🖼️'], maxImages: 2 } },
    { id: 'main-two', name: 'Main + 2 Small', params: { layout: 'bento-3', images: ['🖼️', '🖼️', '🖼️'], maxImages: 3 } },
    { id: 'grid', name: 'Grid 2x2', params: { layout: 'bento-4', images: ['🖼️', '🖼️', '🖼️', '🖼️'], maxImages: 4 } },
    { id: 'main-four', name: 'Main + 4 Small', params: { layout: 'bento-5', images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], maxImages: 5 } },
    { id: 'complex', name: 'Complex 6', params: { layout: 'bento-6', images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], maxImages: 6 } },
  ],
}

export default bentoTemplate