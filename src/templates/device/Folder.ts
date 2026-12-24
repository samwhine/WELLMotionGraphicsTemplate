import type { Template, TemplateParams, TemplateAsset, RenderContext, Color } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface FolderParams extends TemplateParams {
  folderStyle: 'macos' | 'windows' | 'linux' | 'cartoon' | 'minimal'
  folderColor: 'blue' | 'yellow' | 'red' | 'green' | 'purple' | 'orange' | 'pink' | 'teal' | 'gray' | 'custom'
  customColor: Color
  state: 'closed' | 'open' | 'peeking' | 'stack'
  itemCount: number
  showLabel: boolean
  labelText: string
  labelPosition: 'bottom' | 'right' | 'none'
  items: string // JSON array of emojis/items
  peekItems: number
  rotationX: number
  rotationY: number
  rotationZ: number
  perspective: number
  shadowIntensity: number
  backgroundColor: Color
  backgroundType: 'color' | 'gradient' | 'image'
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'float' | 'spin' | 'pop' | 'slide'
}

const folderStyles = {
  macos: { cornerRadius: 8, tabHeight: 16, tabWidth: 60, shadowOffset: 4, shadowBlur: 12 },
  windows: { cornerRadius: 4, tabHeight: 14, tabWidth: 50, shadowOffset: 2, shadowBlur: 8 },
  linux: { cornerRadius: 6, tabHeight: 12, tabWidth: 45, shadowOffset: 3, shadowBlur: 10 },
  cartoon: { cornerRadius: 16, tabHeight: 20, tabWidth: 70, shadowOffset: 8, shadowBlur: 20 },
  minimal: { cornerRadius: 4, tabHeight: 8, tabWidth: 40, shadowOffset: 1, shadowBlur: 4 },
}

const presetColors = {
  blue: { r: 0, g: 122, b: 255, a: 1 },
  yellow: { r: 255, g: 204, b: 0, a: 1 },
  red: { r: 255, g: 59, b: 48, a: 1 },
  green: { r: 52, g: 199, b: 89, a: 1 },
  purple: { r: 175, g: 82, b: 222, a: 1 },
  orange: { r: 255, g: 149, b: 0, a: 1 },
  pink: { r: 255, g: 45, b: 85, a: 1 },
  teal: { r: 90, g: 200, b: 250, a: 1 },
  gray: { r: 142, g: 142, b: 147, a: 1 },
}

const schema = {
  folderStyle: { key: 'folderStyle', label: 'Gaya Folder', type: 'select' as const, default: 'macos', options: [
    { value: 'macos', label: 'macOS' },
    { value: 'windows', label: 'Windows' },
    { value: 'linux', label: 'Linux' },
    { value: 'cartoon', label: 'Kartun' },
    { value: 'minimal', label: 'Minimal' },
  ], group: 'Style' },
  folderColor: { key: 'folderColor', label: 'Warna Folder', type: 'select' as const, default: 'blue', options: [
    { value: 'blue', label: 'Biru' },
    { value: 'yellow', label: 'Kuning' },
    { value: 'red', label: 'Merah' },
    { value: 'green', label: 'Hijau' },
    { value: 'purple', label: 'Ungu' },
    { value: 'orange', label: 'Oranye' },
    { value: 'pink', label: 'Pink' },
    { value: 'teal', label: 'Teal' },
    { value: 'gray', label: 'Abu-abu' },
    { value: 'custom', label: 'Custom' },
  ], group: 'Style' },
  customColor: { key: 'customColor', label: 'Warna Custom', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Style' },
  state: { key: 'state', label: 'Status Folder', type: 'select' as const, default: 'closed', options: [
    { value: 'closed', label: 'Tertutup' },
    { value: 'open', label: 'Terbuka' },
    { value: 'peeking', label: 'Mengintip' },
    { value: 'stack', label: 'Tumpukan' },
  ], group: 'Animasi' },
  itemCount: { key: 'itemCount', label: 'Jumlah Item', type: 'number' as const, default: 5, min: 0, max: 20, step: 1, group: 'Konten' },
  showLabel: { key: 'showLabel', label: 'Tampilkan Label', type: 'boolean' as const, default: true, group: 'Label' },
  labelText: { key: 'labelText', label: 'Teks Label', type: 'text' as const, default: 'Documents', group: 'Label' },
  labelPosition: { key: 'labelPosition', label: 'Posisi Label', type: 'select' as const, default: 'bottom', options: [
    { value: 'bottom', label: 'Bawah' },
    { value: 'right', label: 'Kanan' },
    { value: 'none', label: 'Tidak Ada' },
  ], group: 'Label' },
  items: { key: 'items', label: 'Item (JSON Array)', type: 'text' as const, default: '["📄","📊","🖼️","🎵","📁"]', group: 'Konten' },
  peekItems: { key: 'peekItems', label: 'Item Mengintip', type: 'number' as const, default: 3, min: 1, max: 10, step: 1, group: 'Animasi' },
  rotationX: { key: 'rotationX', label: 'Rotasi X', type: 'number' as const, default: -15, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y', type: 'number' as const, default: 15, min: -90, max: 90, step: 1, group: '3D Transform' },
  rotationZ: { key: 'rotationZ', label: 'Rotasi Z', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D Transform' },
  perspective: { key: 'perspective', label: 'Perspektif', type: 'number' as const, default: 600, min: 200, max: 2000, step: 50, group: '3D Transform' },
  shadowIntensity: { key: 'shadowIntensity', label: 'Intensitas Bayangan', type: 'number' as const, default: 0.3, min: 0, max: 1, step: 0.05, group: '3D Transform' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 245, g: 245, b: 250, a: 1 }, group: 'Background' },
  backgroundType: { key: 'backgroundType', label: 'Tipe Background', type: 'select' as const, default: 'color', options: [
    { value: 'color', label: 'Warna Solid' },
    { value: 'gradient', label: 'Gradient' },
    { value: 'image', label: 'Gambar' },
  ], group: 'Background' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'pop', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'float', label: 'Mengambang' },
    { value: 'spin', label: 'Berputar' },
    { value: 'pop', label: 'Pop Open' },
    { value: 'slide', label: 'Slide Up' },
  ], group: 'Animasi' },
}

