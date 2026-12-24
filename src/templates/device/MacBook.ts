import type { Template, TemplateParams, TemplateAsset, RenderContext, Color } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface MacBookParams extends TemplateParams {
  model: 'macbook-pro-14' | 'macbook-pro-16' | 'macbook-air-13' | 'macbook-air-15'
  color: 'space-gray' | 'silver' | 'midnight' | 'starlight'
  screenContent: 'image' | 'video' | 'desktop' | 'code' | 'design'
  imageUrl: string
  videoUrl: string
  wallpaperUrl: string
  showNotch: boolean
  showKeyboard: boolean
  keyboardLight: boolean
  rotationX: number
  rotationY: number
  rotationZ: number
  perspective: number
  shadowIntensity: number
  backgroundColor: Color
  backgroundType: 'color' | 'gradient' | 'image'
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'float' | 'spin' | 'open'
}

const modelSpecs = {
  'macbook-pro-14': { width: 1400, height: 900, notchWidth: 200, notchHeight: 28, cornerRadius: 8, thickness: 12 },
  'macbook-pro-16': { width: 1600, height: 1000, notchWidth: 200, notchHeight: 28, cornerRadius: 8, thickness: 12 },
  'macbook-air-13': { width: 1300, height: 850, notchWidth: 180, notchHeight: 24, cornerRadius: 6, thickness: 8 },
  'macbook-air-15': { width: 1500, height: 950, notchWidth: 180, notchHeight: 24, cornerRadius: 6, thickness: 8 },
}

const modelColors = {
  'space-gray': { r: 80, g: 80, b: 85, a: 1 },
  'silver': { r: 200, g: 200, b: 205, a: 1 },
  'midnight': { r: 30, g: 30, b: 50, a: 1 },
  'starlight': { r: 240, g: 235, b: 225, a: 1 },
}

const schema = {
  model: { key: 'model', label: 'Model MacBook', type: 'select' as const, default: 'macbook-pro-14', options: [
    { value: 'macbook-pro-14', label: 'MacBook Pro 14"' },
    { value: 'macbook-pro-16', label: 'MacBook Pro 16"' },
    { value: 'macbook-air-13', label: 'MacBook Air 13"' },
    { value: 'macbook-air-15', label: 'MacBook Air 15"' },
  ], group: 'Device' },
  color: { key: 'color', label: 'Warna', type: 'select' as const, default: 'space-gray', options: [
    { value: 'space-gray', label: 'Space Gray' },
    { value: 'silver', label: 'Silver' },
    { value: 'midnight', label: 'Midnight' },
    { value: 'starlight', label: 'Starlight' },
  ], group: 'Device' },
  screenContent: { key: 'screenContent', label: 'Konten Layar', type: 'select' as const, default: 'desktop', options: [
    { value: 'image', label: 'Gambar' },
    { value: 'video', label: 'Video' },
    { value: 'desktop', label: 'macOS Desktop' },
    { value: 'code', label: 'Code Editor' },
    { value: 'design', label: 'Design Tool' },
  ], group: 'Konten' },
  imageUrl: { key: 'imageUrl', label: 'URL Gambar', type: 'image' as const, default: '', group: 'Konten' },
  videoUrl: { key: 'videoUrl', label: 'URL Video', type: 'text' as const, default: '', group: 'Konten' },
  wallpaperUrl: { key: 'wallpaperUrl', label: 'URL Wallpaper', type: 'image' as const, default: '', group: 'Konten' },
  showNotch: { key: 'showNotch', label: 'Tampilkan Notch', type: 'boolean' as const, default: true, group: 'Device' },
  showKeyboard: { key: 'showKeyboard', label: 'Tampilkan Keyboard', type: 'boolean' as const, default: true, group: 'Device' },
  keyboardLight: { key: 'keyboardLight', label: 'Keyboard Backlight', type: 'boolean' as const, default: true, group: 'Device' },
  rotationX: { key: 'rotationX', label: 'Rotasi X', type: 'number' as const, default: -20, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y', type: 'number' as const, default: 15, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationZ: { key: 'rotationZ', label: 'Rotasi Z', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D Transform' },
  perspective: { key: 'perspective', label: 'Perspektif', type: 'number' as const, default: 1000, min: 300, max: 3000, step: 100, group: '3D Transform' },
  shadowIntensity: { key: 'shadowIntensity', label: 'Intensitas Bayangan', type: 'number' as const, default: 0.4, min: 0, max: 1, step: 0.05, group: '3D Transform' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 245, g: 245, b: 250, a: 1 }, group: 'Background' },
  backgroundType: { key: 'backgroundType', label: 'Tipe Background', type: 'select' as const, default: 'color', options: [
    { value: 'color', label: 'Warna Solid' },
    { value: 'gradient', label: 'Gradient' },
    { value: 'image', label: 'Gambar' },
  ], group: 'Background' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'open', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'float', label: 'Mengambang' },
    { value: 'spin', label: 'Berputar' },
    { value: 'open', label: 'Membuka (Lid)' },
  ], group: 'Animasi' },
}

