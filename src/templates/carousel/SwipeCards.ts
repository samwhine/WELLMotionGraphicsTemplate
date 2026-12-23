import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface SwipeCardParams extends TemplateParams {
  cards: Array<{ image: string; title: string; subtitle: string }>
  backgroundColor: Color
  cardColor: Color
  textColor: Color
  subtitleColor: Color
  dotColor: Color
  activeDotColor: Color
  gap: number
  padding: number
  borderRadius: number
  cardPadding: number
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear'
  autoAdvance: boolean
  autoAdvanceDelay: number
  showDots: boolean
  showArrows: boolean
  maxCards: number
}

const schema = {
  cards: { key: 'cards', label: 'Kartu', type: 'array' as const, default: [
    { image: '🖼️', title: 'Card 1', subtitle: 'Description one' },
    { image: '🖼️', title: 'Card 2', subtitle: 'Description two' },
    { image: '🖼️', title: 'Card 3', subtitle: 'Description three' },
  ], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 245, g: 245, b: 245, a: 1 }, group: 'Gaya' },
  cardColor: { key: 'cardColor', label: 'Warna Kartu', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  subtitleColor: { key: 'subtitleColor', label: 'Warna Subtitle', type: 'color' as const, default: { r: 100, g: 100, b: 100, a: 1 }, group: 'Gaya' },
  dotColor: { key: 'dotColor', label: 'Warna Dot', type: 'color' as const, default: { r: 200, g: 200, b: 200, a: 1 }, group: 'Gaya' },
  activeDotColor: { key: 'activeDotColor', label: 'Warna Dot Aktif', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap Kartu', type: 'number' as const, default: 16, min: 0, max: 48, step: 2, group: 'Layout' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 24, min: 12, max: 64, step: 4, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 20, min: 8, max: 40, step: 1, group: 'Gaya' },
  cardPadding: { key: 'cardPadding', label: 'Padding Kartu', type: 'number' as const, default: 20, min: 8, max: 40, step: 2, group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'linear', label: 'Linear' },
  ], group: 'Animasi' },
  autoAdvance: { key: 'autoAdvance', label: 'Auto Advance', type: 'boolean' as const, default: true, group: 'Animasi' },
  autoAdvanceDelay: { key: 'autoAdvanceDelay', label: 'Delay Auto Advance (detik)', type: 'number' as const, default: 3, min: 1, max: 10, step: 0.5, group: 'Animasi' },
  showDots: { key: 'showDots', label: 'Tampilkan Dots', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showArrows: { key: 'showArrows', label: 'Tampilkan Arrow', type: 'boolean' as const, default: false, group: 'Tampilan' },
  maxCards: { key: 'maxCards', label: 'Max Kartu', type: 'number' as const, default: 10, min: 1, max: 20, step: 1, group: 'Layout' },
}

