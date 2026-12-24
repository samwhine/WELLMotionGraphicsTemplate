import type { Template, TemplateParams, TemplateAsset, RenderContext, Color } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface CameraParams extends TemplateParams {
  cameraType: 'dslr' | 'mirrorless' | 'film' | 'instant' | 'action' | 'vintage'
  cameraColor: 'black' | 'silver' | 'chrome' | 'red' | 'blue' | 'tan'
  screenContent: 'image' | 'video' | 'viewfinder' | 'menu' | 'gallery'
  imageUrl: string
  videoUrl: string
  lensType: 'prime' | 'zoom' | 'wide' | 'telephoto' | 'macro'
  showLens: boolean
  showViewfinder: boolean
  showFlash: boolean
  showStrap: boolean
  strapColor: 'black' | 'brown' | 'red' | 'blue' | 'pattern'
  rotationX: number
  rotationY: number
  rotationZ: number
  perspective: number
  shadowIntensity: number
  backgroundColor: Color
  backgroundType: 'color' | 'gradient' | 'image'
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'float' | 'spin' | 'shutter'
}

const cameraSpecs = {
  dslr: { bodyWidth: 300, bodyHeight: 200, gripWidth: 80, viewfinderWidth: 60, viewfinderHeight: 50, lensDiameter: 100, lensLength: 80 },
  mirrorless: { bodyWidth: 260, bodyHeight: 170, gripWidth: 60, viewfinderWidth: 50, viewfinderHeight: 40, lensDiameter: 80, lensLength: 60 },
  film: { bodyWidth: 280, bodyHeight: 180, gripWidth: 40, viewfinderWidth: 45, viewfinderHeight: 35, lensDiameter: 70, lensLength: 50 },
  instant: { bodyWidth: 240, bodyHeight: 260, gripWidth: 30, viewfinderWidth: 40, viewfinderHeight: 40, lensDiameter: 80, lensLength: 100 },
  action: { bodyWidth: 160, bodyHeight: 110, gripWidth: 20, viewfinderWidth: 30, viewfinderHeight: 20, lensDiameter: 50, lensLength: 30 },
  vintage: { bodyWidth: 250, bodyHeight: 160, gripWidth: 35, viewfinderWidth: 50, viewfinderHeight: 45, lensDiameter: 65, lensLength: 55 },
}

const cameraColors = {
  black: { r: 25, g: 25, b: 30, a: 1 },
  silver: { r: 190, g: 190, b: 200, a: 1 },
  chrome: { r: 220, g: 220, b: 225, a: 1 },
  red: { r: 180, g: 40, b: 40, a: 1 },
  blue: { r: 40, g: 80, b: 160, a: 1 },
  tan: { r: 180, g: 150, b: 110, a: 1 },
}

