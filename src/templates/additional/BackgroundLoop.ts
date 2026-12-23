import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Point } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface BackgroundLoopParams extends TemplateParams {
  type: 'gradient-mesh' | 'grid' | 'dot-wave' | 'aurora' | 'particles'
  backgroundColor: Color
  colors: Color[]
  speed: number
  density: number
  size: number
  blur: number
  animationPreset: 'linear'
  loop: boolean
  interactive: boolean
}

const schema = {
  type: { key: 'type', label: 'Tipe Background', type: 'select' as const, default: 'gradient-mesh', options: [
    { value: 'gradient-mesh', label: 'Gradient Mesh' },
    { value: 'grid', label: 'Grid' },
    { value: 'dot-wave', label: 'Dot Wave' },
    { value: 'aurora', label: 'Aurora' },
    { value: 'particles', label: 'Particles' },
  ], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 18, g: 18, b: 18, a: 1 }, group: 'Gaya' },
  colors: { key: 'colors', label: 'Warna', type: 'array' as const, default: [
    { r: 0, g: 122, b: 255, a: 1 },
    { r: 88, g: 86, b: 214, a: 1 },
    { r: 255, g: 45, b: 85, a: 1 },
  ], group: 'Gaya' },
  speed: { key: 'speed', label: 'Kecepatan', type: 'number' as const, default: 0.5, min: 0.1, max: 3, step: 0.1, group: 'Animasi' },
  density: { key: 'density', label: 'Kepadatan', type: 'number' as const, default: 50, min: 10, max: 200, step: 5, group: 'Animasi' },
  size: { key: 'size', label: 'Ukuran', type: 'number' as const, default: 40, min: 10, max: 100, step: 2, group: 'Animasi' },
  blur: { key: 'blur', label: 'Blur', type: 'number' as const, default: 60, min: 0, max: 200, step: 5, group: 'Animasi' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'linear', options: [
    { value: 'linear', label: 'Linear (Smooth Loop)' },
  ], group: 'Animasi' },
  loop: { key: 'loop', label: 'Loop', type: 'boolean' as const, default: true, group: 'Animasi' },
  interactive: { key: 'interactive', label: 'Interaktif (Mouse)', type: 'boolean' as const, default: false, group: 'Animasi' },
}

const defaults = {
  type: 'gradient-mesh',
  backgroundColor: { r: 18, g: 18, b: 18, a: 1 },
  colors: [
    { r: 0, g: 122, b: 255, a: 1 },
    { r: 88, g: 86, b: 214, a: 1 },
    { r: 255, g: 45, b: 85, a: 1 },
  ],
  speed: 0.5,
  density: 50,
  size: 40,
  blur: 60,
  animationPreset: 'linear',
  loop: true,
  interactive: false,
}

const animationPresets = {
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  return 20
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.linear
}

function drawGradientMesh(renderCtx: RenderContext, params: BackgroundLoopParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, colors, speed, blur } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const time = renderCtx.time * speed
  
  const blobs = [
    { x: width * 0.2 + Math.sin(time * 0.3) * width * 0.15, y: height * 0.3 + Math.cos(time * 0.2) * height * 0.15, radius: width * 0.4, color: colors[0] },
    { x: width * 0.8 + Math.sin(time * 0.4) * width * 0.1, y: height * 0.7 + Math.cos(time * 0.5) * height * 0.1, radius: width * 0.35, color: colors[1] },
    { x: width * 0.5 + Math.sin(time * 0.2) * width * 0.2, y: height * 0.5 + Math.cos(time * 0.3) * height * 0.2, radius: width * 0.3, color: colors[2] },
  ]
  
  blobs.forEach(blob => {
    const gradient = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.radius)
    gradient.addColorStop(0, colorToString({ ...blob.color, a: 0.6 }))
    gradient.addColorStop(1, colorToString({ ...blob.color, a: 0 }))
    ctx.fillStyle = gradient
    ctx.filter = `blur(${blur}px)`
    ctx.beginPath()
    ctx.arc(blob.x, blob.y, blob.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.filter = 'none'
  })
}

