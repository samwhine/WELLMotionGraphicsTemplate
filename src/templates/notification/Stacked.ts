import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString } from '@/engine/canvas'

interface StackedItem {
  id: string
  appName: string
  appIcon: string
  title: string
  body: string
  timestamp: string
  iconColor: Color
}

interface StackedParams extends TemplateParams {
  items: StackedItem[]
  backgroundColor: Color
  textColor: Color
  titleColor: Color
  bodyColor: Color
  timestampColor: Color
  borderRadius: number
  padding: number
  gap: number
  iconSize: number
  fontSize: number
  titleFontSize: number
  maxItems: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  staggerDelay: number
}

const DEFAULT_ITEMS: StackedItem[] = [
  { id: '1', appName: 'Messages', appIcon: '💬', title: 'John Doe', body: 'Hey, how are you?', timestamp: '10:30', iconColor: { r: 0, g: 122, b: 255, a: 1 } },
  { id: '2', appName: 'Mail', appIcon: '📧', title: 'Newsletter', body: 'Your weekly digest is ready', timestamp: '10:25', iconColor: { r: 255, g: 149, b: 0, a: 1 } },
  { id: '3', appName: 'Calendar', appIcon: '📅', title: 'Meeting', body: 'Team sync in 10 minutes', timestamp: '10:20', iconColor: { r: 52, g: 199, b: 89, a: 1 } },
]