const defaults: MacBookParams = {
  ratio: '16:9',
  resolution: '1080p',
  fps: 30,
  duration: 6,
  background: { type: 'transparent' },
  seed: Date.now(),
  model: 'macbook-pro-14',
  color: 'space-gray',
  screenContent: 'desktop',
  imageUrl: '',
  videoUrl: '',
  wallpaperUrl: '',
  showNotch: true,
  showKeyboard: true,
  keyboardLight: true,
  rotationX: -20,
  rotationY: 15,
  rotationZ: 0,
  perspective: 1000,
  shadowIntensity: 0.4,
  backgroundColor: { r: 245, g: 245, b: 250, a: 1 },
  backgroundType: 'color',
  animationPreset: 'open',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.3 },
  float: { type: 'spring' as const, duration: 2, bounce: 0.1 },
  spin: { type: 'easing' as const, easing: 'ease-in-out', duration: 4 },
  open: { type: 'spring' as const, duration: 1.2, bounce: 0.2 },
}

function getDuration(params: TemplateParams): number {
  const p = params as MacBookParams
  return p.duration
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawMacBookFrame(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, spec: typeof modelSpecs['macbook-pro-14'], color: Color, showNotch: boolean, openProgress: number) {
  const bodyColor = colorToString(color)
  const screenWidth = width - 20
  const screenHeight = height * 0.65
  const screenX = x + 10
  const screenY = y + 10
  const baseY = y + screenHeight + 15
  const baseHeight = spec.thickness * 2
  
  // Screen (lid)
  ctx.save()
  ctx.translate(screenX + screenWidth / 2, screenY + screenHeight)
  ctx.rotate(-openProgress * 0.8) // Lid opens backward slightly
  ctx.translate(-screenX - screenWidth / 2, -screenY - screenHeight)
  
  drawRoundedRect(ctx, screenX, screenY, screenWidth, screenHeight, spec.cornerRadius)
  ctx.fillStyle = '#000'
  ctx.fill()
  
  // Notch
  if (showNotch && spec.notchWidth > 0) {
    const notchX = screenX + (screenWidth - spec.notchWidth) / 2
    const notchY = screenY
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.moveTo(notchX, notchY)
    ctx.lineTo(notchX + spec.notchWidth, notchY)
    ctx.lineTo(notchX + spec.notchWidth - 8, notchY + spec.notchHeight)
    ctx.lineTo(notchX + 8, notchY + spec.notchHeight)
    ctx.closePath()
    ctx.fill()
  }
  
  ctx.restore()
  
  // Base (keyboard deck)
  const baseWidth = width
  const baseX = x
  
  drawRoundedRect(ctx, baseX, baseY, baseWidth, baseHeight, spec.cornerRadius)
  ctx.fillStyle = bodyColor
  ctx.fill()
  
  // Keyboard area
  if (spec.thickness > 8) { // Pro models have more space
    const kbWidth = baseWidth * 0.9
    const kbHeight = baseHeight * 0.6
    const kbX = x + (baseWidth - kbWidth) / 2
    const kbY = baseY + (baseHeight - kbHeight) / 2
    
    drawRoundedRect(ctx, kbX, kbY, kbWidth, kbHeight, 4)
    ctx.fillStyle = colorToString({ ...color, a: 0.8 })
    ctx.fill()
    
    // Keys
    const rows = 5
    const cols = 14
    const keyWidth = kbWidth / cols * 0.8
    const keyHeight = kbHeight / rows * 0.8
    const keyGapX = kbWidth / cols * 0.2
    const keyGapY = kbHeight / rows * 0.2
    
    ctx.fillStyle = colorToString({ ...color, a: 0.5 })
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const keyX = kbX + col * (keyWidth + keyGapX) + keyGapX / 2
        const keyY = kbY + row * (keyHeight + keyGapY) + keyGapY / 2
        drawRoundedRect(ctx, keyX, keyY, keyWidth, keyHeight, 2)
        ctx.fill()
      }
    }
    
    // Trackpad
    const tpWidth = kbWidth * 0.6
    const tpHeight = 40
    const tpX = x + (baseWidth - tpWidth) / 2
    const tpY = kbY + kbHeight + 10
    drawRoundedRect(ctx, tpX, tpY, tpWidth, tpHeight, 4)
    ctx.fillStyle = colorToString({ ...color, a: 0.6 })
    ctx.fill()
  }
}