function drawGrid(renderCtx: RenderContext, params: BackgroundLoopParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, colors, speed, density, size } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const time = renderCtx.time * speed
  const cellSize = size
  const cols = Math.ceil(width / cellSize) + 1
  const rows = Math.ceil(height / cellSize) + 1
  
  ctx.strokeStyle = colorToString({ ...colors[0], a: 0.1 })
  ctx.lineWidth = 1
  
  for (let i = 0; i <= cols; i++) {
    const x = i * cellSize + Math.sin(time + i * 0.5) * 5
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  
  for (let j = 0; j <= rows; j++) {
    const y = j * cellSize + Math.cos(time + j * 0.5) * 5
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
  
  ctx.fillStyle = colorToString({ ...colors[0], a: 0.3 })
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j <= rows; j++) {
      const x = i * cellSize + Math.sin(time + i * 0.5) * 5
      const y = j * cellSize + Math.cos(time + j * 0.5) * 5
      ctx.beginPath()
      ctx.arc(x, y, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawDotWave(renderCtx: RenderContext, params: BackgroundLoopParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, colors, speed, density, size } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const time = renderCtx.time * speed
  const rows = 8
  const cols = Math.ceil(width / (width / density)) + 2
  const dotSize = size * 0.5
  
  for (let row = 0; row < rows; row++) {
    const baseY = (height / (rows + 1)) * (row + 1)
    const color = colors[row % colors.length]
    
    for (let col = 0; col < cols; col++) {
      const baseX = (width / (cols - 1)) * col
      const waveOffset = Math.sin(time * 2 + col * 0.5 + row * 0.8) * (height / rows) * 0.3
      const x = baseX + waveOffset
      const y = baseY + Math.sin(time + col * 0.3) * 10
      
      const opacity = 0.3 + 0.5 * Math.sin(time + col * 0.2 + row)
      
      ctx.fillStyle = colorToString({ ...color, a: opacity * 0.6 })
      ctx.beginPath()
      ctx.arc(x, y, dotSize, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawAurora(renderCtx: RenderContext, params: BackgroundLoopParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, colors, speed, blur } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const time = renderCtx.time * speed
  const waves = 5
  
  for (let i = 0; i < waves; i++) {
    const color = colors[i % colors.length]
    const waveHeight = height * 0.4
    const yOffset = (height / (waves + 1)) * (i + 1)
    const waveSpeed = speed * (0.5 + i * 0.1)
    
    ctx.fillStyle = colorToString({ ...color, a: 0.15 })
    ctx.filter = `blur(${blur}px)`
    
    ctx.beginPath()
    ctx.moveTo(0, height)
    
    for (let x = 0; x <= width; x += 10) {
      const y = yOffset + Math.sin((x + time * waveSpeed * 100) * 0.01 + i) * waveHeight * 0.5
      ctx.lineTo(x, y)
    }
    
    ctx.lineTo(width, height)
    ctx.lineTo(0, height)
    ctx.closePath()
    ctx.fill()
    ctx.filter = 'none'
  }
}

let particleCache: Array<{ x: number; y: number; vx: number; vy: number; size: number; color: Color; opacity: number }> | null = null

function drawParticles(renderCtx: RenderContext, params: BackgroundLoopParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, colors, speed, density, size } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const time = renderCtx.time * speed
  const particleCount = density
  
  if (!particleCache) {
    particleCache = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      size: Math.random() * size * 0.5 + size * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
      opacity: Math.random() * 0.5 + 0.2,
    }))
  }
  
  const particles = particleCache
  
  particles.forEach(p => {
    p.x += p.vx * speed
    p.y += p.vy * speed
    
    if (p.x < 0) p.x = width
    if (p.x > width) p.x = 0
    if (p.y < 0) p.y = height
    if (p.y > height) p.y = 0
    
    const distToCenter = Math.hypot(p.x - width / 2, p.y - height / 2)
    const maxDist = Math.hypot(width / 2, height / 2)
    const influence = 1 - distToCenter / maxDist
    
    p.vx += (width / 2 - p.x) * 0.0001 * influence
    p.vy += (height / 2 - p.y) * 0.0001 * influence
    
    ctx.fillStyle = colorToString({ ...p.color, a: p.opacity * 0.5 })
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fill()
  })
}

function renderBackgroundLoop(
  renderCtx: RenderContext,
  params: BackgroundLoopParams,
  progress: number
): void {
  switch (params.type) {
    case 'gradient-mesh':
      drawGradientMesh(renderCtx, params, progress)
      break
    case 'grid':
      drawGrid(renderCtx, params, progress)
      break
    case 'dot-wave':
      drawDotWave(renderCtx, params, progress)
      break
    case 'aurora':
      drawAurora(renderCtx, params, progress)
      break
    case 'particles':
      drawParticles(renderCtx, params, progress)
      break
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderBackgroundLoop(renderCtx, params as BackgroundLoopParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderBackgroundLoop(renderCtx, params as BackgroundLoopParams, renderCtx.progress)
}

const backgroundLoopTemplate: Template = {
  id: 'background-loop',
  name: 'Background Loop',
  category: 'Tambahan',
  description: 'Background loop: gradient mesh, grid, dot wave, aurora, particles - smooth looping, exportable',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'mesh', name: 'Gradient Mesh', params: { type: 'gradient-mesh', colors: [{ r: 0, g: 122, b: 255, a: 1 }, { r: 88, g: 86, b: 214, a: 1 }, { r: 255, g: 45, b: 85, a: 1 }] } },
    { id: 'grid', name: 'Grid', params: { type: 'grid', colors: [{ r: 0, g: 122, b: 255, a: 1 }], density: 40 } },
    { id: 'dots', name: 'Dot Wave', params: { type: 'dot-wave', colors: [{ r: 0, g: 122, b: 255, a: 1 }, { r: 88, g: 86, b: 214, a: 1 }], density: 60 } },
    { id: 'aurora', name: 'Aurora', params: { type: 'aurora', colors: [{ r: 0, g: 122, b: 255, a: 1 }, { r: 88, g: 86, b: 214, a: 1 }, { r: 255, g: 45, b: 85, a: 1 }], blur: 80 } },
    { id: 'particles', name: 'Particles', params: { type: 'particles', colors: [{ r: 0, g: 122, b: 255, a: 1 }, { r: 88, g: 86, b: 214, a: 1 }], density: 80 } },
  ],
}

export default backgroundLoopTemplate