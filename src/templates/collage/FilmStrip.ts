import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface FilmStripParams extends TemplateParams {
  images: string[]
  backgroundColor: Color
  frameColor: Color
  textColor: Color
  gap: number
  padding: number
  borderRadius: number
  frameWidth: number
  frameHeight: number
  showNumbers: boolean
  showSprockets: boolean
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear'
  speed: number
  loop: boolean
  maxFrames: number
  kenBurns: boolean
  kenBurnsSpeed: number
}

const schema = {
  images: { key: 'images', label: 'Gambar', type: 'array' as const, default: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 18, g: 18, b: 18, a: 1 }, group: 'Gaya' },
  frameColor: { key: 'frameColor', label: 'Warna Frame', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap Frame', type: 'number' as const, default: 8, min: 0, max: 32, step: 1, group: 'Layout' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 40, min: 16, max: 100, step: 8, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Frame', type: 'number' as const, default: 4, min: 0, max: 16, step: 1, group: 'Gaya' },
  frameWidth: { key: 'frameWidth', label: 'Lebar Frame', type: 'number' as const, default: 180, min: 100, max: 300, step: 10, group: 'Layout' },
  frameHeight: { key: 'frameHeight', label: 'Tinggi Frame', type: 'number' as const, default: 240, min: 120, max: 400, step: 10, group: 'Layout' },
  showNumbers: { key: 'showNumbers', label: 'Tampilkan Nomor', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showSprockets: { key: 'showSprockets', label: 'Tampilkan Sprocket', type: 'boolean' as const, default: true, group: 'Tampilan' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'linear', options: [
    { value: 'linear', label: 'Linear (Smooth Scroll)' },
    { value: 'gentle', label: 'Spring Lembut' },
    { value: 'firm', label: 'Spring Tegas' },
    { value: 'bouncy', label: 'Spring Memantul' },
  ], group: 'Animasi' },
  speed: { key: 'speed', label: 'Kecepatan Scroll', type: 'number' as const, default: 200, min: 50, max: 800, step: 25, group: 'Animasi' },
  loop: { key: 'loop', label: 'Loop', type: 'boolean' as const, default: true, group: 'Animasi' },
  maxFrames: { key: 'maxFrames', label: 'Max Frame', type: 'number' as const, default: 12, min: 3, max: 20, step: 1, group: 'Layout' },
  kenBurns: { key: 'kenBurns', label: 'Ken Burns Effect', type: 'boolean' as const, default: false, group: 'Animasi' },
  kenBurnsSpeed: { key: 'kenBurnsSpeed', label: 'Kecepatan Ken Burns', type: 'number' as const, default: 0.5, min: 0.1, max: 2, step: 0.1, group: 'Animasi' },
}

const defaults = {
  images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'],
  backgroundColor: { r: 18, g: 18, b: 18, a: 1 },
  frameColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  gap: 8,
  padding: 40,
  borderRadius: 4,
  frameWidth: 180,
  frameHeight: 240,
  showNumbers: true,
  showSprockets: true,
  animationPreset: 'linear',
  speed: 200,
  loop: true,
  maxFrames: 12,
  kenBurns: false,
  kenBurnsSpeed: 0.5,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  const p = params as FilmStripParams
  const count = Math.min(p.images.length, p.maxFrames)
  const totalWidth = count * (p.frameWidth + p.gap)
  return totalWidth / p.speed + 1
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.linear
}

function drawSprocket(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: Color
): void {
  ctx.fillStyle = colorToString(color)
  ctx.beginPath()
  ctx.arc(x, y, size / 2, 0, Math.PI * 2)
  ctx.fill()
}