function drawDesktop(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, wallpaperUrl: string) {
  // Wallpaper
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(x, y, width, height)
  
  // Gradient overlay
  const gradient = ctx.createLinearGradient(x, y, x, y + height)
  gradient.addColorStop(0, '#1a1a2e')
  gradient.addColorStop(0.5, '#16213e')
  gradient.addColorStop(1, '#0f0f23')
  ctx.fillStyle = gradient
  ctx.fillRect(x, y, width, height)
  
  // Dock
  const dockHeight = 70
  const dockY = y + height - dockHeight
  const dockWidth = width * 0.8
  const dockX = x + (width - dockWidth) / 2
  
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fillRect(dockX, dockY, dockWidth, dockHeight)
  
  // Dock items
  const apps = ['📱', '🌐', '📧', '💬', '🎵', '📁', '⚙️', '🗑️']
  const iconSize = 48
  apps.forEach((app, i) => {
    const iconX = dockX + 20 + i * (iconSize + 12)
    const iconY = dockY + 10
    
    ctx.fillStyle = 'rgba(255,255,255,0.15)'
    drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 12)
    ctx.fill()
    
    ctx.font = '28px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(app, iconX + iconSize / 2, iconY + iconSize / 2)
  })
  
  // Menu bar
  ctx.fillStyle = 'rgba(0,0,0,0.8)'
  ctx.fillRect(x, y, width, 28)
  
  ctx.fillStyle = '#fff'
  ctx.font = '13px -apple-system, BlinkMacSystemFont'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('🍎', x + 16, y + 14)
  ctx.fillText('Finder', x + 40, y + 14)
  ctx.fillText('File', x + 100, y + 14)
  ctx.fillText('Edit', x + 150, y + 14)
  ctx.fillText('View', x + 200, y + 14)
  
  ctx.textAlign = 'right'
  ctx.fillText('🔋 100%', x + width - 16, y + 14)
}

function drawCodeEditor(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  // Editor background
  ctx.fillStyle = '#1e1e1e'
  ctx.fillRect(x, y, width, height)
  
  // Title bar
  ctx.fillStyle = '#2d2d2d'
  ctx.fillRect(x, y, width, 36)
  
  // Traffic lights
  const colors = ['#ff5f57', '#ffbd2e', '#28ca42']
  colors.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x + 18 + i * 18, y + 18, 6, 0, Math.PI * 2)
    ctx.fill()
  })
  
  // Tabs
  ctx.fillStyle = '#2d2d2d'
  ctx.fillRect(x, y + 36, width, 32)
  
  const tabs = ['main.ts', 'components.tsx', 'styles.css', 'package.json']
  tabs.forEach((tab, i) => {
    const tabX = x + 60 + i * 140
    const tabY = y + 36
    ctx.fillStyle = i === 0 ? '#3c3c3c' : '#2d2d2d'
    ctx.fillRect(tabX, tabY, 130, 32)
    
    ctx.fillStyle = i === 0 ? '#fff' : '#888'
    ctx.font = '12px -apple-system, BlinkMacSystemFont'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(tab, tabX + 12, tabY + 16)
  })
  
  // Code lines
  const code = [
    'import { Component } from \'react\'',
    '',
    'export function App() {',
    '  const [count, setCount] = useState(0)',
    '',
    '  return (',
    '    <div className="app">',
    '      <h1>Hello World</h1>',
    '      <button onClick={() => setCount(c => c + 1)}>',
    '        Count: {count}',
    '      </button>',
    '    </div>',
    '  )',
    '}',
  ]
  
  ctx.font = '13px "SF Mono", "Fira Code", monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  
  code.forEach((line, i) => {
    const lineY = y + 80 + i * 22
    if (line.trim().startsWith('import') || line.trim().startsWith('export')) {
      ctx.fillStyle = '#c678dd'
    } else if (line.trim().startsWith('const') || line.trim().startsWith('return')) {
      ctx.fillStyle = '#e06c75'
    } else if (line.trim().startsWith('//') || line === '') {
      ctx.fillStyle = '#5c6370'
    } else if (line.includes('className') || line.includes('onClick')) {
      ctx.fillStyle = '#61afef'
    } else {
      ctx.fillStyle = '#abb2bf'
    }
    ctx.fillText(line, x + 32, lineY)
  })
  
  // Line numbers
  ctx.fillStyle = '#5c6370'
  ctx.font = '12px "SF Mono", monospace'
  ctx.textAlign = 'right'
  code.forEach((_, i) => {
    ctx.fillText(String(i + 1), x + 24, y + 80 + i * 22)
  })
}