const defaults: FolderParams = {
  ratio: '1:1',
  resolution: '1080p',
  fps: 30,
  duration: 4,
  background: { type: 'transparent' },
  seed: Date.now(),
  folderStyle: 'macos',
  folderColor: 'blue',
  customColor: { r: 0, g: 122, b: 255, a: 1 },
  state: 'closed',
  itemCount: 5,
  showLabel: true,
  labelText: 'Documents',
  labelPosition: 'bottom',
  items: '["📄","📊","🖼️","🎵","📁"]',
  peekItems: 3,
  rotationX: -15,
  rotationY: 15,
  rotationZ: 0,
  perspective: 600,
  shadowIntensity: 0.3,
  backgroundColor: { r: 245, g: 245, b: 250, a: 1 },
  backgroundType: 'color',
  animationPreset: 'pop',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.3 },
  float: { type: 'spring' as const, duration: 2, bounce: 0.1 },
  spin: { type: 'easing' as const, easing: 'ease-in-out', duration: 3 },
  pop: { type: 'spring' as const, duration: 0.5, bounce: 0.4 },
  slide: { type: 'spring' as const, duration: 0.8, bounce: 0.2 },
}

function getDuration(params: TemplateParams): number {
  const p = params as FolderParams
  return p.duration
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function getFolderColor(params: FolderParams): Color {
  if (params.folderColor === 'custom') {
    return params.customColor
  }
  return presetColors[params.folderColor as keyof typeof presetColors] || presetColors.blue
}

function parseItems(itemsStr: string): string[] {
  try {
    return JSON.parse(itemsStr)
  } catch {
    return ['📄', '📊', '🖼️', '🎵', '📁']
  }
}

function drawFolder(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, style: typeof folderStyles.macos, color: Color, state: string, openProgress: number) {
  const folderColor = colorToString(color)
  const tabHeight = style.tabHeight
  const tabWidth = style.tabWidth
  const cornerRadius = style.cornerRadius
  const bodyHeight = height - tabHeight
  
  ctx.save()
  
  // Shadow
  if (style.shadowOffset > 0 || style.shadowBlur > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, 0.3)`
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = style.shadowOffset * (state === 'open' ? 2 : 1)
    ctx.shadowBlur = style.shadowBlur * (state === 'open' ? 1.5 : 1)
  }
  
  if (state === 'stack') {
    // Draw stack of folders
    const stackCount = 4
    for (let i = stackCount - 1; i >= 0; i--) {
      const offsetX = i * 4
      const offsetY = i * 3
      const opacity = 1 - i * 0.15
      
      // Folder body
      ctx.fillStyle = colorToString({ ...color, a: opacity })
      drawRoundedRect(ctx, x + offsetX, y + offsetY + tabHeight * (1 - openProgress), width, bodyHeight, cornerRadius)
      ctx.fill()
      
      // Tab
      const tabX = x + offsetX + (width - tabWidth) / 2
      const tabY = y + offsetY
      drawRoundedRect(ctx, tabX, tabY, tabWidth, tabHeight, tabHeight / 2)
      ctx.fill()
    }
  } else {
    // Folder body
    const bodyY = y + tabHeight * (1 - openProgress)
    ctx.fillStyle = folderColor
    drawRoundedRect(ctx, x, bodyY, width, bodyHeight + tabHeight * (1 - openProgress), cornerRadius)
    ctx.fill()
    
    // Tab
    const tabX = x + (width - tabWidth) / 2
    const tabY = y
    drawRoundedRect(ctx, tabX, tabY, tabWidth, tabHeight, tabHeight / 2)
    ctx.fillStyle = folderColor
    ctx.fill()
    
    // Tab highlight
    ctx.fillStyle = colorToString({ ...color, a: 0.3 })
    drawRoundedRect(ctx, tabX + 2, tabY + 2, tabWidth - 4, tabHeight - 4, (tabHeight - 4) / 2)
    ctx.fill()
    
    // Folder contents when open
    if (state === 'open' || state === 'peeking') {
      const contentY = bodyY + 10
      const contentHeight = bodyHeight - 20
      
      if (state === 'peeking') {
        // Just a few items peeking
        const peekCount = 3
        for (let i = 0; i < peekCount; i++) {
          const itemY = contentY + i * 25
          const itemWidth = width * 0.8 - i * 10
          const itemX = x + (width - itemWidth) / 2 + i * 5
          
          ctx.fillStyle = colorToString({ ...color, a: 0.3 - i * 0.05 })
          drawRoundedRect(ctx, itemX, itemY, itemWidth, 20, 4)
          ctx.fill()
          
          // Item icon
          const icons = ['📄', '📊', '🖼️', '🎵', '📁', '🎬', '📝', '⚙️']
          ctx.font = '16px "Noto Color Emoji"'
          ctx.textAlign = 'left'
          ctx.textBaseline = 'middle'
          ctx.fillText(icons[i % icons.length], itemX + 12, itemY + 12)
        }
      } else {
        // Full open - grid of items
        const items = ['📄', '📊', '🖼️', '🎵', '📁', '🎬', '📝', '⚙️', '📦', '🔑', '🔒', '📋']
        const cols = 4
        const rows = Math.ceil(items.length / cols)
        const itemSize = 48
        const gap = 12
        const startX = x + (width - (cols * itemSize + (cols - 1) * gap)) / 2
        const startY = contentY + 20
        
        items.forEach((item, i) => {
          const col = i % cols
          const row = Math.floor(i / cols)
          const itemX = startX + col * (itemSize + gap)
          const itemY = startY + row * (itemSize + gap)
          
          // Item background
          ctx.fillStyle = colorToString({ ...color, a: 0.1 })
          drawRoundedRect(ctx, itemX, itemY, itemSize, itemSize, 8)
          ctx.fill()
          
          // Item icon
          ctx.font = '28px "Noto Color Emoji"'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(item, itemX + itemSize / 2, itemY + itemSize / 2)
          
          // Hover effect (simulated)
          if (i === 0) {
            ctx.strokeStyle = colorToString({ ...color, a: 0.5 })
            ctx.lineWidth = 2
            ctx.strokeRect(itemX - 2, itemY - 2, itemSize + 4, itemSize + 4)
          }
        })
      }
    }
  }
  
  ctx.restore()
}

function drawLabel(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, params: FolderParams, style: typeof folderStyles.macos) {
  if (!params.showLabel || params.labelPosition === 'none') return
  
  const color = getFolderColor(params)
  ctx.fillStyle = colorToString(color)
  ctx.font = '500 13px -apple-system, BlinkMacSystemFont'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  
  if (params.labelPosition === 'bottom') {
    ctx.fillText(params.labelText, x + width / 2, y + height + 8)
  } else if (params.labelPosition === 'right') {
    ctx.save()
    ctx.translate(x + width + 16, y + height / 2)
    ctx.rotate(Math.PI / 2)
    ctx.fillText(params.labelText, 0, 0)
    ctx.restore()
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as FolderParams
  const { ctx, width, height } = renderCtx
  
  const style = folderStyles[p.folderStyle]
  const color = getFolderColor(p)
  const scale = Math.min(width, height) / Math.max(style.tabWidth + 40, 120) * 0.8
  const centerX = width / 2
  const centerY = height / 2
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(scale, scale)
  ctx.translate(-centerX, -centerY)
  
  const folderWidth = 100
  const folderHeight = 120
  const folderX = centerX - folderWidth / 2
  const folderY = centerY - folderHeight / 2
  
  drawFolder(ctx, folderX, folderY, folderWidth, folderHeight, style, color, p.state, p.state === 'open' ? 1 : 0)
  drawLabel(ctx, folderX, folderY, folderWidth, folderHeight, p, style)
  
  ctx.restore()
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as FolderParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: p.backgroundType, color: p.backgroundColor }, width, height)
  
  const style = folderStyles[p.folderStyle]
  const color = getFolderColor(p)
  const scale = Math.min(width, height) / Math.max(style.tabWidth + 40, 120) * 0.9
  const centerX = width / 2
  const centerY = height / 2
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  ctx.save()
  ctx.translate(centerX, centerY)
  
  if (p.rotationX !== 0 || p.rotationY !== 0 || p.rotationZ !== 0) {
    const scale3d = p.perspective / (p.perspective + 100 * Math.sin(p.rotationX * Math.PI / 180))
    ctx.scale(scale3d * easedProgress, scale3d * easedProgress)
  } else {
    ctx.scale(easedProgress, easedProgress)
  }
  
  if (p.rotationZ !== 0) {
    ctx.rotate(p.rotationZ * Math.PI / 180 * easedProgress)
  }
  
  ctx.translate(-centerX, -centerY)
  
  const folderWidth = 120
  const folderHeight = 140
  const folderX = centerX - folderWidth / 2
  const folderY = centerY - folderHeight / 2
  
  // Calculate open progress based on state and animation
  let openProgress = 0
  if (p.state === 'open') openProgress = easedProgress
  else if (p.state === 'peeking') openProgress = easedProgress * 0.3
  else if (p.state === 'stack') openProgress = easedProgress * 0.5
  
  if (p.shadowIntensity > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, ${p.shadowIntensity})`
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 20 * easedProgress
    ctx.shadowBlur = 40 * easedProgress
  }
  
  drawFolder(ctx, folderX, folderY, folderWidth, folderHeight, style, color, p.state, openProgress)
  drawLabel(ctx, folderX, folderY, folderWidth, folderHeight, p, style)
  
  ctx.restore()
}