const schema = {
  items: { key: 'items', label: 'Notifikasi', type: 'array' as const, default: DEFAULT_ITEMS, group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background Item', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  titleColor: { key: 'titleColor', label: 'Warna Judul', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  bodyColor: { key: 'bodyColor', label: 'Warna Isi', type: 'color' as const, default: { r: 89, g: 89, b: 97, a: 1 }, group: 'Gaya' },
  timestampColor: { key: 'timestampColor', label: 'Warna Waktu', type: 'color' as const, default: { r: 142, g: 142, b: 147, a: 1 }, group: 'Gaya' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 14, min: 8, max: 28, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 14, min: 8, max: 28, step: 2, group: 'Layout' },
  gap: { key: 'gap', label: 'Gap Antar Item', type: 'number' as const, default: 8, min: 4, max: 20, step: 2, group: 'Layout' },
  iconSize: { key: 'iconSize', label: 'Ukuran Ikon', type: 'number' as const, default: 36, min: 24, max: 56, step: 2, group: 'Layout' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font Body', type: 'number' as const, default: 14, min: 10, max: 20, step: 1, group: 'Gaya' },
  titleFontSize: { key: 'titleFontSize', label: 'Ukuran Font Judul', type: 'number' as const, default: 15, min: 11, max: 22, step: 1, group: 'Gaya' },
  maxItems: { key: 'maxItems', label: 'Max Item Tampil', type: 'number' as const, default: 8, min: 2, max: 12, step: 1, group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  staggerDelay: { key: 'staggerDelay', label: 'Delay Stagger (ms)', type: 'number' as const, default: 60, min: 20, max: 120, step: 10, group: 'Animasi' },
}

const defaults = {
  items: DEFAULT_ITEMS,
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 0, g: 0, b: 0, a: 1 },
  titleColor: { r: 0, g: 0, b: 0, a: 1 },
  bodyColor: { r: 89, g: 89, b: 97, a: 1 },
  timestampColor: { r: 142, g: 142, b: 147, a: 1 },
  borderRadius: 14,
  padding: 14,
  gap: 8,
  iconSize: 36,
  fontSize: 14,
  titleFontSize: 15,
  maxItems: 8,
  animationPreset: 'gentle',
  staggerDelay: 60,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as StackedParams
  const visibleItems = Math.min(p.items.length, p.maxItems)
  return 0.5 + visibleItems * p.staggerDelay / 1000 + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderStackedItem(
  renderCtx: RenderContext,
  item: StackedItem,
  index: number,
  yOffset: number,
  progress: number,
  params: StackedParams
): void {
  const { ctx, width } = renderCtx
  const { appName, appIcon, title, body, timestamp, iconColor } = item
  const { backgroundColor, textColor, titleColor, bodyColor, timestampColor, borderRadius, padding, iconSize, fontSize, titleFontSize } = params
  
  const itemWidth = width - padding * 2
  const itemHeight = 80
  const itemX = padding
  const itemY = padding + yOffset
  
  const itemProgress = Math.max(0, Math.min(1, progress - index * params.staggerDelay / 1000 / (getDuration(params) * 0.8)))
  const easedProgress = evaluateAnimation(itemProgress, getAnimationConfig(params.animationPreset))
  
  const opacity = Math.min(1, itemProgress * 2)
  const translateY = (1 - easedProgress) * 40
  
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.translate(itemX, itemY + translateY)
  
  drawRoundedRect(ctx, 0, 0, itemWidth, itemHeight, borderRadius)
  ctx.fillStyle = colorToString(backgroundColor)
  ctx.fill()
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.08)'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 2
  ctx.shadowBlur = 8
  
  drawRoundedRect(ctx, 0, 0, itemWidth, itemHeight, borderRadius)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)'
  ctx.lineWidth = 1
  ctx.stroke()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const iconX = 14
  const iconY = (itemHeight - iconSize) / 2
  
  ctx.font = `${iconSize}px "Noto Color Emoji"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(appIcon, iconX + iconSize / 2, iconY + iconSize / 2)
  
  const contentX = iconX + iconSize + 12
  const contentWidth = itemWidth - contentX - 14
  
  const titleFontStyle: FontStyle = {
    family: 'Inter',
    size: titleFontSize,
    weight: 600,
    lineHeight: 1.3,
    letterSpacing: -0.02,
    color: titleColor,
    align: 'left',
    baseline: 'top',
  }
  
  const bodyFontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: -0.01,
    color: bodyColor,
    align: 'left',
    baseline: 'top',
  }
  
  const timestampFontStyle: FontStyle = {
    family: 'Inter',
    size: 12,
    weight: 400,
    lineHeight: 1.3,
    letterSpacing: -0.01,
    color: timestampColor,
    align: 'right',
    baseline: 'top',
  }
  
  drawText(ctx, title, contentX, iconY + 2, titleFontStyle)
  
  const titleHeight = titleFontSize * 1.3
  drawText(ctx, body, contentX, iconY + 2 + titleHeight + 2, bodyFontStyle)
  
  drawText(ctx, timestamp, contentX + contentWidth, iconY + 2, timestampFontStyle)
  
  ctx.restore()
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as StackedParams
  const { ctx, width, height } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: { r: 242, g: 242, b: 247, a: 1 } }, width, height)
  
  const visibleItems = Math.min(p.items.length, p.maxItems)
  let yOffset = 0
  
  for (let i = 0; i < visibleItems; i++) {
    renderStackedItem(renderCtx, p.items[i], i, yOffset, 1, p)
    yOffset += 80 + p.gap
  }
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as StackedParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: { r: 242, g: 242, b: 247, a: 1 } }, width, height)
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const visibleItems = Math.min(p.items.length, p.maxItems)
  let yOffset = 0
  
  for (let i = 0; i < visibleItems; i++) {
    renderStackedItem(renderCtx, p.items[i], i, yOffset, progress, p)
    yOffset += 80 + p.gap
  }
}

const stackedTemplate: Template = {
  id: 'stacked',
  name: 'Notifikasi Bertumpuk',
  category: 'Notifikasi',
  description: 'Multiple notifikasi bertumpuk dengan stagger animation, max 8 item, masuk berurutan',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'light', name: 'Light', params: { backgroundColor: { r: 255, g: 255, b: 255, a: 1 }, textColor: { r: 0, g: 0, b: 0, a: 1 }, titleColor: { r: 0, g: 0, b: 0, a: 1 }, bodyColor: { r: 89, g: 89, b: 97, a: 1 }, timestampColor: { r: 142, g: 142, b: 147, a: 1 } } },
    { id: 'dark', name: 'Dark', params: { backgroundColor: { r: 28, g: 28, b: 30, a: 1 }, textColor: { r: 255, g: 255, b: 255, a: 1 }, titleColor: { r: 255, g: 255, b: 255, a: 1 }, bodyColor: { r: 174, g: 174, b: 178, a: 1 }, timestampColor: { r: 142, g: 142, b: 147, a: 1 } } },
    { id: 'glass', name: 'Glass', params: { backgroundColor: { r: 255, g: 255, b: 255, a: 0.8 }, textColor: { r: 0, g: 0, b: 0, a: 1 }, titleColor: { r: 0, g: 0, b: 0, a: 1 }, bodyColor: { r: 89, g: 89, b: 97, a: 1 }, timestampColor: { r: 142, g: 142, b: 147, a: 1 } } },
  ],
}

export default stackedTemplate