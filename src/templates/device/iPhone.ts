import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Transform } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface iPhoneParams extends TemplateParams {
  deviceModel: 'iphone-15-pro' | 'iphone-15' | 'iphone-14-pro' | 'iphone-13-pro'
  deviceColor: 'black' | 'white' | 'blue' | 'purple' | 'green' | 'yellow' | 'red' | 'titanium'
  screenContent: 'image' | 'video' | 'app' | 'home' | 'lock'
  imageUrl: string
  videoUrl: string
  appName: string
  appIcon: string
  showDynamicIsland: boolean
  showNotch: boolean
  wallpaperUrl: string
  time: string
  date: string
  batteryPercent: number
  showBattery: boolean
  signalStrength: number
  wifiStrength: number
  carrierName: string
  rotationX: number
  rotationY: number
  rotationZ: number
  perspective: number
  shadowIntensity: number
  backgroundColor: Color
  backgroundType: 'color' | 'gradient' | 'image'
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'float' | 'spin'
}

const deviceColors: Record<string, Color> = {
  black: { r: 20, g: 20, b: 22, a: 1 },
  white: { r: 247, g: 247, b: 245, a: 1 },
  blue: { r: 60, g: 110, b: 180, a: 1 },
  purple: { r: 130, g: 90, b: 200, a: 1 },
  green: { r: 70, g: 160, b: 110, a: 1 },
  yellow: { r: 240, g: 200, b: 60, a: 1 },
  red: { r: 200, g: 60, b: 60, a: 1 },
  titanium: { r: 130, g: 135, b: 140, a: 1 },
}

const schema = {
  deviceModel: { key: 'deviceModel', label: 'Model iPhone', type: 'select' as const, default: 'iphone-15-pro', options: [
    { value: 'iphone-15-pro', label: 'iPhone 15 Pro' },
    { value: 'iphone-15', label: 'iPhone 15' },
    { value: 'iphone-14-pro', label: 'iPhone 14 Pro' },
    { value: 'iphone-13-pro', label: 'iPhone 13 Pro' },
  ], group: 'Device' },
  deviceColor: { key: 'deviceColor', label: 'Warna Device', type: 'select' as const, default: 'titanium', options: [
    { value: 'black', label: 'Black' },
    { value: 'white', label: 'White' },
    { value: 'blue', label: 'Blue' },
    { value: 'purple', label: 'Purple' },
    { value: 'green', label: 'Green' },
    { value: 'yellow', label: 'Yellow' },
    { value: 'red', label: 'Red' },
    { value: 'titanium', label: 'Titanium' },
  ], group: 'Device' },
  screenContent: { key: 'screenContent', label: 'Konten Layar', type: 'select' as const, default: 'image', options: [
    { value: 'image', label: 'Gambar' },
    { value: 'video', label: 'Video' },
    { value: 'app', label: 'App Mockup' },
    { value: 'home', label: 'Home Screen' },
    { value: 'lock', label: 'Lock Screen' },
  ], group: 'Konten' },
  imageUrl: { key: 'imageUrl', label: 'URL Gambar', type: 'image' as const, default: '', group: 'Konten' },
  videoUrl: { key: 'videoUrl', label: 'URL Video', type: 'text' as const, default: '', group: 'Konten' },
  appName: { key: 'appName', label: 'Nama App', type: 'text' as const, default: 'My App', group: 'Konten' },
  appIcon: { key: 'appIcon', label: 'Ikon App (emoji)', type: 'text' as const, default: '📱', group: 'Konten' },
  showDynamicIsland: { key: 'showDynamicIsland', label: 'Tampilkan Dynamic Island', type: 'boolean' as const, default: true, group: 'Device' },
  showNotch: { key: 'showNotch', label: 'Tampilkan Notch', type: 'boolean' as const, default: true, group: 'Device' },
  wallpaperUrl: { key: 'wallpaperUrl', label: 'URL Wallpaper', type: 'image' as const, default: '', group: 'Konten' },
  time: { key: 'time', label: 'Waktu', type: 'text' as const, default: '9:41', group: 'Lock Screen' },
  date: { key: 'date', label: 'Tanggal', type: 'text' as const, default: 'Senin, 23 Desember', group: 'Lock Screen' },
  batteryPercent: { key: 'batteryPercent', label: 'Battery %', type: 'number' as const, default: 80, min: 0, max: 100, step: 1, group: 'Status Bar' },
  showBattery: { key: 'showBattery', label: 'Tampilkan Battery', type: 'boolean' as const, default: true, group: 'Status Bar' },
  signalStrength: { key: 'signalStrength', label: 'Sinyal (0-4)', type: 'number' as const, default: 4, min: 0, max: 4, step: 1, group: 'Status Bar' },
  wifiStrength: { key: 'wifiStrength', label: 'WiFi (0-3)', type: 'number' as const, default: 3, min: 0, max: 3, step: 1, group: 'Status Bar' },
  carrierName: { key: 'carrierName', label: 'Nama Carrier', type: 'text' as const, default: 'Telkomsel', group: 'Status Bar' },
  rotationX: { key: 'rotationX', label: 'Rotasi X', type: 'number' as const, default: -15, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y', type: 'number' as const, default: 15, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationZ: { key: 'rotationZ', label: 'Rotasi Z', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D Transform' },
  perspective: { key: 'perspective', label: 'Perspektif', type: 'number' as const, default: 800, min: 200, max: 2000, step: 50, group: '3D Transform' },
  shadowIntensity: { key: 'shadowIntensity', label: 'Intensitas Bayangan', type: 'number' as const, default: 0.3, min: 0, max: 1, step: 0.05, group: '3D Transform' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 240, g: 240, b: 245, a: 1 }, group: 'Background' },
  backgroundType: { key: 'backgroundType', label: 'Tipe Background', type: 'select' as const, default: 'color', options: [
    { value: 'color', label: 'Warna Solid' },
    { value: 'gradient', label: 'Gradient' },
    { value: 'image', label: 'Gambar' },
  ], group: 'Background' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'float', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'float', label: 'Mengambang' },
    { value: 'spin', label: 'Berputar' },
  ], group: 'Animasi' },
}