function drawFilmFrame(
  renderCtx: RenderContext,
  imageSrc: string,
  frameIndex: number,
  x: number,
  y: number,
  params: FilmStripParams
): void {
  const { ctx } = renderCtx
  const { frameColor, textColor, borderRadius, frameWidth, frameHeight, showNumbers, showSprockets } = params
  
  const sprocketSize = 8
  const sprocketGap = 4
  const sidePadding = 12
  
  drawRoundedRect(ctx, x, y, frameWidth, frameHeight, borderRadius)
  ctx.fillStyle = colorToString(params.backgroundColor)
  ctx.fill()
  
  ctx.strokeStyle = colorToString(frameColor)
  ctx.lineWidth = 2
  ctx.stroke()
  
  if (showSprockets) {
    const sprocketCount = Math.floor((frameHeight - sidePadding * 2) / (sprocketSize + sprocketGap))
    for (let i = 0; i < sprocketCount; i++) {
      const spY = y + sidePadding + i * (sprocketSize + sprocketGap)
      drawSprocket(ctx, x + sprocketSize / 2, spY, sprocketSize, frameColor)
      drawSprocket(ctx, x + frameWidth - sprocketSize / 2, spY, sprocketSize, frameColor)
    }
  }
  
  const imageX = x + sidePadding
  const imageY = y + sidePadding
  const imageWidth = frameWidth - sidePadding * 2
  const imageHeight = frameHeight - sidePadding * 2 - (showNumbers ? 28 : 0)
  
  ctx.save()
  drawRoundedRect(ctx, imageX, imageY, imageWidth, imageHeight, borderRadius)
  ctx.clip()
  
  if (params.kenBurns) {
    const scale = 1.1 + Math.sin(renderCtx.time * params.kenBurnsSpeed) * 0.05
    const translateX = Math.sin(renderCtx.time * params.kenBurnsSpeed * 0.7) * imageWidth * 0.05
    const translateY = Math.cos(renderCtx.time * params.kenBurnsSpeed * 0.7) * imageHeight * 0.05
    
    ctx.translate(imageX + imageWidth / 2 + translateX, imageY + imageHeight / 2 + translateY)
    ctx.scale(scale, scale)
    ctx.translate(-(imageX + imageWidth / 2), -(imageY + imageHeight / 2))
  }
  
  if (imageSrc.startsWith('🖼️') || imageSrc.length === 1) {
    ctx.fillStyle = '#333'
    ctx.fillRect(imageX, imageY, imageWidth, imageHeight)
    ctx.font = `${Math.min(imageWidth, imageHeight) * 0.3}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(imageSrc, imageX + imageWidth / 2, imageY + imageHeight / 2)
  } else {
    const img = new Image()
    img.src = imageSrc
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
  
  if (showNumbers) {
    const numberY = y + frameHeight - 24
    const numberFontStyle = {
      family: 'Inter',
      size: 12,
      weight: 600,
      lineHeight: 1.2,
      letterSpacing: 0.05,
      color: textColor,
      align: 'center' as const,
      baseline: 'top' as const,
    }
    drawText(ctx, `${frameIndex + 1}`, x + frameWidth / 2, numberY, numberFontStyle)
  }
}

function renderFilmStrip(
  renderCtx: RenderContext,
  params: FilmStripParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { images, backgroundColor, gap, padding, frameWidth, frameHeight, speed, loop } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const count = Math.min(params.images.length, params.maxFrames)
  const frameTotalWidth = frameWidth + gap
  const totalStripWidth = count * frameTotalWidth
  const stripHeight = frameHeight
  
  const startX = padding
  const startY = (height - stripHeight) / 2
  
  let scrollOffset = 0
  if (params.animationPreset === 'linear') {
    scrollOffset = (renderCtx.time * speed) % (loop ? totalStripWidth : totalStripWidth - width + padding * 2)
  } else {
    const animConfig = getAnimationConfig(params.animationPreset)
    const animProgress = Math.min(1, progress)
    const easedProgress = evaluateAnimation(animProgress, animConfig)
    scrollOffset = easedProgress * (totalStripWidth - width + padding * 2)
  }
  
  for (let i = 0; i < count; i++) {
    const frameX = startX + i * frameTotalWidth - scrollOffset
    const frameY = startY
    
    if (frameX + frameWidth > -padding && frameX < width + padding) {
      drawFilmFrame(renderCtx, params.images[i], i, frameX, frameY, params)
    }
  }
  
  if (loop && scrollOffset > totalStripWidth - width + padding) {
    for (let i = 0; i < count; i++) {
      const frameX = startX + i * frameTotalWidth - scrollOffset + totalStripWidth
      const frameY = startY
      
      if (frameX + frameWidth > -padding && frameX < width + padding) {
        drawFilmFrame(renderCtx, params.images[i], i, frameX, frameY, params)
      }
    }
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderFilmStrip(renderCtx, params as FilmStripParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderFilmStrip(renderCtx, params as FilmStripParams, renderCtx.progress)
}

const filmStripTemplate: Template = {
  id: 'film-strip',
  name: 'Film Strip',
  category: 'Foto: Kolase',
  description: 'Film strip berjalan 3-12 frame, sprocket holes, frame numbers, smooth scroll loop, Ken Burns',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'classic', name: 'Classic', params: { images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], maxFrames: 8, speed: 150 } },
    { id: 'slow', name: 'Slow Cinematic', params: { speed: 80, showSprockets: true, showNumbers: true } },
    { id: 'fast', name: 'Fast Reel', params: { speed: 400, gap: 4, showNumbers: false } },
  ],
}

export default filmStripTemplate