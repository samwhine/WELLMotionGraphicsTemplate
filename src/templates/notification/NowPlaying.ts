import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation, lerpTransform } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, applyTransform, restoreTransform } from '@/engine/canvas'

interface NowPlayingParams extends TemplateParams {
  title: string
  artist: string
  coverArt: string
  backgroundColor: Color
  textColor: Color
  progressColor: Color
  progressBgColor: Color
  barColor: Color
  barBgColor: Color
  borderRadius: number
  padding: number
  coverSize: number
  fontSize: number
  titleFontSize: number
  artistFontSize: number
  showProgress: boolean
  showBars: boolean
  barCount: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
}

const schema = {
  title: { key: 'title', label: 'Judul Lagu', type: 'text' as const, default: 'Blinding Lights', group: 'Konten' },
  artist: { key: 'artist', label: 'Artis', type: 'text' as const, default: 'The Weeknd', group: 'Konten' },
  coverArt: { key: 'coverArt', label: 'Cover Art (emoji)', type: 'text' as const, default: '🎵', group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 18, g: 18, b: 18, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  progressColor: { key: 'progressColor', label: 'Warna Progress', type: 'color' as const, default: { r: 29, g: 185, b: 84, a: 1 }, group: 'Gaya' },
  progressBgColor: { key: 'progressBgColor', label: 'Warna Progress BG', type: 'color' as const, default: { r: 53, g: 53, b: 53, a: 1 }, group: 'Gaya' },
  barColor: { key: 'barColor', label: 'Warna Audio Bar', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  barBgColor: { key: 'barBgColor', label: 'Warna Audio Bar BG', type: 'color' as const, default: { r: 53, g: 53, b: 53, a: 1 }, group: 'Gaya' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 12, min: 4, max: 28, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 24, min: 12, max: 48, step: 4, group: 'Layout' },
  coverSize: { key: 'coverSize', label: 'Ukuran Cover', type: 'number' as const, default: 200, min: 100, max: 300, step: 10, group: 'Layout' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 14, min: 10, max: 20, step: 1, group: 'Gaya' },
  titleFontSize: { key: 'titleFontSize', label: 'Ukuran Font Judul', type: 'number' as const, default: 24, min: 16, max: 36, step: 2, group: 'Gaya' },
  artistFontSize: { key: 'artistFontSize', label: 'Ukuran Font Artis', type: 'number' as const, default: 16, min: 11, max: 24, step: 1, group: 'Gaya' },
  showProgress: { key: 'showProgress', label: 'Tampilkan Progress', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showBars: { key: 'showBars', label: 'Tampilkan Audio Bars', type: 'boolean' as const, default: true, group: 'Tampilan' },
  barCount: { key: 'barCount', label: 'Jumlah Bar', type: 'number' as const, default: 32, min: 12, max: 64, step: 2, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
}

const defaults = {
  title: 'Blinding Lights',
  artist: 'The Weeknd',
  coverArt: '🎵',
  backgroundColor: { r: 18, g: 18, b: 18, a: 1 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  progressColor: { r: 29, g: 185, b: 84, a: 1 },
  progressBgColor: { r: 53, g: 53, b: 53, a: 1 },
  barColor: { r: 255, g: 255, b: 255, a: 1 },
  barBgColor: { r: 53, g: 53, b: 53, a: 1 },
  borderRadius: 12,
  padding: 24,
  coverSize: 200,
  fontSize: 14,
  titleFontSize: 24,
  artistFontSize: 16,
  showProgress: true,
  showBars: true,
  barCount: 32,
  animationPreset: 'gentle',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  return 15
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderNowPlaying(
  renderCtx: RenderContext,
  params: NowPlayingParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { title, artist, coverArt, backgroundColor, textColor, progressColor, progressBgColor, barColor, barBgColor, borderRadius, padding, coverSize, fontSize, titleFontSize, artistFontSize, showProgress, showBars, barCount } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const centerX = width / 2
  const centerY = height / 2
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const enterProgress = Math.min(1, progress * 2)
  const easedEnter = evaluateAnimation(enterProgress, animConfig)
  
  const coverX = centerX - coverSize / 2
  const coverY = centerY - coverSize / 2 - 60
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedEnter, easedEnter)
  ctx.translate(-centerX, -centerY)
  
  ctx.save()
  drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, borderRadius)
  ctx.clip()
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(coverX, coverY, coverSize, coverSize)
  ctx.font = `${coverSize * 0.3}px "Noto Color Emoji"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(coverArt, centerX, coverY + coverSize / 2)
  ctx.restore()
  
  const glowRadius = coverSize + 40
  const glowGradient = ctx.createRadialGradient(centerX, coverY + coverSize / 2, coverSize / 2, centerX, coverY + coverSize / 2, glowRadius)
  glowGradient.addColorStop(0, 'rgba(29, 185, 84, 0.3)')
  glowGradient.addColorStop(1, 'rgba(29, 185, 84, 0)')
  ctx.fillStyle = glowGradient
  ctx.beginPath()
  ctx.arc(centerX, coverY + coverSize / 2, glowRadius, 0, Math.PI * 2)
  ctx.fill()
  
  const titleY = coverY + coverSize + 28
  const titleFontStyle: FontStyle = {
    family: 'Inter',
    size: titleFontSize,
    weight: 700,
    lineHeight: 1.25,
    letterSpacing: -0.02,
    color: textColor,
    align: 'center',
    baseline: 'top',
  }
  drawText(ctx, title, centerX, titleY, titleFontStyle)
  
  const artistY = titleY + titleFontSize * 1.25 + 6
  const artistFontStyle: FontStyle = {
    family: 'Inter',
    size: artistFontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: -0.01,
    color: { ...textColor, a: 0.7 },
    align: 'center',
    baseline: 'top',
  }
  drawText(ctx, artist, centerX, artistY, artistFontStyle)
  
  if (showProgress) {
    const progressY = artistY + artistFontSize * 1.4 + 24
    const progressWidth = width * 0.7
    const progressX = centerX - progressWidth / 2
    const progressHeight = 4
    
    drawRoundedRect(ctx, progressX, progressY, progressWidth, progressHeight, progressHeight / 2)
    ctx.fillStyle = colorToString(progressBgColor)
    ctx.fill()
    
    const currentProgress = (renderCtx.time / getDuration(params)) % 1
    const progressFillWidth = progressWidth * currentProgress
    
    drawRoundedRect(ctx, progressX, progressY, progressFillWidth, progressHeight, progressHeight / 2)
    ctx.fillStyle = colorToString(progressColor)
    ctx.fill()
    
    const timeY = progressY + progressHeight + 8
    const timeFontStyle: FontStyle = {
      family: 'Inter',
      size: 12,
      weight: 400,
      lineHeight: 1.3,
      letterSpacing: -0.01,
      color: { ...textColor, a: 0.5 },
      align: 'center',
      baseline: 'top',
    }
    const currentTime = Math.floor(renderCtx.time % getDuration(params))
    const totalTime = Math.floor(getDuration(params))
    const formatTime = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, '0')}`
    drawText(ctx, `${formatTime(currentTime)} / ${formatTime(totalTime)}`, centerX, timeY, timeFontStyle)
  }
  
  if (showBars) {
    const barsY = showProgress ? centerY + 80 : artistY + artistFontSize * 1.4 + 40
    const barWidth = 3
    const barGap = 5
    const totalBarsWidth = barCount * barWidth + (barCount - 1) * barGap
    const barsStartX = centerX - totalBarsWidth / 2
    const maxBarHeight = 60
    
    for (let i = 0; i < barCount; i++) {
      const barX = barsStartX + i * (barWidth + barGap)
      const phase = (renderCtx.time * 8 + i * 0.3) % (Math.PI * 2)
      const barHeight = maxBarHeight * (0.1 + 0.9 * Math.abs(Math.sin(phase)))
      
      drawRoundedRect(ctx, barX, barsY + maxBarHeight - barHeight, barWidth, barHeight, barWidth / 2)
      const barAlpha = 0.3 + 0.7 * Math.abs(Math.sin(phase))
      ctx.fillStyle = `rgba(${barColor.r}, ${barColor.g}, ${barColor.b}, ${barAlpha})`
      ctx.fill()
    }
  }
  
  ctx.restore()
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderNowPlaying(renderCtx, params as NowPlayingParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderNowPlaying(renderCtx, params as NowPlayingParams, renderCtx.progress)
}

const nowPlayingTemplate: Template = {
  id: 'now-playing',
  name: 'Now Playing',
  category: 'Notifikasi',
  description: 'Now playing card dengan cover art, progress bar, audio visualizer bars, dan glow effect',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'spotify', name: 'Spotify Style', params: { backgroundColor: { r: 18, g: 18, b: 18, a: 1 }, progressColor: { r: 29, g: 185, b: 84, a: 1 }, barColor: { r: 255, g: 255, b: 255, a: 1 } } },
    { id: 'apple', name: 'Apple Music Style', params: { backgroundColor: { r: 18, g: 18, b: 18, a: 1 }, progressColor: { r: 255, g: 45, b: 85, a: 1 }, barColor: { r: 255, g: 45, b: 85, a: 1 } } },
    { id: 'glass', name: 'Glass', params: { backgroundColor: { r: 18, g: 18, b: 18, a: 0.8 }, progressColor: { r: 29, g: 185, b: 84, a: 0.9 }, barColor: { r: 255, g: 255, b: 255, a: 0.9 } } },
  ],
}

export default nowPlayingTemplate