const defaults: iPhoneParams = {
  ratio: '9:16',
  resolution: '1080p',
  fps: 30,
  duration: 5,
  background: { type: 'transparent' },
  seed: Date.now(),
  deviceModel: 'iphone-15-pro',
  deviceColor: 'titanium',
  screenContent: 'image',
  imageUrl: '',
  videoUrl: '',
  appName: 'My App',
  appIcon: '📱',
  showDynamicIsland: true,
  showNotch: true,
  wallpaperUrl: '',
  time: '9:41',
  date: 'Senin, 23 Desember',
  batteryPercent: 80,
  showBattery: true,
  signalStrength: 4,
  wifiStrength: 3,
  carrierName: 'Telkomsel',
  rotationX: -15,
  rotationY: 15,
  rotationZ: 0,
  perspective: 800,
  shadowIntensity: 0.3,
  backgroundColor: { r: 240, g: 240, b: 245, a: 1 },
  backgroundType: 'color',
  animationPreset: 'float',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.3 },
  float: { type: 'spring' as const, duration: 2, bounce: 0.1 },
  spin: { type: 'easing' as const, easing: 'ease-in-out', duration: 3 },
}

function getDuration(params: TemplateParams): number {
  const p = params as iPhoneParams
  return p.duration
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawiPhoneFrame(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: Color, showNotch: boolean, showDynamicIsland: boolean, cornerRadius: number = 40) {
  const bodyColor = colorToString(color)
  
  // Phone body
  drawRoundedRect(ctx, x, y, width, height, cornerRadius)
  ctx.fillStyle = bodyColor
  ctx.fill()
  
  // Shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 20
  ctx.shadowBlur = 40
  ctx.fill()
  ctx.shadowColor = 'transparent'
  
  // Screen area
  const screenPadding = 4
  const screenX = x + screenPadding
  const screenY = y + screenPadding
  const screenWidth = width - screenPadding * 2
  const screenHeight = height - screenPadding * 2
  const screenRadius = cornerRadius - screenPadding
  
  ctx.fillStyle = '#000'
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, screenRadius)
  ctx.fill()
  
  // Notch / Dynamic Island
  if (showDynamicIsland) {
    const islandWidth = width * 0.35
    const islandHeight = 28
    const islandX = x + (width - islandWidth) / 2
    const islandY = y + 4
    
    ctx.fillStyle = '#000'
    drawRoundedRect(ctx, islandX, islandY, islandWidth, islandHeight, islandHeight / 2)
    ctx.fill()
  } else if (showNotch) {
    const notchWidth = width * 0.4
    const notchHeight = 24
    const notchX = x + (width - notchWidth) / 2
    const notchY = y
    
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.moveTo(notchX, notchY)
    ctx.lineTo(notchX + notchWidth, notchY)
    ctx.lineTo(notchX + notchWidth - 8, notchY + notchHeight)
    ctx.lineTo(notchX + 8, notchY + notchHeight)
    ctx.closePath()
    ctx.fill()
  }
  
  // Bottom home indicator
  const indicatorWidth = width * 0.3
  const indicatorHeight = 5
  const indicatorX = x + (width - indicatorWidth) / 2
  const indicatorY = y + height - indicatorHeight - 8
  
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
  drawRoundedRect(ctx, indicatorX, indicatorY, indicatorWidth, indicatorHeight, indicatorHeight / 2)
  ctx.fill()
}

