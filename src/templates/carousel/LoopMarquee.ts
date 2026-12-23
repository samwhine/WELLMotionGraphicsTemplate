import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface LoopMarqueeParams extends TemplateParams {
  items: Array<{ image: string; label: string }>
  rows: number
  backgroundColor: Color
  itemColor: Color
  textColor: Color
  gap: number
  padding: number
  borderRadius: number
  itemWidth: number
  itemHeight: number
  speed: number
  direction: 'left' | 'right'
  gapBetweenRows: number
  animationPreset: 'linear'
  loop: boolean
  maxItems: number
  showLabels: boolean
}

const schema = {
  items: { key: 'items', label: 'Item', type: 'array' as const, default: [
    { image: '🖼️', label: 'Item 1' },
    { image: '🖼️', label: 'Item 2' },
    { image: '🖼️', label: 'Item 3' },
    { image: '🖼️', label: 'Item 4' },
    { image: '🖼️', label: 'Item 5' },
  ], group: 'Konten' },
  rows: { key: 'rows', label: 'Jumlah Baris', type: 'number' as const, default: 1, min: 1, max: 3, step: 1, group: 'Layout' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 18, g: 18, b: 18, a: 1 }, group: 'Gaya' },
  itemColor: { key: 'itemColor', label: 'Warna Item', type: 'color' as const, default: { r: 30, g: 30, b: 30, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap Item', type: 'number' as const, default: 16, min: 0, max: 64, step: 2, group: 'Layout' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 24, min: 12, max: 64, step: 4, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 16, min: 0, max: 32, step: 1, group: 'Gaya' },
  itemWidth: { key: 'itemWidth', label: 'Lebar Item', type: 'number' as const, default: 200, min: 100, max: 400, step: 10, group: 'Layout' },
  itemHeight: { key: 'itemHeight', label: 'Tinggi Item', type: 'number' as const, default: 200, min: 100, max: 400, step: 10, group: 'Layout' },
  speed: { key: 'speed', label: 'Kecepatan (px/detik)', type: 'number' as const, default: 80, min: 20, max: 400, step: 10, group: 'Animasi' },
  direction: { key: 'direction', label: 'Arah', type: 'select' as const, default: 'left', options: [
    { value: 'left', label: 'Kiri' },
    { value: 'right', label: 'Kanan' },
  ], group: 'Animasi' },
  gapBetweenRows: { key: 'gapBetweenRows', label: 'Gap Antar Baris', type: 'number' as const, default: 24, min: 8, max: 64, step: 4, group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'linear', options: [
    { value: 'linear', label: 'Linear (Smooth)' },
  ], group: 'Animasi' },
  loop: { key: 'loop', label: 'Loop', type: 'boolean' as const, default: true, group: 'Animasi' },
  maxItems: { key: 'maxItems', label: 'Max Item', type: 'number' as const, default: 20, min: 5, max: 50, step: 1, group: 'Layout' },
  showLabels: { key: 'showLabels', label: 'Tampilkan Label', type: 'boolean' as const, default: true, group: 'Tampilan' },
}

const defaults = {
  items: [
    { image: '🖼️', label: 'Item 1' },
    { image: '🖼️', label: 'Item 2' },
    { image: '🖼️', label: 'Item 3' },
    { image: '🖼️', label: 'Item 4' },
    { image: '🖼️', label: 'Item 5' },
  ],
  rows: 1,
  backgroundColor: { r: 18, g: 18, b: 18, a: 1 },
  itemColor: { r: 30, g: 30, b: 30, a: 1 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  gap: 16,
  padding: 24,
  borderRadius: 16,
  itemWidth: 200,
  itemHeight: 200,
  speed: 80,
  direction: 'left',
  gapBetweenRows: 24,
  animationPreset: 'linear',
  loop: true,
  maxItems: 20,
  showLabels: true,
}

const animationPresets = {
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  const p = params as LoopMarqueeParams
  const count = Math.min(p.items.length, p.maxItems)
  const totalWidth = count * (p.itemWidth + p.gap)
  return totalWidth / p.speed
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.linear
}

function renderMarqueeItem(
  renderCtx: RenderContext,
  item: { image: string; label: string },
  x: number,
  y: number,
  params: LoopMarqueeParams
): void {
  const { ctx } = renderCtx
  const { itemColor, textColor, borderRadius, itemWidth, itemHeight, showLabels } = params
  
  drawRoundedRect(ctx, x, y, itemWidth, itemHeight, borderRadius)
  ctx.fillStyle = colorToString(itemColor)
  ctx.fill()
  
  const padding = 12
  const imageX = x + padding
  const imageY = y + padding
  const imageWidth = itemWidth - padding * 2
  const imageHeight = itemHeight - padding * 2 - (showLabels ? 28 : 0)
  
  ctx.save()
  drawRoundedRect(ctx, imageX, imageY, imageWidth, imageHeight, borderRadius - 4)
  ctx.clip()
  
  if (item.image.startsWith('🖼️') || item.image.length === 1) {
    ctx.fillStyle = '#444'
    ctx.fillRect(imageX, imageY, imageWidth, imageHeight)
    ctx.font = `${Math.min(imageWidth, imageHeight) * 0.3}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(item.image, imageX + imageWidth / 2, imageY + imageHeight / 2)
  } else {
    const img = new Image()
    img.src = item.image
    if (img.complete) {
      const scale = Math.max(imageWidth / img.width, imageHeight / img.height)
      const drawWidth = img.width * scale
      const drawHeight = img.height * scale
      const drawX = imageX + (imageWidth - drawWidth) / 2
      const drawY = imageY + (imageHeight - drawHeight) / 2
      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
    }
  }
  
  ctx.restore()
  
  if (showLabels) {
    const labelY = imageY + imageHeight + 8
    const labelFontStyle = {
      family: 'Inter',
      size: 12,
      weight: 500,
      lineHeight: 1.3,
      letterSpacing: 0.01,
      color: textColor,
      align: 'center' as const,
      baseline: 'top' as const,
    }
    drawText(ctx, item.label, x + itemWidth / 2, labelY, labelFontStyle)
  }
}

function renderLoopMarquee(
  renderCtx: RenderContext,
  params: LoopMarqueeParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { items, backgroundColor, gap, padding, itemWidth, itemHeight, speed, direction, gapBetweenRows, rows, loop, maxItems, showLabels } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const count = Math.min(params.items.length, maxItems)
  const itemTotalWidth = itemWidth + gap
  const totalRowWidth = count * itemTotalWidth
  
  let scrollOffset = 0
  if (params.animationPreset === 'linear') {
    scrollOffset = (renderCtx.time * speed) % totalRowWidth
  }
  
  for (let row = 0; row < rows; row++) {
    const rowY = padding + row * (itemHeight + gapBetweenRows)
    const rowDirection = row % 2 === 0 ? direction : (direction === 'left' ? 'right' : 'left')
    const rowOffset = rowDirection === 'left' ? scrollOffset : -scrollOffset
    
    for (let i = 0; i < count; i++) {
      let itemX = padding + i * itemTotalWidth
      
      if (rowDirection === 'left') {
        itemX -= rowOffset
      } else {
        itemX += rowOffset
      }
      
      if (loop) {
        while (itemX + itemWidth < -gap) itemX += totalRowWidth
        while (itemX > width + gap) itemX -= totalRowWidth
      }
      
      if (itemX + itemWidth > -gap && itemX < width + gap) {
        renderMarqueeItem(renderCtx, params.items[i], itemX, rowY, params)
      }
    }
    
    if (loop) {
      for (let i = 0; i < count; i++) {
        let itemX = padding + i * itemTotalWidth
        
        if (rowDirection === 'left') {
          itemX -= rowOffset + totalRowWidth
        } else {
          itemX += rowOffset + totalRowWidth
        }
        
        if (itemX + itemWidth > -gap && itemX < width + gap) {
          renderMarqueeItem(renderCtx, params.items[i], itemX, rowY, params)
        }
      }
    }
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderLoopMarquee(renderCtx, params as LoopMarqueeParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderLoopMarquee(renderCtx, params as LoopMarqueeParams, renderCtx.progress)
}

const loopMarqueeTemplate: Template = {
  id: 'loop-marquee',
  name: 'Loop Marquee',
  category: 'Foto: Carousel',
  description: 'Loop marquee 1-3 baris berjalan, loop mulus, arah kanan/kiri, kecepatan adjustable, max 20 item',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'single', name: 'Single Row', params: { rows: 1, items: [{ image: '🖼️', label: '1' }, { image: '🖼️', label: '2' }, { image: '🖼️', label: '3' }, { image: '🖼️', label: '4' }, { image: '🖼️', label: '5' }], maxItems: 10 } },
    { id: 'double', name: 'Double Row', params: { rows: 2, items: [{ image: '🖼️', label: '1' }, { image: '🖼️', label: '2' }, { image: '🖼️', label: '3' }, { image: '🖼️', label: '4' }, { image: '🖼️', label: '5' }, { image: '🖼️', label: '6' }, { image: '🖼️', label: '7' }, { image: '🖼️', label: '8' }], maxItems: 16 } },
    { id: 'triple', name: 'Triple Row', params: { rows: 3, items: [{ image: '🖼️', label: '1' }, { image: '🖼️', label: '2' }, { image: '🖼️', label: '3' }, { image: '🖼️', label: '4' }, { image: '🖼️', label: '5' }, { image: '🖼️', label: '6' }, { image: '🖼️', label: '7' }, { image: '🖼️', label: '8' }, { image: '🖼️', label: '9' }, { image: '🖼️', label: '10' }, { image: '🖼️', label: '11' }, { image: '🖼️', label: '12' }], maxItems: 20 } },
  ],
}

export default loopMarqueeTemplate