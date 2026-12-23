import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Point, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, colorToString, colorToHex } from '@/engine/canvas'

interface Carousel3DParams extends TemplateParams {
  images: string[]
  backgroundColor: Color
  gap: number
  padding: number
  borderRadius: number
  itemWidth: number
  itemHeight: number
  perspective: number
  rotationY: number
  spacing: number
  reflection: boolean
  reflectionOpacity: number
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear'
  autoRotate: boolean
  autoRotateSpeed: number
  maxItems: number
  kenBurns: boolean
  kenBurnsSpeed: number
}

const schema = {
  images: { key: 'images', label: 'Gambar', type: 'array' as const, default: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 18, g: 18, b: 18, a: 1 }, group: 'Gaya' },
  gap: { key: 'gap', label: 'Gap', type: 'number' as const, default: 0, min: -100, max: 50, step: 5, group: 'Layout' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 60, min: 20, max: 150, step: 10, group: 'Layout' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 16, min: 0, max: 32, step: 1, group: 'Gaya' },
  itemWidth: { key: 'itemWidth', label: 'Lebar Item', type: 'number' as const, default: 280, min: 150, max: 400, step: 10, group: 'Layout' },
  itemHeight: { key: 'itemHeight', label: 'Tinggi Item', type: 'number' as const, default: 380, min: 200, max: 500, step: 10, group: 'Layout' },
  perspective: { key: 'perspective', label: 'Perspektif', type: 'number' as const, default: 1000, min: 500, max: 3000, step: 100, group: 'Animasi' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y (derajat)', type: 'number' as const, default: 45, min: 15, max: 75, step: 5, group: 'Animasi' },
  spacing: { key: 'spacing', label: 'Spacing Item', type: 'number' as const, default: 1.3, min: 1, max: 3, step: 0.1, group: 'Layout' },
  reflection: { key: 'reflection', label: 'Refleksi', type: 'boolean' as const, default: true, group: 'Tampilan' },
  reflectionOpacity: { key: 'reflectionOpacity', label: 'Opasitas Refleksi', type: 'number' as const, default: 0.3, min: 0, max: 1, step: 0.1, group: 'Tampilan' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'linear', label: 'Linear' },
  ], group: 'Animasi' },
  autoRotate: { key: 'autoRotate', label: 'Auto Rotate', type: 'boolean' as const, default: true, group: 'Animasi' },
  autoRotateSpeed: { key: 'autoRotateSpeed', label: 'Kecepatan Auto Rotate', type: 'number' as const, default: 0.3, min: 0.1, max: 2, step: 0.05, group: 'Animasi' },
  maxItems: { key: 'maxItems', label: 'Max Item', type: 'number' as const, default: 10, min: 3, max: 12, step: 1, group: 'Layout' },
  kenBurns: { key: 'kenBurns', label: 'Ken Burns Effect', type: 'boolean' as const, default: false, group: 'Animasi' },
  kenBurnsSpeed: { key: 'kenBurnsSpeed', label: 'Kecepatan Ken Burns', type: 'number' as const, default: 0.5, min: 0.1, max: 2, step: 0.1, group: 'Animasi' },
}