const FolderTemplate: Template = {
  id: 'device-folder',
  name: 'Folder Mockup',
  category: 'Device',
  description: 'Folder macOS/Windows/Linux/Kartun dengan animasi buka/tutup, peek, stack, dan customizable items',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'macos', name: 'macOS Folder', params: { folderStyle: 'macos', folderColor: 'blue', state: 'closed', animationPreset: 'pop' } },
    { id: 'open', name: 'Open Folder', params: { folderStyle: 'macos', folderColor: 'blue', state: 'open', animationPreset: 'pop' } },
    { id: 'peeking', name: 'Peeking', params: { folderStyle: 'macos', folderColor: 'yellow', state: 'peeking', animationPreset: 'slide' } },
    { id: 'stack', name: 'Folder Stack', params: { folderStyle: 'macos', folderColor: 'purple', state: 'stack', animationPreset: 'float' } },
    { id: 'cartoon', name: 'Cartoon Style', params: { folderStyle: 'cartoon', folderColor: 'orange', state: 'open', animationPreset: 'bouncy' } },
    { id: 'windows', name: 'Windows Style', params: { folderStyle: 'windows', folderColor: 'yellow', state: 'closed', animationPreset: 'firm' } },
    { id: 'minimal', name: 'Minimal', params: { folderStyle: 'minimal', folderColor: 'gray', state: 'open', animationPreset: 'gentle' } },
    { id: 'custom', name: 'Custom Color', params: { folderStyle: 'macos', folderColor: 'custom', customColor: { r: 255, g: 100, b: 100, a: 1 }, state: 'open', animationPreset: 'pop' } },
  ],
}

export default FolderTemplate