const schema = {
  cameraType: { key: 'cameraType', label: 'Tipe Kamera', type: 'select' as const, default: 'mirrorless', options: [
    { value: 'dslr', label: 'DSLR' },
    { value: 'mirrorless', label: 'Mirrorless' },
    { value: 'film', label: 'Film SLR' },
    { value: 'instant', label: 'Instant (Polaroid)' },
    { value: 'action', label: 'Action Cam' },
    { value: 'vintage', label: 'Vintage' },
  ], group: 'Device' },
  cameraColor: { key: 'cameraColor', label: 'Warna Body', type: 'select' as const, default: 'black', options: [
    { value: 'black', label: 'Hitam' },
    { value: 'silver', label: 'Silver' },
    { value: 'chrome', label: 'Chrome' },
    { value: 'red', label: 'Merah' },
    { value: 'blue', label: 'Biru' },
    { value: 'tan', label: 'Tan/Coklat' },
  ], group: 'Device' },
  screenContent: { key: 'screenContent', label: 'Konten Layar', type: 'select' as const, default: 'viewfinder', options: [
    { value: 'image', label: 'Gambar' },
    { value: 'video', label: 'Video' },
    { value: 'viewfinder', label: 'Viewfinder' },
    { value: 'menu', label: 'Menu Settings' },
    { value: 'gallery', label: 'Gallery' },
  ], group: 'Konten' },
  imageUrl: { key: 'imageUrl', label: 'URL Gambar', type: 'image' as const, default: '', group: 'Konten' },
  videoUrl: { key: 'videoUrl', label: 'URL Video', type: 'text' as const, default: '', group: 'Konten' },
  lensType: { key: 'lensType', label: 'Tipe Lensa', type: 'select' as const, default: 'prime', options: [
    { value: 'prime', label: 'Prime (Fixed)' },
    { value: 'zoom', label: 'Zoom' },
    { value: 'wide', label: 'Wide Angle' },
    { value: 'telephoto', label: 'Telephoto' },
    { value: 'macro', label: 'Macro' },
  ], group: 'Device' },
  showLens: { key: 'showLens', label: 'Tampilkan Lensa', type: 'boolean' as const, default: true, group: 'Device' },
  showViewfinder: { key: 'showViewfinder', label: 'Tampilkan Viewfinder', type: 'boolean' as const, default: true, group: 'Device' },
  showFlash: { key: 'showFlash', label: 'Tampilkan Flash', type: 'boolean' as const, default: true, group: 'Device' },
  showStrap: { key: 'showStrap', label: 'Tampilkan Strap', type: 'boolean' as const, default: false, group: 'Device' },
  strapColor: { key: 'strapColor', label: 'Warna Strap', type: 'select' as const, default: 'black', options: [
    { value: 'black', label: 'Hitam' },
    { value: 'brown', label: 'Coklat' },
    { value: 'red', label: 'Merah' },
    { value: 'blue', label: 'Biru' },
    { value: 'pattern', label: 'Pattern' },
  ], group: 'Device' },
  rotationX: { key: 'rotationX', label: 'Rotasi X', type: 'number' as const, default: -15, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y', type: 'number' as const, default: 20, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationZ: { key: 'rotationZ', label: 'Rotasi Z', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D Transform' },
  perspective: { key: 'perspective', label: 'Perspektif', type: 'number' as const, default: 800, min: 200, max: 2000, step: 50, group: '3D Transform' },
  shadowIntensity: { key: 'shadowIntensity', label: 'Intensitas Bayangan', type: 'number' as const, default: 0.4, min: 0, max: 1, step: 0.05, group: '3D Transform' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 240, g: 240, b: 245, a: 1 }, group: 'Background' },
  backgroundType: { key: 'backgroundType', label: 'Tipe Background', type: 'select' as const, default: 'color', options: [
    { value: 'color', label: 'Warna Solid' },
    { value: 'gradient', label: 'Gradient' },
    { value: 'image', label: 'Gambar' },
  ], group: 'Background' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'shutter', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'float', label: 'Mengambang' },
    { value: 'spin', label: 'Berputar' },
    { value: 'shutter', label: 'Shutter Click' },
  ], group: 'Animasi' },
}

const defaults: CameraParams = {
  ratio: '16:9',
  resolution: '1080p',
  fps: 30,
  duration: 4,
  background: { type: 'transparent' },
  seed: Date.now(),
  cameraType: 'mirrorless',
  cameraColor: 'black',
  screenContent: 'viewfinder',
  imageUrl: '',
  videoUrl: '',
  lensType: 'prime',
  showLens: true,
  showViewfinder: true,
  showFlash: true,
  showStrap: false,
  strapColor: 'black',
  rotationX: -15,
  rotationY: 20,
  rotationZ: 0,
  perspective: 800,
  shadowIntensity: 0.4,
  backgroundColor: { r: 240, g: 240, b: 245, a: 1 },
  backgroundType: 'color',
  animationPreset: 'shutter',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.3 },
  float: { type: 'spring' as const, duration: 2, bounce: 0.1 },
  spin: { type: 'easing' as const, easing: 'ease-in-out', duration: 3 },
  shutter: { type: 'spring' as const, duration: 0.3, bounce: 0.4 },
}

