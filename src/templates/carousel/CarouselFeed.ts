import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface CarouselFeedParams extends TemplateParams {
  slides: Array<{ images: string[]; layout: 'single' | 'double' | 'triple' | 'grid' }>
  backgroundColor: Color
  gap: number
  padding: number
  borderRadius: number
  slideWidth: number
  slideHeight: number
  showDots: boolean
  dotColor: Color
  activeDotColor: Color
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear'
  autoAdvance: boolean
  autoAdvanceDelay: number
  maxSlides: number
  exportFormat: 'png' | 'jpg' | 'png-sequence'
  aspectRatio: '4:5' | '1:1'
}

const schema = {
  slides: { key: 'slides', label: 'Slide', type: 'array' as const, default: [
    { images: ['🖼️'], layout: 'single' },
    { images: ['🖼️', '🖼️'], layout: 'double' },
    { images: ['🖼️', '🖼️', '🖼️'], layout: 'triple' },
  ], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap', type: 'number' as const, default: 8, min: 0, max: 32, step: 1, group: 'Layout' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 24, min: 12, max: 64, step: 4, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 12, min: 0, max: 32, step: 1, group: 'Gaya' },
  slideWidth: { key: 'slideWidth', label: 'Lebar Slide', type: 'number' as const, default: 1080, min: 500, max: 2000, step: 50, group: 'Layout' },
  slideHeight: { key: 'slideHeight', label: 'Tinggi Slide', type: 'number' as const, default: 1350, min: 500, max: 2000, step: 50, group: 'Layout' },
  showDots: { key: 'showDots', label: 'Tampilkan Dots', type: 'boolean' as const, default: true, group: 'Tampilan' },
  dotColor: { key: 'dotColor', label: 'Warna Dot', type: 'color' as const, default: { r: 200, g: 200, b: 200, a: 1 }, group: 'Gaya' },
  activeDotColor: { key: 'activeDotColor', label: 'Warna Dot Aktif', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'linear', label: 'Linear' },
  ], group: 'Animasi' },
  autoAdvance: { key: 'autoAdvance', label: 'Auto Advance', type: 'boolean' as const, default: false, group: 'Animasi' },
  autoAdvanceDelay: { key: 'autoAdvanceDelay', label: 'Delay Auto Advance (detik)', type: 'number' as const, default: 5, min: 1, max: 15, step: 0.5, group: 'Animasi' },
  maxSlides: { key: 'maxSlides', label: 'Max Slide', type: 'number' as const, default: 10, min: 1, max: 20, step: 1, group: 'Layout' },
  exportFormat: { key: 'exportFormat', label: 'Format Export', type: 'select' as const, default: 'png-sequence', options: [
    { value: 'png', label: 'PNG (Single)' },
    { value: 'jpg', label: 'JPG (Single)' },
    { value: 'png-sequence', label: 'PNG Sequence (ZIP)' },
  ], group: 'Export' },
  aspectRatio: { key: 'aspectRatio', label: 'Rasio', type: 'select' as const, default: '4:5', options: [
    { value: '4:5', label: '4:5 (Portrait)' },
    { value: '1:1', label: '1:1 (Square)' },
  ], group: 'Layout' },
}