const defaults = {
  cards: [
    { image: '🖼️', title: 'Card 1', subtitle: 'Description one' },
    { image: '🖼️', title: 'Card 2', subtitle: 'Description two' },
    { image: '🖼️', title: 'Card 3', subtitle: 'Description three' },
  ],
  backgroundColor: { r: 245, g: 245, b: 245, a: 1 },
  cardColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 0, g: 0, b: 0, a: 1 },
  subtitleColor: { r: 100, g: 100, b: 100, a: 1 },
  dotColor: { r: 200, g: 200, b: 200, a: 1 },
  activeDotColor: { r: 0, g: 122, b: 255, a: 1 },
  gap: 16,
  padding: 24,
  borderRadius: 20,
  cardPadding: 20,
  animationPreset: 'gentle',
  autoAdvance: true,
  autoAdvanceDelay: 3,
  showDots: true,
  showArrows: false,
  maxCards: 10,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  const p = params as SwipeCardParams
  const count = Math.min(p.cards.length, p.maxCards)
  return p.autoAdvance ? count * p.autoAdvanceDelay : 10
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderSwipeCards(
  renderCtx: RenderContext,
  params: SwipeCardParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { cards, backgroundColor, cardColor, textColor, subtitleColor, dotColor, activeDotColor, gap, padding, borderRadius, cardPadding, autoAdvance, autoAdvanceDelay, showDots, maxCards } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const count = Math.min(params.cards.length, maxCards)
  const cardWidth = width - padding * 2
  const cardHeight = height * 0.7
  
  let currentIndex = 0
  if (autoAdvance) {
    currentIndex = Math.floor((renderCtx.time / autoAdvanceDelay) % count)
  }
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const transitionProgress = autoAdvance ? (renderCtx.time % autoAdvanceDelay) / autoAdvanceDelay : 0
  const easedProgress = evaluateAnimation(transitionProgress, animConfig)
  
  const nextIndex = (currentIndex + 1) % count
  
  const renderCard = (card: typeof cards[0], index: number, x: number, y: number, scale: number, opacity: number) => {
    const { image, title, subtitle } = card
    
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.translate(x + cardWidth / 2, y + cardHeight / 2)
    ctx.scale(scale, scale)
    ctx.translate(-(x + cardWidth / 2), -(y + cardHeight / 2))
    
    drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
    ctx.fillStyle = colorToString(cardColor)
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
    
    const imageX = x + cardPadding
    const imageY = y + cardPadding
    const imageWidth = cardWidth - cardPadding * 2
    const imageHeight = cardHeight * 0.6
    
    drawRoundedRect(ctx, imageX, imageY, imageWidth, imageHeight, borderRadius - 4)
    ctx.clip()
    
    if (image.startsWith('🖼️') || image.length === 1) {
      ctx.fillStyle = '#f0f0f0'
      ctx.fillRect(imageX, imageY, imageWidth, imageHeight)
      ctx.font = `${Math.min(imageWidth, imageHeight) * 0.3}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(image, imageX + imageWidth / 2, imageY + imageHeight / 2)
    } else {
      const img = new Image()
      img.src = image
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
    
    const textY = imageY + imageHeight + cardPadding
    const titleFontStyle = {
      family: 'Inter',
      size: 20,
      weight: 600,
      lineHeight: 1.3,
      letterSpacing: -0.02,
      color: textColor,
      align: 'left' as const,
      baseline: 'top' as const,
    }
    drawText(ctx, title, imageX, textY, titleFontStyle)
    
    const subtitleFontStyle = {
      family: 'Inter',
      size: 14,
      weight: 400,
      lineHeight: 1.4,
      letterSpacing: -0.01,
      color: subtitleColor,
      align: 'left' as const,
      baseline: 'top' as const,
    }
    drawText(ctx, subtitle, imageX, textY + 20 * 1.3 + 8, subtitleFontStyle)
  }
  
  const x = padding
  const y = (height - cardHeight) / 2
  
  if (autoAdvance) {
    renderCard(params.cards[currentIndex], currentIndex, x, y, 1 - easedProgress * 0.1, 1 - easedProgress)
    renderCard(params.cards[nextIndex], nextIndex, x, y, 0.9 + easedProgress * 0.1, easedProgress)
  } else {
    params.cards.slice(0, Math.min(count, 3)).forEach((card, index) => {
      const cardX = x + index * (cardWidth + gap)
      renderCard(card, index, cardX, y, 1, 1)
    })
  }
  
  if (showDots) {
    const dotY = y + cardHeight + 24
    const dotSize = 8
    const dotGap = 12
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
  renderSwipeCards(renderCtx, params as SwipeCardParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderSwipeCards(renderCtx, params as SwipeCardParams, renderCtx.progress)
}

const swipeCardsTemplate: Template = {
  id: 'swipe-cards',
  name: 'Swipe Cards',
  category: 'Foto: Carousel',
  description: 'Swipe cards dengan dots indicator, auto-advance, smooth transition, max 10 kartu',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'default', name: 'Default', params: { cards: [{ image: '🖼️', title: 'One', subtitle: 'First card' }, { image: '🖼️', title: 'Two', subtitle: 'Second card' }, { image: '🖼️', title: 'Three', subtitle: 'Third card' }], maxCards: 3 } },
    { id: '5', name: '5 Cards', params: { cards: [{ image: '🖼️', title: '1', subtitle: 'First' }, { image: '🖼️', title: '2', subtitle: 'Second' }, { image: '🖼️', title: '3', subtitle: 'Third' }, { image: '🖼️', title: '4', subtitle: 'Fourth' }, { image: '🖼️', title: '5', subtitle: 'Fifth' }], maxCards: 5 } },
    { id: 'no-auto', name: 'Manual', params: { autoAdvance: false, showArrows: true } },
  ],
}

export default swipeCardsTemplate