function drawDesignTool(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  // Canvas background
  ctx.fillStyle = '#f0f0f0'
  ctx.fillRect(x, y, width, height)
  
  // Checkerboard for transparency
  const checkSize = 20
  ctx.fillStyle = '#fff'
  for (let i = 0; i < width / checkSize; i++) {
    for (let j = 0; j < height / checkSize; j++) {
      if ((i + j) % 2 === 0) {
        ctx.fillRect(x + i * checkSize, y + j * checkSize, checkSize, checkSize)
      }
    }
  }
  
  // Artboard
  const artboardWidth = width * 0.8
  const artboardHeight = height * 0.7
  const artboardX = x + (width - artboardWidth) / 2
  const artboardY = y + (height - artboardHeight) / 2
  
  ctx.fillStyle = '#fff'
  ctx.shadowColor = 'rgba(0,0,0,0.1)'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 10
  ctx.shadowBlur = 30
  ctx.fillRect(artboardX, artboardY, artboardWidth, artboardHeight)
  ctx.shadowColor = 'transparent'
  
  // UI Elements
  // Header
  ctx.fillStyle = '#1a1a2e'
  drawRoundedRect(ctx, artboardX + 20, artboardY + 20, artboardWidth - 40, 50, 8)
  ctx.fill()
  
  ctx.fillStyle = '#fff'
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('Dashboard', artboardX + artboardWidth / 2, artboardY + 45)
  
  // Cards
  const cardWidth = (artboardWidth - 80) / 3
  const cardHeight = 120
  const cardData = [
    { title: 'Users', value: '12,345', icon: '👥', color: '#667eea' },
    { title: 'Revenue', value: '$89,432', icon: '💰', color: '#48c6ef' },
    { title: 'Orders', value: '1,234', icon: '📦', color: '#f093fb' },
  ]
  
  cardData.forEach((card, i) => {
    const cardX = artboardX + 20 + i * (cardWidth + 20)
    const cardY = artboardY + 100
    
    ctx.fillStyle = '#fff'
    drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, 12)
    ctx.fill()
    
    ctx.fillStyle = card.color
    drawRoundedRect(ctx, cardX + 16, cardY + 16, 48, 48, 10)
    ctx.fill()
    
    ctx.font = '24px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(card.icon, cardX + 16 + 24, cardY + 16 + 24)
    
    ctx.fillStyle = '#1a1a2e'
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(card.value, cardX + 16, cardY + 70)
    ctx.fillText(card.title, cardX + 16, cardY + 90)
  })
  
  // Sidebar
  ctx.fillStyle = '#fff'
  drawRoundedRect(ctx, x + 20, y + 20, 80, height - 40, 8)
  ctx.fill()
  
  const tools = ['⬜', '🔘', '🖋️', '📝', '🎨', '📐']
  tools.forEach((tool, i) => {
    const toolY = y + 40 + i * 60
    ctx.fillStyle = i === 0 ? '#667eea' : '#e0e0e0'
    drawRoundedRect(ctx, x + 30, toolY, 60, 50, 8)
    ctx.fill()
    
    ctx.font = '24px "Noto Color Emoji"'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(tool, x + 60, toolY + 25)
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as MacBookParams
  const { ctx, width, height } = renderCtx
  
  const spec = modelSpecs[p.model]
  const scale = Math.min(width / spec.width, height / (spec.height + spec.thickness * 2)) * 0.8
  const centerX = width / 2
  const centerY = height / 2
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(scale, scale)
  ctx.translate(-centerX, -centerY)
  
  const baseX = centerX - spec.width / 2
  const baseY = centerY - (spec.height + spec.thickness * 2) / 2
  
  drawMacBookFrame(ctx, baseX, baseY, spec.width, spec.height + spec.thickness * 2, spec, modelColors[p.color], p.showNotch, 1)
  
  // Screen content
  const screenX = baseX + 10
  const screenY = baseY + 10
  const screenWidth = spec.width - 20
  const screenHeight = spec.height
  
  if (p.screenContent === 'desktop') {
    drawDesktop(ctx, screenX, screenY, screenWidth, screenHeight, p.wallpaperUrl)
  } else if (p.screenContent === 'code') {
    drawCodeEditor(ctx, screenX, screenY, screenWidth, screenHeight)
  } else if (p.screenContent === 'design') {
    drawDesignTool(ctx, screenX, screenY, screenWidth, screenHeight)
  }
  
  ctx.restore()
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as MacBookParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: p.backgroundType, color: p.backgroundColor }, width, height)
  
  const spec = modelSpecs[p.model]
  const scale = Math.min(width / spec.width, height / (spec.height + spec.thickness * 2)) * 0.85
  const centerX = width / 2
  const centerY = height / 2
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  
  if (p.animationPreset === 'open') {
    // Lid opening animation
    const lidAngle = -Math.PI / 2 * (1 - easedProgress) // Closed to ~90 degrees
    // We'll handle this in the draw function
  } else {
    if (p.rotationX !== 0 || p.rotationY !== 0 || p.rotationZ !== 0) {
      const scale3d = p.perspective / (p.perspective + spec.height / 2 * Math.sin(p.rotationX * Math.PI / 180))
      ctx.scale(scale3d * easedProgress, scale3d * easedProgress)
    } else {
      ctx.scale(easedProgress, easedProgress)
    }
  }
  
  if (p.rotationZ !== 0) {
    ctx.rotate(p.rotationZ * Math.PI / 180 * easedProgress)
  }
  
  ctx.translate(-centerX, -centerY)
  
  const baseX = centerX - spec.width / 2
  const baseY = centerY - (spec.height + spec.thickness * 2) / 2
  
  if (p.shadowIntensity > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, ${p.shadowIntensity})`
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 40 * easedProgress
    ctx.shadowBlur = 60 * easedProgress
  }
  
  // For 'open' preset, we pass easedProgress as lid open progress
  const openProgress = p.animationPreset === 'open' ? easedProgress : 1
  
  drawMacBookFrame(ctx, baseX, baseY, spec.width, spec.height + spec.thickness * 2, spec, modelColors[p.color], p.showNotch, openProgress)
  
  // Screen content
  const screenX = baseX + 10
  const screenY = baseY + 10
  const screenWidth = spec.width - 20
  const screenHeight = spec.height
  
  if (p.screenContent === 'desktop') {
    drawDesktop(ctx, screenX, screenY, screenWidth, screenHeight, p.wallpaperUrl)
  } else if (p.screenContent === 'code') {
    drawCodeEditor(ctx, screenX, screenY, screenWidth, screenHeight)
  } else if (p.screenContent === 'design') {
    drawDesignTool(ctx, screenX, screenY, screenWidth, screenHeight)
  }
  
  ctx.restore()
}

const MacBookTemplate: Template = {
  id: 'device-macbook',
  name: 'MacBook Mockup',
  category: 'Device',
  description: 'Mockup MacBook Pro/Air dengan notch, keyboard, trackpad, dan konten layar macOS/code/design',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'desktop', name: 'macOS Desktop', params: { screenContent: 'desktop', rotationX: -20, rotationY: 15, animationPreset: 'open' } },
    { id: 'code', name: 'Code Editor', params: { screenContent: 'code', rotationX: -15, rotationY: 10, animationPreset: 'float' } },
    { id: 'design', name: 'Design Tool', params: { screenContent: 'design', rotationX: -15, rotationY: 10, animationPreset: 'float' } },
    { id: 'product', name: 'Product Shot', params: { screenContent: 'image', rotationX: 0, rotationY: 0, rotationZ: 0, animationPreset: 'firm' } },
    { id: 'floating', name: 'Floating 3D', params: { screenContent: 'desktop', rotationX: -25, rotationY: 20, rotationZ: 5, animationPreset: 'spin', shadowIntensity: 0.5 } },
  ],
}

export default MacBookTemplate