function drawStatusBar(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, params: iPhoneParams, isDark: boolean) {
  const textColor = isDark ? '#fff' : '#000'
  const leftX = x + 16
  const centerX = x + width / 2
  const rightX = x + width - 16
  const baseY = y + 24
  
  ctx.fillStyle = textColor
  ctx.font = '13px -apple-system, BlinkMacSystemFont'
  ctx.textBaseline = 'top'
  
  // Left: Time
  ctx.textAlign = 'left'
  ctx.fillText(params.time, leftX, baseY)
  
  // Center: Carrier
  ctx.textAlign = 'center'
  ctx.fillText(params.carrierName, centerX, baseY)
  
  // Right: Signal, WiFi, Battery
  ctx.textAlign = 'right'
  let rightPos = rightX
  
  // Signal bars
  if (params.signalStrength > 0) {
    for (let i = 0; i < 4; i++) {
      const barHeight = 4 + i * 2
      const barActive = i < params.signalStrength
      ctx.fillStyle = barActive ? textColor : 'rgba(255,255,255,0.3)'
      ctx.fillRect(rightPos - 20 + i * 5, baseY + 12 - barHeight, 3, barHeight)
    }
    rightPos -= 28
  }
  
  // WiFi
  for (let i = 0; i < 3; i++) {
    const barActive = i < params.wifiStrength
    ctx.fillStyle = barActive ? textColor : 'rgba(255,255,255,0.3)'
    ctx.beginPath()
    ctx.arc(rightPos - 8, baseY + 10, 3 + i * 3, -Math.PI * 0.6, -Math.PI * 0.4)
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = 2
    ctx.stroke()
  }
  rightPos -= 20
  
  // Battery
  if (params.showBattery) {
    const batteryWidth = 24
    const batteryHeight = 12
    ctx.strokeStyle = textColor
    ctx.lineWidth = 1.5
    ctx.strokeRect(rightPos - batteryWidth, baseY + 4, batteryWidth, batteryHeight)
    ctx.fillRect(rightPos - batteryWidth + 2, baseY + 6, (batteryWidth - 4) * params.batteryPercent / 100, batteryHeight - 4)
    // Battery tip
    ctx.fillStyle = textColor
    ctx.fillRect(rightPos + 1, baseY + 7, 2, 4)
  }
}

