import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface PolaroidItem {
  image: string
  caption: string
}

interface PolaroidParams extends TemplateParams {
  items: PolaroidItem[]
  backgroundColor: Color
  paperColor: Color
  textColor: Color
  gap: number
  padding: number
  borderRadius: number
  paperPadding: number
  captionPadding: number
  fontSize: number
  captionFontSize: number
  rotationRange: number
  shadowIntensity: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  staggerDelay: number
  maxItems: number
  stackOffset: number
}

const schema = {
  items: { key: 'items', label: 'Item (Gambar + Caption)', type: 'array' as const, default: [
    { image: '🖼️', caption: 'Memory 1' },
    { image: '🖼️', caption: 'Memory 2' },
    { image: '🖼️', caption: 'Memory 3' },
  ], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 245, g: 245, b: 240, a: 1 }, group: 'Gaya' },
  paperColor: { key: 'paperColor', label: 'Warna Kertas', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 60, g: 60, b: 60, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap Horizontal', type: 'number' as const, default: 24, min: 8, max: 64, step: 4, group: 'Layout' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 40, min: 16, max: 100, step: 8, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Foto', type: 'number' as const, default: 4, min: 0, max: 16, step: 1, group: 'Gaya' },
  paperPadding: { key: 'paperPadding', label: 'Padding Kertas', type: 'number' as const, default: 16, min: 8, max: 40, step: 2, group: 'Layout' },
  captionPadding: { key: 'captionPadding', label: 'Padding Caption', type: 'number' as const, default: 16, min: 8, max: 32, step: 2, group: 'Layout' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font Caption', type: 'number' as const, default: 14, min: 10, max: 22, step: 1, group: 'Gaya' },
  captionFontSize: { key: 'captionFontSize', label: 'Ukuran Font Caption', type: 'number' as const, default: 14, min: 10, max: 22, step: 1, group: 'Gaya' },
  rotationRange: { key: 'rotationRange', label: 'Range Rotasi (derajat)', type: 'number' as const, default: 8, min: 0, max: 20, step: 1, group: 'Animasi' },
  shadowIntensity: { key: 'shadowIntensity', label: 'Intensitas Bayangan', type: 'number' as const, default: 0.3, min: 0, max: 1, step: 0.1, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'bouncy', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  staggerDelay: { key: 'staggerDelay', label: 'Delay Stagger (ms)', type: 'number' as const, default: 80, min: 20, max: 200, step: 10, group: 'Animasi' },
  maxItems: { key: 'maxItems', label: 'Max Item', type: 'number' as const, default: 8, min: 1, max: 8, step: 1, group: 'Layout' },
  stackOffset: { key: 'stackOffset', label: 'Offset Stack', type: 'number' as const, default: 12, min: 0, max: 40, step: 2, group: 'Layout' },
}

const defaults = {
  items: [
    { image: '🖼️', caption: 'Memory 1' },
    { image: '🖼️', caption: 'Memory 2' },
    { image: '🖼️', caption: 'Memory 3' },
  ],
  backgroundColor: { r: 245, g: 245, b: 240, a: 1 },
  paperColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 60, g: 60, b: 60, a: 1 },
  gap: 24,
  padding: 40,
  borderRadius: 4,
  paperPadding: 16,
  captionPadding: 16,
  fontSize: 14,
  captionFontSize: 14,
  rotationRange: 8,
  shadowIntensity: 0.3,
  animationPreset: 'bouncy',
  staggerDelay: 80,
  maxItems: 8,
  stackOffset: 12,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as PolaroidParams
  const count = Math.min(p.items.length, p.maxItems)
  return 0.5 + count * p.staggerDelay / 1000 + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.bouncy
}