const defaults = {
  slides: [
    { images: ['🖼️'], layout: 'single' },
    { images: ['🖼️', '🖼️'], layout: 'double' },
    { images: ['🖼️', '🖼️', '🖼️'], layout: 'triple' },
  ],
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  gap: 8,
  padding: 24,
  borderRadius: 12,
  slideWidth: 1080,
  slideHeight: 1350,
  showDots: true,
  dotColor: { r: 200, g: 200, b: 200, a: 1 },
  activeDotColor: { r: 0, g: 122, b: 255, a: 1 },
  animationPreset: 'gentle',
  autoAdvance: false,
  autoAdvanceDelay: 5,
  maxSlides: 10,
  exportFormat: 'png-sequence',
  aspectRatio: '4:5',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  const p = params as CarouselFeedParams
  const count = Math.min(p.slides.length, p.maxSlides)
  return p.autoAdvance ? count * p.autoAdvanceDelay : 10
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderSlideLayout(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  images: string[],
  layout: 'single' | 'double' | 'triple' | 'grid',
  x: number,
  y: number,
  width: number,
  height: number,
  gap: number,
  borderRadius: number
): void {
  const padding = 16
  const innerWidth = width - padding * 2
  const innerHeight = height - padding * 2
  
  ctx.save()
  ctx.translate(x + padding, y + padding)
  
  if (layout === 'single') {
    drawRoundedRect(ctx, 0, 0, innerWidth, innerHeight, borderRadius)
    ctx.clip()
    if (images[0].startsWith('🖼️') || images[0].length === 1) {
      ctx.fillStyle = '#f0f0f0'
      ctx.fillRect(0, 0, innerWidth, innerHeight)
      ctx.font = `${Math.min(innerWidth, innerHeight) * 0.3}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(images[0], innerWidth / 2, innerHeight / 2)
    }
  } else if (layout === 'double') {
    const halfWidth = (innerWidth - gap) / 2
    images.slice(0, 2).forEach((img, i) => {
      const imgX = i * (halfWidth + gap)
      drawRoundedRect(ctx, imgX, 0, halfWidth, innerHeight, borderRadius)
      ctx.clip()
      if (img.startsWith('🖼️') || img.length === 1) {
        ctx.fillStyle = '#f0f0f0'
        ctx.fillRect(imgX, 0, halfWidth, innerHeight)
        ctx.font = `${Math.min(halfWidth, innerHeight) * 0.3}px "Noto Color Emoji"`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(img, imgX + halfWidth / 2, innerHeight / 2)
      }
    })
  } else if (layout === 'triple') {
    const thirdWidth = (innerWidth - gap * 2) / 3
    images.slice(0, 3).forEach((img, i) => {
      const imgX = i * (thirdWidth + gap)
      drawRoundedRect(ctx, imgX, 0, thirdWidth, innerHeight, borderRadius)
      ctx.clip()
      if (img.startsWith('🖼️') || img.length === 1) {
        ctx.fillStyle = '#f0f0f0'
        ctx.fillRect(imgX, 0, thirdWidth, innerHeight)
        ctx.font = `${Math.min(thirdWidth, innerHeight) * 0.3}px "Noto Color Emoji"`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(img, imgX + thirdWidth / 2, innerHeight / 2)
      }
    })
  } else if (layout === 'grid') {
    const halfWidth = (innerWidth - gap) / 2
    const halfHeight = (innerHeight - gap) / 2
    images.slice(0, 4).forEach((img, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const imgX = col * (halfWidth + gap)
      const imgY = row * (halfHeight + gap)
      drawRoundedRect(ctx, imgX, imgY, halfWidth, halfHeight, borderRadius)
      ctx.clip()
      if (img.startsWith('🖼️') || img.length === 1) {
        ctx.fillStyle = '#f0f0f0'
        ctx.fillRect(imgX, imgY, halfWidth, halfHeight)
        ctx.font = `${Math.min(halfWidth, halfHeight) * 0.3}px "Noto Color Emoji"`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(img, imgX + halfWidth / 2, imgY + halfHeight / 2)
      }
    })
  }
  
  ctx.restore()
}

function renderCarouselFeed(
  renderCtx: RenderContext,
  params: CarouselFeedParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { slides, backgroundColor, gap, padding, borderRadius, slideWidth, slideHeight, showDots, dotColor, activeDotColor, autoAdvance, autoAdvanceDelay, maxSlides } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const count = Math.min(params.slides.length, maxSlides)
  let currentIndex = 0
  
  if (autoAdvance) {
    currentIndex = Math.floor((renderCtx.time / autoAdvanceDelay) % count)
  }
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const transitionProgress = autoAdvance ? (renderCtx.time % autoAdvanceDelay) / autoAdvanceDelay : 0
  const easedProgress = evaluateAnimation(transitionProgress, animConfig)
  
  const nextIndex = (currentIndex + 1) % count
  
  const scale = 0.8
  const x = (width - slideWidth * scale) / 2
  const y = (height - slideHeight * scale) / 2
  
  const renderSlide = (slide: typeof slides[0], index: number, x: number, y: number, scale: number, opacity: number) => {
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(x + slideWidth * scale / 2, y + slideHeight * scale / 2)
    ctx.scale(scale, scale)
    ctx.translate(-(x + slideWidth * scale / 2), -(y + slideHeight * scale / 2))
    
    drawRoundedRect(ctx, x, y, slideWidth, slideHeight, borderRadius)
    ctx.fillStyle = colorToString(params.backgroundColor)
    ctx.fill()
    
    ctx.shadowColor = 'rgba(0, 0, 0, 0.08)'
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 4
    ctx.shadowBlur = 16
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.shadowColor = 'transparent'
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
    ctx.shadowBlur = 0
    
    renderSlideLayout(ctx, slide.images, slide.layout, x, y, slideWidth, slideHeight, gap, borderRadius)
    
    ctx.restore()
  }
  
  if (autoAdvance) {
    renderSlide(params.slides[currentIndex], currentIndex, x, y, 1 - easedProgress * 0.05, 1 - easedProgress * 0.3)
    renderSlide(params.slides[nextIndex], nextIndex, x, y, 0.95 + easedProgress * 0.05, easedProgress)
  } else {
    params.slides.slice(0, Math.min(count, 1)).forEach((slide, index) => {
      renderSlide(slide, index, x, y, 1, 1)
    })
  }
  
  if (showDots) {
    const dotY = y + slideHeight * scale + 32
    const dotSize = 10
    const dotGap = 16
    const totalDotsWidth = count * dotSize + (count - 1) * dotGap
    const startX = (width - totalDotsWidth) / 2
    
    for (let i = 0; i < count; i++) {
      const dotX = startX + i * (dotSize + dotGap)
      const isActive = autoAdvance ? (i === currentIndex || (easedProgress > 0.5 && i === nextIndex)) : i === 0
      
      ctx.beginPath()
      ctx.arc(dotX + dotSize / 2, dotY + dotSize / 2, dotSize / 2, 0, Math.PI * 2)
      ctx.fillStyle = colorToString(isActive ? activeDotColor : dotColor)
      ctx.fill()
    }
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderCarouselFeed(renderCtx, params as CarouselFeedParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderCarouselFeed(renderCtx, params as CarouselFeedParams, renderCtx.progress)
}

const carouselFeedTemplate: Template = {
  id: 'carousel-feed',
  name: 'Carousel Feed (Multi-slide)',
  category: 'Foto: Carousel',
  description: 'Multi-slide carousel tanpa animasi, foto bisa menyambung antar slide, export PNG/JPG/ZIP, rasio 4:5 atau 1:1',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'instagram', name: 'Instagram Feed', params: { aspectRatio: '4:5', slides: [{ images: ['🖼️'], layout: 'single' }, { images: ['🖼️', '🖼️'], layout: 'double' }, { images: ['🖼️', '🖼️', '🖼️', '🖼️'], layout: 'grid' }], maxSlides: 3 } },
    { id: 'square', name: 'Square Feed', params: { aspectRatio: '1:1', slides: [{ images: ['🖼️', '🖼️'], layout: 'double' }, { images: ['🖼️', '🖼️', '🖼️'], layout: 'triple' }], maxSlides: 2 } },
  ],
}

export default carouselFeedTemplate