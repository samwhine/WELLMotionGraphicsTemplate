import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Rect } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface MockupParams extends TemplateParams {
  type: 'phone' | 'laptop' | 'browser' | 'card-3d'
  screenContent: string
  deviceColor: Color
  screenColor: Color
  backgroundColor: Color
  shadowColor: Color
  showReflection: boolean
  rotationX: number
  rotationY: number
  rotationZ: number
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear'
  autoRotate: boolean
  autoRotateSpeed: number
  padding: number
}

const schema = {
  type: { key: 'type', label: 'Tipe Mockup', type: 'select' as const, default: 'phone', options: [
    { value: 'phone', label: 'Phone' },
    { value: 'laptop', label: 'Laptop' },
    { value: 'browser', label: 'Browser Window' },
    { value: 'card-3d', label: '3D Card' },
  ], group: 'Konten' },
  screenContent: { key: 'screenContent', label: 'Konten Layar (emoji/URL)', type: 'text' as const, default: '🖼️', group: 'Konten' },
  deviceColor: { key: 'deviceColor', label: 'Warna Device', type: 'color' as const, default: { r: 30, g: 30, b: 30, a: 1 }, group: 'Gaya' },
  screenColor: { key: 'screenColor', label: 'Warna Layar', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 245, g: 245, b: 245, a: 1 }, group: 'Gaya' },
  shadowColor: { key: 'shadowColor', label: 'Warna Bayangan', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0.3 }, group: 'Gaya' },
  showReflection: { key: 'showReflection', label: 'Tampilkan Refleksi', type: 'boolean' as const, default: false, group: 'Tampilan' },
  rotationX: { key: 'rotationX', label: 'Rotasi X (derajat)', type: 'number' as const, default: -15, min: -45, max: 45, step: 1, group: 'Animasi' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y (derajat)', type: 'number' as const, default: 20, min: -45, max: 45, step: 1, group: 'Animasi' },
  rotationZ: { key: 'rotationZ', label: 'Rotasi Z (derajat)', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: 'Animasi' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'linear', label: 'Linear' },
  ], group: 'Animasi' },
  autoRotate: { key: 'autoRotate', label: 'Auto Rotate', type: 'boolean' as const, default: true, group: 'Animasi' },
  autoRotateSpeed: { key: 'autoRotateSpeed', label: 'Kecepatan Auto Rotate', type: 'number' as const, default: 0.2, min: 0.05, max: 1, step: 0.05, group: 'Animasi' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 60, min: 20, max: 150, step: 10, group: 'Layout' },
}