function drawLockScreen(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, params: iPhoneParams) {
  const contentX = x + 24
  const contentWidth = width - 48
  let currentY = y + 80
  
  // Time
  ctx.fillStyle = '#fff'
  ctx.font = '200 64px -apple-system, BlinkMacSystemFont'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillText(params.time, x + width / 2, currentY)
  
  currentY += 70
  
  // Date
  ctx.font = '17px -apple-system, BlinkMacSystemFont'
  ctx.fillText(params.date, x + width / 2, currentY)
  
  currentY += 40
  
  // Flashlight / Camera icons
  const iconSize = 40
  const iconY = y + height - 80
  
  // Flashlight
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  drawRoundedRect(ctx, x + 32, iconY, iconSize, iconSize, 12)
  ctx.fill()
  ctx.font = '24px "Noto Color Emoji"'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('🔦', x + 32 + iconSize / 2, iconY + iconSize / 2)
  
  // Camera
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  drawRoundedRect(ctx, x + width - 32 - iconSize, iconY, iconSize, iconSize, 12)
  ctx.fill()
  ctx.fillText('📷', x + width - 32 - iconSize / 2, iconY + iconSize / 2)
}

function drawHomeScreen(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, params: iPhoneParams) {
  const appSize = 60
  const spacing = 16
  const startX = x + 24
  const startY = y + 100
  const appsPerRow = 4
  
  const apps = [
    { name: 'Photos', icon: '📷', color: { r: 255, g: 100, b: 100, a: 1 } },
    { name: 'Camera', icon: '📷', color: { r: 100, g: 200, b: 255, a: 1 } },
    { name: 'Messages', icon: '💬', color: { r: 100, g: 255, b: 150, a: 1 } },
    { name: 'Phone', icon: '📞', color: { r: 100, g: 255, b: 150, a: 1 } },
    { name: 'Safari', icon: '🧭', color: { r: 100, g: 150, b: 255, a: 1 } },
    { name: 'Mail', icon: '📧', color: { r: 255, g: 200, b: 100, a: 1 } },
    { name: 'Music', icon: '🎵', color: { r: 255, g: 100, b: 200, a: 1 } },
    { name: 'Settings', icon: '⚙️', color: { r: 180, g: 180, b: 190, a: 1 } },
  ]
  
  apps.forEach((app, i) => {
    const row = Math.floor(i / appsPerRow)
    const col = i % appsPerRow
    const appX = startX + col * (appSize + spacing)
    const appY = startY + row * (appSize + spacing + 20)
    
    // App icon background
    ctx.fillStyle = colorToString(app.color)
    drawRoundedRect(ctx, appX, appY, appSize, appSize, 14)
    ctx.fill()
    
    // App icon emoji
    ctx.font = '32px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(app.icon, appX + appSize / 2, appY + appSize / 2)
    
    // App name
    ctx.fillStyle = '#fff'
    ctx.font = '11px -apple-system, BlinkMacSystemFont'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText(app.name, appX + appSize / 2, appY + appSize + 4)
  })
}