const defaults = {
  images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️', '🖼️'],
  backgroundColor: { r: 18, g: 18, b: 18, a: 1 },
  gap: 0,
  padding: 60,
  borderRadius: 16,
  itemWidth: 280,
  itemHeight: 380,
  perspective: 1000,
  rotationY: 45,
  spacing: 1.3,
  reflection: true,
  reflectionOpacity: 0.3,
  animationPreset: 'gentle',
  autoRotate: true,
  autoRotateSpeed: 0.3,
  maxItems: 10,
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
  const p = params as Carousel3DParams
  return 20
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderCarouselItem(
  renderCtx: RenderContext,
  imageSrc: string,
  index: number,
  centerX: number,
  centerY: number,
  params: Carousel3DParams,
  progress: number,
  itemAngle: number,
  radius: number
): void {
  const { ctx, width, height } = renderCtx
  const { itemWidth, itemHeight, borderRadius, reflection, reflectionOpacity, kenBurns, kenBurnsSpeed } = params
  
  const x = centerX + Math.sin(itemAngle) * radius - itemWidth / 2
  const z = Math.cos(itemAngle) * radius
  const scale = Math.max(0.3, 1 + z / params.perspective)
  const y = centerY - itemHeight / 2 * scale + Math.abs(z) * 0.1
  
  const opacity = Math.max(0.2, 1 - Math.abs(z) / radius * 0.5)
  const itemProgress = Math.max(0, Math.min(1, progress * 0.5 - index * 0.05))
  const easedProgress = evaluateAnimation(itemProgress, getAnimationConfig(params.animationPreset))
  const finalScale = scale * (0.8 + 0.2 * easedProgress)
  const finalOpacity = opacity * easedProgress
  
  ctx.save()
  ctx.globalAlpha = finalOpacity
  ctx.translate(x + itemWidth / 2 * finalScale, y + itemHeight / 2 * finalScale)
  ctx.scale(finalScale, finalScale)
  ctx.translate(-(x + itemWidth / 2), -(y + itemHeight / 2))
  
  if (z < 0) {
    ctx.scale(-1, 1)
    ctx.translate(-itemWidth, 0)
  }
  
  drawRoundedRect(ctx, x, y, itemWidth, itemHeight, borderRadius)
  ctx.clip()
  
  if (kenBurns) {
    const kScale = 1.1 + Math.sin(renderCtx.time * kenBurnsSpeed) * 0.05
    const translateX = Math.sin(renderCtx.time * kenBurnsSpeed * 0.7) * itemWidth * 0.05
    const translateY = Math.cos(renderCtx.time * kenBurnsSpeed * 0.7) * itemHeight * 0.05
    
    ctx.translate(x + itemWidth / 2 + translateX, y + itemHeight / 2 + translateY)
    ctx.scale(kScale, kScale)
    ctx.translate(-(x + itemWidth / 2), -(y + itemHeight / 2))
  }
  
  if (imageSrc.startsWith('🖼️') || imageSrc.length === 1) {
    ctx.fillStyle = '#2a2a2a'
    ctx.fillRect(x, y, itemWidth, itemHeight)
    ctx.font = `${Math.min(itemWidth, itemHeight) * 0.25}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(imageSrc, x + itemWidth / 2, y + itemHeight / 2)
  } else {
    const img = new Image()
    img.src = imageSrc
    if (img.complete) {
      const scale = Math.max(itemWidth / img.width, itemHeight / img.height)
      const drawWidth = img.width * scale
      const drawHeight = img.height * scale
      const drawX = x + (itemWidth - drawWidth) / 2
      const drawY = y + (itemHeight - drawHeight) / 2
      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
    }
  }
  
  ctx.restore()
  
  if (reflection && z > -radius * 0.5) {
    const reflectY = y + itemHeight + 4
    const reflectHeight = itemHeight * 0.5
    
    ctx.save()
    ctx.globalAlpha = reflectionOpacity * finalOpacity
    ctx.translate(x, reflectY)
    ctx.scale(1, -1)
    ctx.translate(-x, -reflectY)
    
    drawRoundedRect(ctx, x, reflectY, itemWidth, reflectHeight, borderRadius)
    ctx.clip()
    
    const gradient = ctx.createLinearGradient(0, reflectY, 0, reflectY + reflectHeight)
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(1, 'rgba(0,0,0,0.3)')
    ctx.fillStyle = gradient
    ctx.fillRect(x, reflectY, itemWidth, reflectHeight)
    
    if (imageSrc.startsWith('🖼️') || imageSrc.length === 1) {
      ctx.fillStyle = '#2a2a2a'
      ctx.fillRect(x, reflectY, itemWidth, reflectHeight)
      ctx.font = `${Math.min(itemWidth, reflectHeight) * 0.25}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(imageSrc, x + itemWidth / 2, reflectY + reflectHeight / 2)
    } else {
      const img = new Image()
      img.src = imageSrc
      if (img.complete) {
        const scale = Math.max(itemWidth / img.width, reflectHeight / img.height)
        const drawWidth = img.width * scale
        const drawHeight = img.height * scale
        const drawX = x + (itemWidth - drawWidth) / 2
        const drawY = reflectY + (reflectHeight - drawHeight) / 2
        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
      }
    }
    
    ctx.restore()
  }
}

function renderCarousel3D(
  renderCtx: RenderContext,
  params: Carousel3DParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { images, backgroundColor, perspective, rotationY, spacing, autoRotate, autoRotateSpeed, maxItems } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const count = Math.min(params.images.length, maxItems)
  const centerX = width / 2
  const centerY = height / 2
  const radius = Math.max(width, height) * 0.35
  
  const baseAngle = autoRotate ? renderCtx.time * autoRotateSpeed : 0
  const angleStep = (rotationY * Math.PI / 180) * 2 / count
  
  const sortedIndices = [...Array(count).keys()].sort((a, b) => {
    const angleA = baseAngle + a * angleStep
    const angleB = baseAngle + b * angleStep
    const zA = Math.cos(angleA)
    const zB = Math.cos(angleB)
    return zB - zA
  })
  
  sortedIndices.forEach(index => {
    const itemAngle = baseAngle + index * angleStep
    renderCarouselItem(renderCtx, params.images[index], index, centerX, centerY, params, progress, itemAngle, radius)
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderCarousel3D(renderCtx, params as Carousel3DParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderCarousel3D(renderCtx, params as Carousel3DParams, renderCtx.progress)
}

const carousel3DTemplate: Template = {
  id: 'carousel-3d',
  name: 'Carousel 3D (Coverflow)',
  category: 'Foto: Kolase',
  description: 'Carousel 3D coverflow dengan perspektif, rotasi Y, spacing, refleksi, auto-rotate, Ken Burns, max 10 item',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'default', name: 'Default', params: { images: ['🖼️', '🖼️', '🖼️', '🖼️', '🖼️'], maxItems: 5 } },
    { id: 'dense', name: 'Dense', params: { spacing: 1.1, gap: -50, maxItems: 10, rotationY: 35 } },
    { id: 'wide', name: 'Wide', params: { spacing: 1.6, gap: 20, maxItems: 6, rotationY: 50 } },
  ],
}

export default carousel3DTemplate