const defaults = {
  type: 'phone',
  screenContent: '🖼️',
  deviceColor: { r: 30, g: 30, b: 30, a: 1 },
  screenColor: { r: 255, g: 255, b: 255, a: 1 },
  backgroundColor: { r: 245, g: 245, b: 245, a: 1 },
  shadowColor: { r: 0, g: 0, b: 0, a: 0.3 },
  showReflection: false,
  rotationX: -15,
  rotationY: 20,
  rotationZ: 0,
  animationPreset: 'gentle',
  autoRotate: true,
  autoRotateSpeed: 0.2,
  padding: 60,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.25 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  return 15
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawPhone(renderCtx: RenderContext, params: MockupParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { deviceColor, screenColor, shadowColor, backgroundColor, rotationX, rotationY, rotationZ, showReflection } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const phoneWidth = 280
  const phoneHeight = 580
  const cornerRadius = 40
  const screenPadding = 16
  const notchHeight = 30
  const notchWidth = 160
  
  const centerX = width / 2
  const centerY = height / 2
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  ctx.rotate((params.autoRotate ? renderCtx.time * params.autoRotateSpeed : 0) + params.rotationZ * Math.PI / 180)
  ctx.translate(-centerX, -centerY)
  
  const phoneX = centerX - phoneWidth / 2
  const phoneY = centerY - phoneHeight / 2
  
  ctx.shadowColor = colorToString(params.shadowColor)
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 20
  ctx.shadowBlur = 40
  
  drawRoundedRect(ctx, phoneX, phoneY, phoneWidth, phoneHeight, cornerRadius)
  ctx.fillStyle = colorToString(deviceColor)
  ctx.fill()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const screenX = phoneX + screenPadding
  const screenY = phoneY + screenPadding + notchHeight
  const screenWidth = phoneWidth - screenPadding * 2
  const screenHeight = phoneHeight - screenPadding * 2 - notchHeight - 8
  
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, cornerRadius - 8)
  ctx.fillStyle = colorToString(screenColor)
  ctx.fill()
  
  ctx.save()
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, cornerRadius - 8)
  ctx.clip()
  
  if (params.screenContent.startsWith('🖼️') || params.screenContent.length === 1) {
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight)
    ctx.font = `${Math.min(screenWidth, screenHeight) * 0.3}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(params.screenContent, screenX + screenWidth / 2, screenY + screenHeight / 2)
  }
  
  ctx.restore()
  
  if (params.showReflection) {
    const reflectY = phoneY + phoneHeight + 8
    const reflectHeight = phoneHeight * 0.4
    
    ctx.save()
    ctx.globalAlpha = 0.2
    ctx.translate(phoneX, reflectY)
    ctx.scale(1, -1)
    ctx.translate(-phoneX, -reflectY)
    
    drawRoundedRect(ctx, phoneX, reflectY, phoneWidth, reflectHeight, cornerRadius)
    ctx.clip()
    
    const gradient = ctx.createLinearGradient(0, reflectY, 0, reflectY + reflectHeight)
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(1, 'rgba(0,0,0,0.3)')
    ctx.fillStyle = gradient
    ctx.fillRect(phoneX, reflectY, phoneWidth, reflectHeight)
    
    ctx.restore()
  }
  
  ctx.restore()
}

function drawLaptop(renderCtx: RenderContext, params: MockupParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { deviceColor, screenColor, shadowColor, backgroundColor, rotationX, rotationY, rotationZ, showReflection } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const laptopWidth = 600
  const laptopHeight = 380
  const screenPadding = 12
  const baseHeight = 20
  const cornerRadius = 8
  
  const centerX = width / 2
  const centerY = height / 2
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  ctx.rotate((params.autoRotate ? renderCtx.time * params.autoRotateSpeed : 0) + params.rotationZ * Math.PI / 180)
  ctx.translate(-centerX, -centerY)
  
  const laptopX = centerX - laptopWidth / 2
  const laptopY = centerY - laptopHeight / 2
  
  ctx.shadowColor = colorToString(params.shadowColor)
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 30
  ctx.shadowBlur = 60
  
  drawRoundedRect(ctx, laptopX, laptopY + baseHeight, laptopWidth, laptopHeight - baseHeight, cornerRadius)
  ctx.fillStyle = colorToString(deviceColor)
  ctx.fill()
  
  const baseY = laptopY + laptopHeight - baseHeight
  drawRoundedRect(ctx, laptopX + 40, baseY, laptopWidth - 80, baseHeight, baseHeight / 2)
  ctx.fillStyle = colorToString(deviceColor)
  ctx.fill()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const screenX = laptopX + screenPadding
  const screenY = laptopY + baseHeight + screenPadding
  const screenWidth = laptopWidth - screenPadding * 2
  const screenHeight = laptopHeight - baseHeight - screenPadding * 2
  
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, cornerRadius - 4)
  ctx.fillStyle = colorToString(screenColor)
  ctx.fill()
  
  ctx.save()
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, cornerRadius - 4)
  ctx.clip()
  
  if (params.screenContent.startsWith('🖼️') || params.screenContent.length === 1) {
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight)
    ctx.font = `${Math.min(screenWidth, screenHeight) * 0.25}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(params.screenContent, screenX + screenWidth / 2, screenY + screenHeight / 2)
  }
  
  ctx.restore()
  
  if (params.showReflection) {
    const reflectY = laptopY + laptopHeight + 12
    const reflectHeight = laptopHeight * 0.3
    
    ctx.save()
    ctx.globalAlpha = 0.15
    ctx.translate(laptopX, reflectY)
    ctx.scale(1, -1)
    ctx.translate(-laptopX, -reflectY)
    
    drawRoundedRect(ctx, laptopX, reflectY, laptopWidth, reflectHeight, cornerRadius)
    ctx.clip()
    
    const gradient = ctx.createLinearGradient(0, reflectY, 0, reflectY + reflectHeight)
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(1, 'rgba(0,0,0,0.3)')
    ctx.fillStyle = gradient
    ctx.fillRect(laptopX, reflectY, laptopWidth, reflectHeight)
    
    ctx.restore()
  }
  
  ctx.restore()
}