function drawAppScreen(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, params: iPhoneParams) {
  // App header
  ctx.fillStyle = '#000'
  ctx.font = '600 17px -apple-system, BlinkMacSystemFont'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillText(params.appName, x + width / 2, y + 50)
  
  // App content placeholder
  ctx.font = '48px "Noto Color Emoji"'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(params.appIcon, x + width / 2, y + height / 2)
  
  // Tab bar
  const tabBarHeight = 83
  ctx.fillStyle = 'rgba(0,0,0,0.8)'
  ctx.fillRect(x, y + height - tabBarHeight, width, tabBarHeight)
  
  const tabs = ['Home', 'Search', 'Profile', 'Settings']
  tabs.forEach((tab, i) => {
    const tabX = x + (i + 0.5) * width / tabs.length
    const tabY = y + height - tabBarHeight / 2
    ctx.fillStyle = i === 0 ? '#007AFF' : '#8E8E93'
    ctx.font = '20px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('●', tabX, tabY)
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as iPhoneParams
  const { ctx, width, height } = renderCtx
  
  const phoneWidth = Math.min(width, height) * 0.6
  const phoneHeight = phoneWidth * 19.5 / 9
  const centerX = width / 2
  const centerY = height / 2
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.rotate(p.rotationZ * Math.PI / 180)
  ctx.translate(-centerX, -centerY)
  
  const phoneX = centerX - phoneWidth / 2
  const phoneY = centerY - phoneHeight / 2
  
  drawiPhoneFrame(ctx, phoneX, phoneY, phoneWidth, phoneHeight, deviceColors[p.deviceColor], p.showNotch, p.showDynamicIsland)
  
  // Draw screen content
  const screenX = phoneX + 4
  const screenY = phoneY + 4
  const screenWidth = phoneWidth - 8
  const screenHeight = phoneHeight - 8
  
  if (p.screenContent === 'lock') {
    drawLockScreen(ctx, screenX, screenY, screenWidth, screenHeight, p)
  } else if (p.screenContent === 'home') {
    drawHomeScreen(ctx, screenX, screenY, screenWidth, screenHeight, p)
  } else if (p.screenContent === 'app') {
    drawAppScreen(ctx, screenX, screenY, screenWidth, screenHeight, p)
  }
  
  ctx.restore()
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as iPhoneParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: p.backgroundType, color: p.backgroundColor }, width, height)
  
  const phoneWidth = Math.min(width, height) * 0.7
  const phoneHeight = phoneWidth * 19.5 / 9
  const centerX = width / 2
  const centerY = height / 2
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  
  // Apply 3D rotation
  if (p.rotationX !== 0 || p.rotationY !== 0 || p.rotationZ !== 0) {
    // Simplified 3D projection
    const scale = p.perspective / (p.perspective + phoneHeight / 2 * Math.sin(p.rotationX * Math.PI / 180))
    ctx.scale(scale * easedProgress, scale * easedProgress)
  } else {
    ctx.scale(easedProgress, easedProgress)
  }
  
  if (p.rotationZ !== 0) {
    ctx.rotate(p.rotationZ * Math.PI / 180 * easedProgress)
  }
  
  ctx.translate(-centerX, -centerY)
  
  const phoneX = centerX - phoneWidth / 2
  const phoneY = centerY - phoneHeight / 2
  
  // Shadow
  if (p.shadowIntensity > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, ${p.shadowIntensity})`
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 30 * easedProgress
    ctx.shadowBlur = 50 * easedProgress
  }
  
  drawiPhoneFrame(ctx, phoneX, phoneY, phoneWidth, phoneHeight, deviceColors[p.deviceColor], p.showNotch, p.showDynamicIsland)
  
  // Draw screen content
  const screenX = phoneX + 4
  const screenY = phoneY + 4
  const screenWidth = phoneWidth - 8
  const screenHeight = phoneHeight - 8
  
  if (p.screenContent === 'lock') {
    drawLockScreen(ctx, screenX, screenY, screenWidth, screenHeight, p)
  } else if (p.screenContent === 'home') {
    drawHomeScreen(ctx, screenX, screenY, screenWidth, screenHeight, p)
  } else if (p.screenContent === 'app') {
    drawAppScreen(ctx, screenX, screenY, screenWidth, screenHeight, p)
  }
  
  ctx.restore()
}

const iPhoneTemplate: Template = {
  id: 'device-iphone',
  name: 'iPhone Mockup',
  category: 'Device',
  description: 'Mockup iPhone 15 Pro dengan Dynamic Island, lock screen, home screen, dan app preview',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'lock', name: 'Lock Screen', params: { screenContent: 'lock', rotationX: -10, rotationY: 10, animationPreset: 'float' } },
    { id: 'home', name: 'Home Screen', params: { screenContent: 'home', rotationX: -15, rotationY: 15, animationPreset: 'float' } },
    { id: 'app', name: 'App Preview', params: { screenContent: 'app', appName: 'My App', appIcon: '✨', rotationX: -10, rotationY: 10, animationPreset: 'float' } },
    { id: 'floating', name: 'Floating 3D', params: { screenContent: 'image', rotationX: -20, rotationY: 20, rotationZ: 5, animationPreset: 'spin', shadowIntensity: 0.5 } },
    { id: 'product-shot', name: 'Product Shot', params: { screenContent: 'image', rotationX: 0, rotationY: 0, rotationZ: 0, animationPreset: 'firm', shadowIntensity: 0.2 } },
  ],
}

export default iPhoneTemplate