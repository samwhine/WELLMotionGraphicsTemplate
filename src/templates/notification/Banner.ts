import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle, Transform } from '@/types/engine'
import { evaluateAnimation, lerpTransform } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, applyTransform, restoreTransform } from '@/engine/canvas'

interface BannerParams extends TemplateParams {
  appName: string
  appIcon: string
  title: string
  body: string
  timestamp: string
  iconColor: Color
  backgroundColor: Color
  textColor: Color
  titleColor: Color
  bodyColor: Color
  timestampColor: Color
  borderRadius: number
  padding: number
  iconSize: number
  fontSize: number
  titleFontSize: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  dismissDelay: number
}

const schema = {
  appName: { key: 'appName', label: 'Nama App', type: 'text' as const, default: 'Messages', group: 'Konten' },
  appIcon: { key: 'appIcon', label: 'Ikon App', type: 'text' as const, default: '💬', group: 'Konten' },
  title: { key: 'title', label: 'Judul', type: 'text' as const, default: 'John Doe', group: 'Konten' },
  body: { key: 'body', label: 'Isi Notifikasi', type: 'text' as const, default: 'Hey, how are you doing today?', group: 'Konten' },
  timestamp: { key: 'timestamp', label: 'Waktu', type: 'text' as const, default: 'Just now', group: 'Konten' },
  iconColor: { key: 'iconColor', label: 'Warna Ikon', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Gaya' },
  backgroundColor: { key: 'backgroundColor', label: 'Background Banner', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  titleColor: { key: 'titleColor', label: 'Warna Judul', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  bodyColor: { key: 'bodyColor', label: 'Warna Isi', type: 'color' as const, default: { r: 89, g: 89, b: 97, a: 1 }, group: 'Gaya' },
  timestampColor: { key: 'timestampColor', label: 'Warna Waktu', type: 'color' as const, default: { r: 142, g: 142, b: 147, a: 1 }, group: 'Gaya' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 16, min: 8, max: 32, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 16, min: 8, max: 32, step: 4, group: 'Layout' },
  iconSize: { key: 'iconSize', label: 'Ukuran Ikon', type: 'number' as const, default: 40, min: 24, max: 64, step: 2, group: 'Layout' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font Body', type: 'number' as const, default: 15, min: 11, max: 22, step: 1, group: 'Gaya' },
  titleFontSize: { key: 'titleFontSize', label: 'Ukuran Font Judul', type: 'number' as const, default: 17, min: 13, max: 24, step: 1, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  dismissDelay: { key: 'dismissDelay', label: 'Delay Dismiss (detik)', type: 'number' as const, default: 3, min: 1, max: 10, step: 0.5, group: 'Animasi' },
}

const defaults = {
  appName: 'Messages',
  appIcon: '💬',
  title: 'John Doe',
  body: 'Hey, how are you doing today?',
  timestamp: 'Just now',
  iconColor: { r: 0, g: 122, b: 255, a: 1 },
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 0, g: 0, b: 0, a: 1 },
  titleColor: { r: 0, g: 0, b: 0, a: 1 },
  bodyColor: { r: 89, g: 89, b: 97, a: 1 },
  timestampColor: { r: 142, g: 142, b: 147, a: 1 },
  borderRadius: 16,
  padding: 16,
  iconSize: 40,
  fontSize: 15,
  titleFontSize: 17,
  animationPreset: 'gentle',
  dismissDelay: 3,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as BannerParams
  return 0.5 + p.dismissDelay + 0.5
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderBanner(
  renderCtx: RenderContext,
  params: BannerParams,
  yOffset: number,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { appName, appIcon, title, body, timestamp, iconColor, backgroundColor, textColor, titleColor, bodyColor, timestampColor, borderRadius, padding, iconSize, fontSize, titleFontSize } = params
  
  const bannerWidth = width - padding * 2
  const bannerHeight = 96
  const bannerX = padding
  const bannerY = padding + yOffset
  
  applyTransform(ctx, { x: bannerX, y: bannerY, scaleX: 1, scaleY: 1, rotation: 0, opacity: progress })
  
  drawRoundedRect(ctx, 0, 0, bannerWidth, bannerHeight, borderRadius)
  ctx.fillStyle = colorToString(backgroundColor)
  ctx.fill()
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.1)'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 4
  ctx.shadowBlur = 12
  
  drawRoundedRect(ctx, 0, 0, bannerWidth, bannerHeight, borderRadius)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)'
  ctx.lineWidth = 1
  ctx.stroke()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const iconX = 16
  const iconY = (bannerHeight - iconSize) / 2
  
  ctx.font = `${iconSize}px "Noto Color Emoji"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(appIcon, iconX + iconSize / 2, iconY + iconSize / 2)
  
  const contentX = iconX + iconSize + 12
  const contentWidth = bannerWidth - contentX - 16
  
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
  
  restoreTransform(ctx)
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as BannerParams
  const { ctx, width, height } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: { r: 242, g: 242, b: 247, a: 1 } }, width, height)
  renderBanner(renderCtx, p, 0, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as BannerParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: { r: 242, g: 242, b: 247, a: 1 } }, width, height)
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  
  const enterDuration = 0.4
  const holdDuration = p.dismissDelay
  const exitDuration = 0.3
  const totalAnimDuration = enterDuration + holdDuration + exitDuration
  
  const enterProgress = Math.min(1, progress * (duration / enterDuration))
  const holdProgress = Math.min(1, Math.max(0, (progress * duration - enterDuration) / holdDuration))
  const exitProgress = Math.max(0, Math.min(1, (progress * duration - enterDuration - holdDuration) / exitDuration))
  
  let yOffset = 0
  let opacity = 1
  
  if (progress * duration < enterDuration) {
    const eased = evaluateAnimation(enterProgress, animConfig)
    yOffset = -100 * (1 - eased)
    opacity = eased
  } else if (progress * duration < enterDuration + holdDuration) {
    yOffset = 0
    opacity = 1
  } else {
    const eased = evaluateAnimation(1 - exitProgress, { type: 'easing', easing: 'var(--ease-out)', duration: 0.3 })
    yOffset = -100 * (1 - eased)
    opacity = eased
  }
  
  renderBanner(renderCtx, p, yOffset, opacity)
}

const bannerTemplate: Template = {
  id: 'banner',
  name: 'Banner Notification',
  category: 'Notifikasi',
  description: 'Banner notifikasi turun dari atas dengan app icon, title, body, timestamp, dan auto-dismiss',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'light', name: 'Light', params: { backgroundColor: { r: 255, g: 255, b: 255, a: 1 }, iconColor: { r: 0, g: 122, b: 255, a: 1 }, titleColor: { r: 0, g: 0, b: 0, a: 1 }, bodyColor: { r: 89, g: 89, b: 97, a: 1 }, timestampColor: { r: 142, g: 142, b: 147, a: 1 } } },
    { id: 'dark', name: 'Dark', params: { backgroundColor: { r: 28, g: 28, b: 30, a: 1 }, iconColor: { r: 10, g: 132, b: 255, a: 1 }, titleColor: { r: 255, g: 255, b: 255, a: 1 }, bodyColor: { r: 174, g: 174, b: 178, a: 1 }, timestampColor: { r: 142, g: 142, b: 147, a: 1 } } },
    { id: 'glass', name: 'Glass', params: { backgroundColor: { r: 255, g: 255, b: 255, a: 0.85 }, iconColor: { r: 0, g: 122, b: 255, a: 1 }, titleColor: { r: 0, g: 0, b: 0, a: 1 }, bodyColor: { r: 89, g: 89, b: 97, a: 1 }, timestampColor: { r: 142, g: 142, b: 147, a: 1 } } },
  ],
}

export default bannerTemplate