function renderPolaroidItem(
  renderCtx: RenderContext,
  item: PolaroidItem,
  index: number,
  x: number,
  y: number,
  params: PolaroidParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { paperColor, textColor, paperPadding, captionPadding, borderRadius, captionFontSize, rotationRange, shadowIntensity, stackOffset } = params
  
  const photoSize = 200
  const paperWidth = photoSize + paperPadding * 2
  const paperHeight = photoSize + paperPadding * 2 + captionPadding + captionFontSize * 1.5
  
  const itemProgress = Math.max(0, Math.min(1, progress * getDuration(params) / 0.8 - index * params.staggerDelay / 1000))
  const easedProgress = evaluateAnimation(itemProgress, getAnimationConfig(params.animationPreset))
  
  const baseRotation = (index % 2 === 0 ? -1 : 1) * rotationRange * (1 - easedProgress * 0.5)
  const stackY = index * stackOffset * (1 - easedProgress)
  const scale = 0.7 + 0.3 * easedProgress
  const opacity = easedProgress
  
  ctx.save()
  ctx.translate(x + paperWidth / 2, y + paperHeight / 2)
  ctx.translate(0, stackY)
  ctx.scale(scale, scale)
  ctx.rotate(baseRotation * Math.PI / 180)
  ctx.translate(-(x + paperWidth / 2), -(y + paperHeight / 2))
  
  ctx.shadowColor = `rgba(0, 0, 0, ${shadowIntensity * 0.4})`
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 8 * shadowIntensity
  ctx.shadowBlur = 20 * shadowIntensity
  
  drawRoundedRect(ctx, x, y, paperWidth, paperHeight, 2)
  ctx.fillStyle = colorToString(paperColor)
  ctx.fill()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const photoX = x + paperPadding
  const photoY = y + paperPadding
  
  drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, borderRadius)
  ctx.clip()
  
  if (item.image.startsWith('🖼️') || item.image.length === 1) {
    ctx.fillStyle = '#e0e0e0'
    ctx.fillRect(photoX, photoY, photoSize, photoSize)
    ctx.font = `${photoSize * 0.4}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(item.image, photoX + photoSize / 2, photoY + photoSize / 2)
  } else {
    const img = new Image()
    img.src = item.image
    if (img.complete) {
      const scale = Math.max(photoSize / img.width, photoSize / img.height)
      const drawWidth = img.width * scale
      const drawHeight = img.height * scale
      const drawX = photoX + (photoSize - drawWidth) / 2
      const drawY = photoY + (photoSize - drawHeight) / 2
      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
    }
  }
  
  ctx.restore()
  
  const captionY = photoY + photoSize + captionPadding
  const captionFontStyle = {
    family: 'Inter',
    size: captionFontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: 0.02,
    color: textColor,
    align: 'center' as const,
    baseline: 'top' as const,
  }
  
  drawText(ctx, item.caption, x + paperWidth / 2, captionY, captionFontStyle)
}

function renderPolaroid(
  renderCtx: RenderContext,
  params: PolaroidParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { items, backgroundColor, gap, padding } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const count = Math.min(params.items.length, params.maxItems)
  const totalWidth = count * 200 + (count - 1) * gap
  const startX = (width - totalWidth) / 2
  const y = (height - 200 - 16 - 14 * 1.5 - padding * 2) / 2
  
  params.items.slice(0, count).forEach((item, index) => {
    const x = startX + index * (200 + gap)
    renderPolaroidItem(renderCtx, item, index, x, y, params, progress)
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderPolaroid(renderCtx, params as PolaroidParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderPolaroid(renderCtx, params as PolaroidParams, renderCtx.progress)
}

const polaroidTemplate: Template = {
  id: 'polaroid-collage',
  name: 'Tumpukan Polaroid',
  category: 'Foto: Kolase',
  description: 'Polaroid stack 2-8 item dengan caption, rotasi acak, bayangan, paper texture, stagger 80ms',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: '3', name: '3 Item', params: { items: [{ image: '🖼️', caption: 'One' }, { image: '🖼️', caption: 'Two' }, { image: '🖼️', caption: 'Three' }], maxItems: 3 } },
    { id: '5', name: '5 Item', params: { items: [{ image: '🖼️', caption: 'One' }, { image: '🖼️', caption: 'Two' }, { image: '🖼️', caption: 'Three' }, { image: '🖼️', caption: 'Four' }, { image: '🖼️', caption: 'Five' }], maxItems: 5 } },
    { id: '8', name: '8 Item', params: { items: [{ image: '🖼️', caption: '1' }, { image: '🖼️', caption: '2' }, { image: '🖼️', caption: '3' }, { image: '🖼️', caption: '4' }, { image: '🖼️', caption: '5' }, { image: '🖼️', caption: '6' }, { image: '🖼️', caption: '7' }, { image: '🖼️', caption: '8' }], maxItems: 8 } },
  ],
}

export default polaroidTemplate