function getDuration(params: TemplateParams): number {
  const p = params as CameraParams
  return p.duration
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawCameraBody(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, spec: typeof cameraSpecs.dslr, color: Color, showLens: boolean, showViewfinder: boolean, showFlash: boolean) {
  const bodyColor = colorToString(color)
  const bodyX = x
  const bodyY = y + spec.gripWidth // Adjust for grip
  const bodyWidth = spec.bodyWidth
  const bodyHeight = spec.bodyHeight
  
  // Main body
  drawRoundedRect(ctx, bodyX, bodyY, bodyWidth, bodyHeight, 12)
  ctx.fillStyle = bodyColor
  ctx.fill()
  
  // Grip
  const gripX = bodyX
  const gripY = bodyY + bodyHeight - spec.gripWidth
  const gripWidth = spec.gripWidth
  const gripHeight = spec.gripWidth
  drawRoundedRect(ctx, gripX, gripY, gripWidth, gripHeight, 12)
  ctx.fillStyle = bodyColor
  ctx.fill()
  
  // Lens mount area
  if (showLens) {
    const lensCenterX = bodyX + bodyWidth / 2
    const lensCenterY = bodyY + bodyHeight / 2 - 20
    
    // Lens barrel
    ctx.fillStyle = colorToString({ ...color, a: 0.9 })
    ctx.beginPath()
    ctx.arc(lensCenterX, lensCenterY, spec.lensDiameter / 2, 0, Math.PI * 2)
    ctx.fill()
    
    // Lens glass
    const glassDiameter = spec.lensDiameter * 0.8
    const gradient = ctx.createRadialGradient(
      lensCenterX, lensCenterY, 0,
      lensCenterX, lensCenterY, glassDiameter / 2
    )
    gradient.addColorStop(0, 'rgba(30, 50, 80, 0.9)')
    gradient.addColorStop(0.5, 'rgba(20, 30, 50, 0.95)')
    gradient.addColorStop(1, 'rgba(10, 15, 25, 1)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(lensCenterX, lensCenterY, glassDiameter / 2, 0, Math.PI * 2)
    ctx.fill()
    
    // Lens reflection
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.beginPath()
    ctx.arc(lensCenterX - glassDiameter / 6, lensCenterY - glassDiameter / 6, glassDiameter / 8, 0, Math.PI * 2)
    ctx.fill()
    
    // Lens details
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(lensCenterX, lensCenterY, glassDiameter / 2 - 4, 0, Math.PI * 2)
    ctx.stroke()
    
    // Lens label
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = '10px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('50mm f/1.8', lensCenterX, lensCenterY + spec.lensDiameter / 2 + 15)
  }
  
  // Viewfinder
  if (showViewfinder) {
    const vfX = bodyX + bodyWidth - spec.viewfinderWidth - 10
    const vfY = bodyY + 10
    drawRoundedRect(ctx, vfX, vfY, spec.viewfinderWidth, spec.viewfinderHeight, 6)
    ctx.fillStyle = '#000'
    ctx.fill()
    
    // Viewfinder glass
    ctx.fillStyle = 'rgba(0, 50, 20, 0.6)'
    drawRoundedRect(ctx, vfX + 2, vfY + 2, spec.viewfinderWidth - 4, spec.viewfinderHeight - 4, 4)
    ctx.fill()
    
    // Focus points
    ctx.strokeStyle = 'rgba(255,0,0,0.8)'
    ctx.lineWidth = 1
    const focusX = vfX + spec.viewfinderWidth / 2
    const focusY = vfY + spec.viewfinderHeight / 2
    ctx.beginPath()
    ctx.moveTo(focusX - 8, focusY)
    ctx.lineTo(focusX + 8, focusY)
    ctx.moveTo(focusX, focusY - 8)
    ctx.lineTo(focusX, focusY + 8)
    ctx.stroke()
  }
  
  // Flash
  if (showFlash) {
    const flashWidth = 50
    const flashHeight = 20
    const flashX = bodyX + 10
    const flashY = bodyY - flashHeight - 5
    drawRoundedRect(ctx, flashX, flashY, flashWidth, flashHeight, 4)
    ctx.fillStyle = '#fff'
    ctx.fill()
    
    // Flash icon
    ctx.fillStyle = '#ffcc00'
    ctx.font = '14px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('⚡', flashX + flashWidth / 2, flashY + flashHeight / 2)
  }
  
  // Hot shoe
  const shoeX = bodyX + bodyWidth / 2 - 20
  const shoeY = bodyY - 8
  ctx.fillStyle = colorToString({ ...color, a: 0.8 })
  ctx.fillRect(shoeX, shoeY, 40, 8)
  
  // Mode dial (DSLR)
  if (spec === cameraSpecs.dslr) {
    const dialX = bodyX + 10
    const dialY = bodyY - 35
    ctx.fillStyle = colorToString({ ...color, a: 0.9 })
    ctx.beginPath()
    ctx.arc(dialX + 25, dialY + 25, 25, 0, Math.PI * 2)
    ctx.fill()
    
    // Dial markings
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'
    ctx.lineWidth = 1
    const modes = ['P', 'A', 'S', 'M', '📷', '🎥', 'SCN', 'AUTO']
    modes.forEach((mode, i) => {
      const angle = (i / modes.length) * Math.PI * 2 - Math.PI / 2
      const markX = dialX + 25 + Math.cos(angle) * 20
      const markY = dialY + 25 + Math.sin(angle) * 20
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.font = '8px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(mode, markX, markY)
    })
  }
}

function drawViewfinderContent(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, params: CameraParams) {
  // Semi-transparent overlay
  ctx.fillStyle = 'rgba(0,0,0,0.7)'
  ctx.fillRect(x, y, width, height)
  
  // Framing grid
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 1
  ctx.setLineDash([10, 10])
  for (let i = 1; i < 3; i++) {
    const gx = x + width / 3 * i
    ctx.beginPath()
    ctx.moveTo(gx, y)
    ctx.lineTo(gx, y + height)
    ctx.stroke()
    const gy = y + height / 3 * i
    ctx.beginPath()
    ctx.moveTo(x, gy)
    ctx.lineTo(x + width, gy)
    ctx.stroke()
  }
  ctx.setLineDash([])
  
  // Focus box
  const boxSize = Math.min(width, height) * 0.15
  const boxX = x + width / 2 - boxSize / 2
  const boxY = y + height / 2 - boxSize / 2
  ctx.strokeStyle = '#00ff00'
  ctx.lineWidth = 2
  ctx.strokeRect(boxX, boxY, boxSize, boxSize)
  
  // Corner brackets
  const bracketSize = 20
  ctx.strokeStyle = '#00ff00'
  ctx.lineWidth = 3
  // Top-left
  ctx.beginPath()
  ctx.moveTo(boxX, boxY + bracketSize)
  ctx.lineTo(boxX, boxY)
  ctx.lineTo(boxX + bracketSize, boxY)
  ctx.stroke()
  // Top-right
  ctx.beginPath()
  ctx.moveTo(boxX + boxSize - bracketSize, boxY)
  ctx.lineTo(boxX + boxSize, boxY)
  ctx.lineTo(boxX + boxSize, boxY + bracketSize)
  ctx.stroke()
  // Bottom-left
  ctx.beginPath()
  ctx.moveTo(boxX, boxY + boxSize - bracketSize)
  ctx.lineTo(boxX, boxY + boxSize)
  ctx.lineTo(boxX + bracketSize, boxY + boxSize)
  ctx.stroke()
  // Bottom-right
  ctx.beginPath()
  ctx.moveTo(boxX + boxSize - bracketSize, boxY + boxSize)
  ctx.lineTo(boxX + boxSize, boxY + boxSize)
  ctx.lineTo(boxX + boxSize, boxY + boxSize - bracketSize)
  ctx.stroke()
  
  // Settings overlay
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.font = '11px monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const settings = [
    '50mm  f/1.8',
    '1/125s  ISO 100',
    'AWB  RAW+JPG',
    'AF-S  [●]',
  ]
  settings.forEach((s, i) => {
    ctx.fillText(s, x + 10, y + 10 + i * 18)
  })
  
  // Battery indicator
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1
  ctx.strokeRect(x + width - 50, y + 10, 40, 18)
  ctx.fillRect(x + width - 48, y + 12, 36 * 0.8, 14)
}

function drawMenuScreen(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(x, y, width, height)
  
  const menuItems = [
    { category: 'SHOOTING', items: ['Image Quality: RAW', 'Image Size: L', 'Aspect Ratio: 3:2', 'ISO Auto: 100-6400'] },
    { category: 'AF/MF', items: ['AF Mode: AF-S', 'AF Area: Single', 'Face/Eye Detect: On', 'MF Assist: On'] },
    { category: 'EXPOSURE', items: ['Metering: Multi', 'Exposure Comp: 0.0', 'Auto ISO: On', 'Shutter Type: Mechanical'] },
    { category: 'SETUP', items: ['Date/Time', 'Language: English', 'Display Brightness', 'USB Connection'] },
  ]
  
  let currentY = y + 30
  ctx.font = '14px -apple-system, BlinkMacSystemFont'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  
  menuItems.forEach(category => {
    ctx.fillStyle = '#ffcc00'
    ctx.fillText(category.category, x + 30, currentY)
    currentY += 24
    
    ctx.fillStyle = '#fff'
    ctx.font = '13px -apple-system, BlinkMacSystemFont'
    category.items.forEach(item => {
      ctx.fillText('  ' + item, x + 30, currentY)
      currentY += 22
    })
    currentY += 10
  })
  
  // Selection indicator
  ctx.fillStyle = 'rgba(255,204,0,0.3)'
  ctx.fillRect(x + 25, y + 55, width - 50, 22)
}

function drawGalleryScreen(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(x, y, width, height)
  
  // Photo grid
  const thumbSize = 80
  const gap = 8
  const cols = 3
  const rows = 3
  const startX = x + (width - (cols * thumbSize + (cols - 1) * gap)) / 2
  const startY = y + 40
  
  const photos = ['🏞️', '🌅', '🏙️', '🌲', '🌊', '🌸', '🍂', '❄️', '🌙']
  
  photos.forEach((photo, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const px = startX + col * (thumbSize + gap)
    const py = startY + row * (thumbSize + gap)
    
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(px, py, thumbSize, thumbSize)
    
    ctx.font = '40px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(photo, px + thumbSize / 2, py + thumbSize / 2)
    
    // Selection border on first
    if (i === 0) {
      ctx.strokeStyle = '#007AFF'
      ctx.lineWidth = 3
      ctx.strokeRect(px - 2, py - 2, thumbSize + 4, thumbSize + 4)
    }
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as CameraParams
  const { ctx, width, height } = renderCtx
  
  const spec = cameraSpecs[p.cameraType]
  const scale = Math.min(width / (spec.bodyWidth + spec.gripWidth), height / (spec.bodyHeight + spec.gripWidth)) * 0.8
  const centerX = width / 2
  const centerY = height / 2
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(scale, scale)
  ctx.translate(-centerX, -centerY)
  
  const bodyX = centerX - (spec.bodyWidth + spec.gripWidth) / 2
  const bodyY = centerY - (spec.bodyHeight + spec.gripWidth) / 2
  
  drawCameraBody(ctx, bodyX, bodyY, spec, cameraColors[p.cameraColor], p.showLens, p.showViewfinder, p.showFlash)
  
  ctx.restore()
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as CameraParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: p.backgroundType, color: p.backgroundColor }, width, height)
  
  const spec = cameraSpecs[p.cameraType]
  const scale = Math.min(width / (spec.bodyWidth + spec.gripWidth), height / (spec.bodyHeight + spec.gripWidth)) * 0.85
  const centerX = width / 2
  const centerY = height / 2
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  
  if (p.animationPreset === 'shutter') {
    // Shutter animation - quick scale down/up
    const shutterProgress = Math.sin(progress * Math.PI * 4) * 0.05 * (1 - progress)
    ctx.scale(1 + shutterProgress, 1 - shutterProgress * 0.5)
  } else {
    if (p.rotationX !== 0 || p.rotationY !== 0 || p.rotationZ !== 0) {
      const scale3d = p.perspective / (p.perspective + spec.bodyHeight / 2 * Math.sin(p.rotationX * Math.PI / 180))
      ctx.scale(scale3d * easedProgress, scale3d * easedProgress)
    } else {
      ctx.scale(easedProgress, easedProgress)
    }
  }
  
  if (p.rotationZ !== 0) {
    ctx.rotate(p.rotationZ * Math.PI / 180 * easedProgress)
  }
  
  ctx.translate(-centerX, -centerY)
  
  const bodyX = centerX - (spec.bodyWidth + spec.gripWidth) / 2
  const bodyY = centerY - (spec.bodyHeight + spec.gripWidth) / 2
  
  if (p.shadowIntensity > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, ${p.shadowIntensity})`
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 30 * easedProgress
    ctx.shadowBlur = 50 * easedProgress
  }
  
  drawCameraBody(ctx, bodyX, bodyY, spec, cameraColors[p.cameraColor], p.showLens, p.showViewfinder, p.showFlash)
  
  // Screen content
  const screenX = bodyX + (spec.bodyWidth - spec.viewfinderWidth) / 2
  const screenY = bodyY + 10 + spec.viewfinderHeight + 10
  const screenWidth = spec.viewfinderWidth
  const screenHeight = spec.bodyHeight - spec.viewfinderHeight - 40
  
  if (p.screenContent === 'viewfinder') {
    drawViewfinderContent(ctx, screenX, screenY, screenWidth, screenHeight, p)
  } else if (p.screenContent === 'menu') {
    drawMenuScreen(ctx, screenX, screenY, screenWidth, screenHeight)
  } else if (p.screenContent === 'gallery') {
    drawGalleryScreen(ctx, screenX, screenY, screenWidth, screenHeight)
  }
  
  ctx.restore()
}

const CameraTemplate: Template = {
  id: 'device-camera',
  name: 'Camera Mockup',
  category: 'Device',
  description: 'Mockup kamera DSLR/Mirrorless/Film/Instant/Action dengan viewfinder, menu, gallery, dan shutter animation',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'mirrorless', name: 'Mirrorless', params: { cameraType: 'mirrorless', cameraColor: 'black', screenContent: 'viewfinder', rotationX: -10, rotationY: 15, animationPreset: 'float' } },
    { id: 'dslr', name: 'DSLR', params: { cameraType: 'dslr', cameraColor: 'black', screenContent: 'viewfinder', rotationX: -15, rotationY: 20, animationPreset: 'float' } },
    { id: 'film', name: 'Film SLR', params: { cameraType: 'film', cameraColor: 'chrome', screenContent: 'viewfinder', rotationX: -10, rotationY: 10, animationPreset: 'float' } },
    { id: 'instant', name: 'Instant Cam', params: { cameraType: 'instant', cameraColor: 'tan', screenContent: 'image', rotationX: -5, rotationY: 5, animationPreset: 'bouncy' } },
    { id: 'action', name: 'Action Cam', params: { cameraType: 'action', cameraColor: 'black', screenContent: 'viewfinder', rotationX: 0, rotationY: 0, animationPreset: 'shutter' } },
    { id: 'vintage', name: 'Vintage', params: { cameraType: 'vintage', cameraColor: 'chrome', screenContent: 'viewfinder', rotationX: -10, rotationY: 10, animationPreset: 'float' } },
    { id: 'product', name: 'Product Shot', params: { cameraType: 'mirrorless', cameraColor: 'silver', screenContent: 'image', rotationX: 0, rotationY: 0, rotationZ: 0, animationPreset: 'firm' } },
  ],
}

export default CameraTemplate