function drawBrowser(renderCtx: RenderContext, params: MockupParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { deviceColor, screenColor, shadowColor, backgroundColor } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const browserWidth = 700
  const browserHeight = 480
  const chromeHeight = 48
  const cornerRadius = 10
  const trafficLightSize = 12
  const trafficLightGap = 8
  
  const centerX = width / 2
  const centerY = height / 2
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  ctx.translate(-centerX, -centerY)
  
  const browserX = centerX - browserWidth / 2
  const browserY = centerY - browserHeight / 2
  
  ctx.shadowColor = colorToString(params.shadowColor)
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 20
  ctx.shadowBlur = 40
  
  drawRoundedRect(ctx, browserX, browserY, browserWidth, browserHeight, cornerRadius)
  ctx.fillStyle = colorToString(deviceColor)
  ctx.fill()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const chromeY = browserY
  drawRoundedRect(ctx, browserX, chromeY, browserWidth, chromeHeight, cornerRadius)
  ctx.fillStyle = colorToString(deviceColor)
  ctx.fill()
  
  const lightX = browserX + 16
  const lightY = chromeY + (chromeHeight - trafficLightSize) / 2
  const colors = ['#ff5f57', '#febc2e', '#28ca42']
  
  colors.forEach((color, i) => {
    ctx.beginPath()
    ctx.arc(lightX + i * (trafficLightSize + trafficLightGap), lightY + trafficLightSize / 2, trafficLightSize / 2, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  })
  
  const urlBarX = lightX + 3 * (trafficLightSize + trafficLightGap) + 16
  const urlBarWidth = browserWidth - (urlBarX - browserX) - 32
  const urlBarY = chromeY + (chromeHeight - 28) / 2
  drawRoundedRect(ctx, urlBarX, urlBarY, urlBarWidth, 28, 14)
  ctx.fillStyle = '#333'
  ctx.fill()
  
  const screenX = browserX
  const screenY = browserY + chromeHeight
  const screenWidth = browserWidth
  const screenHeight = browserHeight - chromeHeight
  
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, 0)
  ctx.fillStyle = colorToString(screenColor)
  ctx.fill()
  
  ctx.save()
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, 0)
  ctx.clip()
  
  if (params.screenContent.startsWith('🖼️') || params.screenContent.length === 1) {
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight)
    ctx.font = `${Math.min(screenWidth, screenHeight) * 0.2}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(params.screenContent, screenX + screenWidth / 2, screenY + screenHeight / 2)
  }
  
  ctx.restore()
  
  ctx.restore()
}

function draw3DCard(renderCtx: RenderContext, params: MockupParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { deviceColor, screenColor, shadowColor, backgroundColor, rotationX, rotationY, rotationZ } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const cardWidth = 400
  const cardHeight = 250
  const cornerRadius = 20
  const depth = 20
  
  const centerX = width / 2
  const centerY = height / 2
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedProgress, easedProgress)
  // Simulate 3D rotation with 2D transforms
  const rotX = (params.autoRotate ? renderCtx.time * params.autoRotateSpeed : 0) + params.rotationX * Math.PI / 180
  const rotY = params.autoRotate ? renderCtx.time * params.autoRotateSpeed * 0.5 : 0 + params.rotationY * Math.PI / 180
  const rotZ = params.rotationZ * Math.PI / 180
  // Apply 3D-like effect using scale and skew
  ctx.scale(Math.cos(rotY), Math.cos(rotX))
  ctx.rotate(rotZ)
  ctx.translate(-centerX, -centerY)
  
  const cardX = centerX - cardWidth / 2
  const cardY = centerY - cardHeight / 2
  
  ctx.shadowColor = colorToString(params.shadowColor)
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 30
  ctx.shadowBlur = 60
  
  drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, cornerRadius)
  ctx.fillStyle = colorToString(deviceColor)
  ctx.fill()
  
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
  
  const screenX = cardX + 20
  const screenY = cardY + 20
  const screenWidth = cardWidth - 40
  const screenHeight = cardHeight - 40
  
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, cornerRadius - 8)
  ctx.fillStyle = colorToString(screenColor)
  ctx.fill()
  
  ctx.save()
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, cornerRadius - 8)
  ctx.clip()
  
  if (params.screenContent.startsWith('🖼️') || params.screenContent.length === 1) {
    ctx.fillStyle = '#f0f0f0'
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight)
    ctx.font = `${Math.min(screenWidth, screenHeight) * 0.25}px "Noto Color Emoji"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(params.screenContent, screenX + screenWidth / 2, screenY + screenHeight / 2)
  }
  
  ctx.restore()
  
  ctx.restore()
}

function renderMockup(
  renderCtx: RenderContext,
  params: MockupParams,
  progress: number
): void {
  switch (params.type) {
    case 'phone':
      drawPhone(renderCtx, params, progress)
      break
    case 'laptop':
      drawLaptop(renderCtx, params, progress)
      break
    case 'browser':
      drawBrowser(renderCtx, params, progress)
      break
    case 'card-3d':
      draw3DCard(renderCtx, params, progress)
      break
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderMockup(renderCtx, params as MockupParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderMockup(renderCtx, params as MockupParams, renderCtx.progress)
}

const mockupTemplate: Template = {
  id: 'mockup',
  name: 'Mockup',
  category: 'Tambahan',
  description: 'Mockup device: phone, laptop, browser window, 3D card dengan screen content, auto-rotate, reflection',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'phone', name: 'Phone', params: { type: 'phone', screenContent: '📱' } },
    { id: 'laptop', name: 'Laptop', params: { type: 'laptop', screenContent: '💻' } },
    { id: 'browser', name: 'Browser', params: { type: 'browser', screenContent: '🌐' } },
    { id: 'card3d', name: '3D Card', params: { type: 'card-3d', screenContent: '🃏' } },
  ],
}

export default mockupTemplate