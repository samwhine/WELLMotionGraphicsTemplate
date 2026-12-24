import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, Point } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

// ============================================
// GRADIENT MESH BACKGROUND
// ============================================

interface GradientMeshParams extends TemplateParams {
  meshColors: string // JSON array of colors
  meshPoints: number
  meshIntensity: number
  animationSpeed: number
  distortion: number
  grainAmount: number
  grainAnimation: boolean
  blurAmount: number
  colorScheme: 'custom' | 'sunset' | 'ocean' | 'forest' | 'fire' | 'aurora' | 'cosmic' | 'pastel'
  rotationX: number
  rotationY: number
  rotationZ: number
}

const gradientMeshSchema = {
  meshColors: { key: 'meshColors', label: 'Warna Mesh (JSON)', type: 'text' as const, default: '["#ff6b6b","#4ecdc4","#ffe66d","#a8e6cf","#ff8b94"]', group: 'Colors' },
  meshPoints: { key: 'meshPoints', label: 'Jumlah Titik', type: 'number' as const, default: 8, min: 3, max: 20, step: 1, group: 'Mesh' },
  meshIntensity: { key: 'meshIntensity', label: 'Intensitas', type: 'number' as const, default: 0.8, min: 0, max: 1, step: 0.05, group: 'Mesh' },
  animationSpeed: { key: 'animationSpeed', label: 'Kecepatan', type: 'number' as const, default: 0.1, min: 0.01, max: 1, step: 0.01, group: 'Animation' },
  distortion: { key: 'distortion', label: 'Distorsi', type: 'number' as const, default: 0.3, min: 0, max: 1, step: 0.05, group: 'Mesh' },
  grainAmount: { key: 'grainAmount', label: 'Grain Amount', type: 'number' as const, default: 0.02, min: 0, max: 0.2, step: 0.01, group: 'Texture' },
  grainAnimation: { key: 'grainAnimation', label: 'Animasi Grain', type: 'boolean' as const, default: true, group: 'Texture' },
  blurAmount: { key: 'blurAmount', label: 'Blur Amount', type: 'number' as const, default: 0, min: 0, max: 50, step: 1, group: 'Effects' },
  colorScheme: { key: 'colorScheme', label: 'Skema Warna', type: 'select' as const, default: 'custom', options: [
    { value: 'custom', label: 'Custom' },
    { value: 'sunset', label: 'Sunset' },
    { value: 'ocean', label: 'Ocean' },
    { value: 'forest', label: 'Forest' },
    { value: 'fire', label: 'Fire' },
    { value: 'aurora', label: 'Aurora' },
    { value: 'cosmic', label: 'Cosmic' },
    { value: 'pastel', label: 'Pastel' },
  ], group: 'Colors' },
  rotationX: { key: 'rotationX', label: 'Rotasi X', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D' },
  rotationY: { key: 'rotationY', label: 'Rotasi Y', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D' },
  rotationZ: { key: 'rotationZ', label: 'Rotasi Z', type: 'number' as const, default: 0, min: -180, max: 180, step: 1, group: '3D' },
}

const colorSchemes: Record<string, string[]> = {
  sunset: ['#ff6b6b', '#ffa07a', '#ffd93d', '#ff6b9d', '#c44569'],
  ocean: ['#0077b6', '#00b4d8', '#90e0ef', '#caf0f8', '#03045e'],
  forest: ['#2d6a4f', '#40916c', '#52b788', '#74c69d', '#95d5b2'],
  fire: ['#ff0000', '#ff4500', '#ff8c00', '#ffd700', '#fff8dc'],
  aurora: ['#00ff87', '#60efff', '#a855f7', '#ec4899', '#06b6d4'],
  cosmic: ['#1a1a2e', '#16213e', '#0f3460', '#e94560', '#ffffff'],
  pastel: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
}

const gradientMeshDefaults: GradientMeshParams = {
  ratio: '16:9',
  resolution: '1080p',
  fps: 30,
  duration: 10,
  background: { type: 'transparent' },
  seed: Date.now(),
  meshColors: '["#ff6b6b","#4ecdc4","#ffe66d","#a8e6cf","#ff8b94"]',
  meshPoints: 8,
  meshIntensity: 0.8,
  animationSpeed: 0.1,
  distortion: 0.3,
  grainAmount: 0.02,
  grainAnimation: true,
  blurAmount: 0,
  colorScheme: 'custom',
  rotationX: 0,
  rotationY: 0,
  rotationZ: 0,
}

function getGradientMeshDuration(params: TemplateParams): number {
  const p = params as GradientMeshParams
  return p.duration
}

function parseColors(colorStr: string): Color[] {
  try {
    const arr = JSON.parse(colorStr)
    return arr.map((c: string) => {
      const hex = c.replace('#', '')
      return {
        r: parseInt(hex.slice(0, 2), 16) / 255,
        g: parseInt(hex.slice(2, 4), 16) / 255,
        b: parseInt(hex.slice(4, 6), 16) / 255,
        a: 1
      }
    })
  } catch {
    return [
      { r: 1, g: 0.42, b: 0.42, a: 1 },
      { r: 0.31, g: 0.8, b: 0.77, a: 1 },
      { r: 1, g: 0.91, b: 0.43, a: 1 },
      { r: 0.66, g: 0.9, b: 0.81, a: 1 },
      { r: 1, g: 0.55, b: 0.58, a: 1 },
    ]
  }
}

function renderGradientMesh(renderCtx: RenderContext, params: GradientMeshParams, time: number): void {
  const { ctx, width, height } = renderCtx
  const colors = params.colorScheme === 'custom' ? parseColors(params.meshColors) : parseColors(JSON.stringify(colorSchemes[params.colorScheme]))
  const points = params.meshPoints
  const intensity = params.meshIntensity
  const speed = params.animationSpeed
  const distortion = params.distortion
  
  // Create gradient mesh
  const mesh: Point[][] = []
  const cols = points
  const rows = points
  const cellWidth = width / (cols - 1)
  const cellHeight = height / (rows - 1)
  
  for (let y = 0; y < rows; y++) {
    mesh[y] = []
    for (let x = 0; x < cols; x++) {
      const baseX = x * cellWidth
      const baseY = y * cellHeight
      
      // Add organic movement
      const noiseX = Math.sin(time * speed + x * 0.5 + y * 0.3) * cellWidth * distortion
      const noiseY = Math.cos(time * speed + x * 0.7 + y * 0.2) * cellHeight * distortion
      
      mesh[y][x] = { x: baseX + noiseX, y: baseY + noiseY }
    }
  }
  
  // Draw mesh triangles
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      const p1 = mesh[y][x]
      const p2 = mesh[y][x + 1]
      const p3 = mesh[y + 1][x]
      const p4 = mesh[y + 1][x + 1]
      
      // Triangle 1
      const colorIndex1 = (x + y * cols) % colors.length
      const c1 = colors[colorIndex1]
      ctx.fillStyle = `rgba(${c1.r * 255}, ${c1.g * 255}, ${c1.b * 255}, ${intensity * 0.6})`
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.lineTo(p3.x, p3.y)
      ctx.closePath()
      ctx.fill()
      
      // Triangle 2
      const colorIndex2 = (x + y * cols + 1) % colors.length
      const c2 = colors[colorIndex2]
      ctx.fillStyle = `rgba(${c2.r * 255}, ${c2.g * 255}, ${c2.b * 255}, ${intensity * 0.6})`
      ctx.beginPath()
      ctx.moveTo(p2.x, p2.y)
      ctx.lineTo(p4.x, p4.y)
      ctx.lineTo(p3.x, p3.y)
      ctx.closePath()
      ctx.fill()
    }
  }
  
  // Add grain
  if (params.grainAmount > 0 && params.grainAnimation) {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    for (let i = 0; i < data.length; i += 4) {
      const grain = (Math.random() - 0.5) * params.grainAmount * 255
      data[i] += grain
      data[i + 1] += grain
      data[i + 2] += grain
    }
    ctx.putImageData(imageData, 0, 0)
  }
}

function renderGradientMeshThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as GradientMeshParams
  renderGradientMesh(renderCtx, p, 0)
}

function renderGradientMeshMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as GradientMeshParams
  const { ctx, width, height } = renderCtx
  
  // Clear with dark background
  ctx.fillStyle = '#0a0a0a'
  ctx.fillRect(0, 0, width, height)
  
  renderGradientMesh(renderCtx, p, t)
  
  // Apply blur if needed
  if (p.blurAmount > 0) {
    ctx.filter = `blur(${p.blurAmount}px)`
    // Re-render would be needed for blur, simplified here
    ctx.filter = 'none'
  }
}

export const GradientMeshTemplate: Template = {
  id: 'bg-gradient-mesh',
  name: 'Gradient Mesh',
  category: 'Background',
  description: 'Organic gradient mesh dengan animasi organik, skema warna preset, grain, dan blur',
  schema: gradientMeshSchema,
  defaults: gradientMeshDefaults,
  getDuration: getGradientMeshDuration,
  render: renderGradientMeshMain,
  thumbnail: renderGradientMeshThumbnail,
  presets: [
    { id: 'sunset', name: 'Sunset', params: { colorScheme: 'sunset', meshPoints: 10, animationSpeed: 0.08 } },
    { id: 'ocean', name: 'Ocean', params: { colorScheme: 'ocean', meshPoints: 8, animationSpeed: 0.05 } },
    { id: 'aurora', name: 'Aurora', params: { colorScheme: 'aurora', meshPoints: 12, animationSpeed: 0.1, distortion: 0.5 } },
    { id: 'cosmic', name: 'Cosmic', params: { colorScheme: 'cosmic', meshPoints: 15, animationSpeed: 0.03, distortion: 0.2 } },
    { id: 'pastel', name: 'Pastel Dream', params: { colorScheme: 'pastel', meshPoints: 6, animationSpeed: 0.06 } },
    { id: 'custom', name: 'Custom Colors', params: { colorScheme: 'custom', meshColors: '["#ff6b6b","#4ecdc4","#ffe66d"]', meshPoints: 8 } },
  ],
}

// ============================================
// GRID BACKGROUND
// ============================================

interface GridBgParams extends TemplateParams {
  gridType: 'square' | 'isometric' | 'hexagonal' | 'dots' | 'lines' | 'perspective'
  gridColor: Color
  gridLineWidth: number
  gridSpacing: number
  gridOpacity: number
  showPerspective: boolean
  perspectiveAngle: number
  perspectiveDistance: number
  animationType: 'none' | 'rotate' | 'zoom' | 'wave' | 'shift' | 'color-cycle'
  animationSpeed: number
  backgroundColor: Color
  secondaryColor: Color
  glowAmount: number
}

const gridBgSchema = {
  gridType: { key: 'gridType', label: 'Tipe Grid', type: 'select' as const, default: 'perspective', options: [
    { value: 'square', label: 'Square' },
    { value: 'isometric', label: 'Isometric' },
    { value: 'hexagonal', label: 'Hexagonal' },
    { value: 'dots', label: 'Dots' },
    { value: 'lines', label: 'Lines' },
    { value: 'perspective', label: 'Perspective' },
  ], group: 'Grid' },
  gridColor: { key: 'gridColor', label: 'Warna Grid', type: 'color' as const, default: { r: 0.4, g: 0.4, b: 0.5, a: 1 }, group: 'Style' },
  gridLineWidth: { key: 'gridLineWidth', label: 'Ketebalan Garis', type: 'number' as const, default: 1, min: 0.5, max: 5, step: 0.5, group: 'Style' },
  gridSpacing: { key: 'gridSpacing', label: 'Jarak Grid', type: 'number' as const, default: 50, min: 10, max: 200, step: 5, group: 'Style' },
  gridOpacity: { key: 'gridOpacity', label: 'Opasitas Grid', type: 'number' as const, default: 0.3, min: 0, max: 1, step: 0.05, group: 'Style' },
  showPerspective: { key: 'showPerspective', label: 'Perspektif', type: 'boolean' as const, default: true, group: '3D' },
  perspectiveAngle: { key: 'perspectiveAngle', label: 'Sudut Perspektif', type: 'number' as const, default: 45, min: 10, max: 80, step: 1, group: '3D' },
  perspectiveDistance: { key: 'perspectiveDistance', label: 'Jarak Perspektif', type: 'number' as const, default: 500, min: 100, max: 2000, step: 50, group: '3D' },
  animationType: { key: 'animationType', label: 'Animasi', type: 'select' as const, default: 'rotate', options: [
    { value: 'none', label: 'Tidak Ada' },
    { value: 'rotate', label: 'Rotate' },
    { value: 'zoom', label: 'Zoom' },
    { value: 'wave', label: 'Wave' },
    { value: 'shift', label: 'Shift' },
    { value: 'color-cycle', label: 'Color Cycle' },
  ], group: 'Animation' },
  animationSpeed: { key: 'animationSpeed', label: 'Kecepatan', type: 'number' as const, default: 0.1, min: 0.01, max: 1, step: 0.01, group: 'Animation' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0.05, g: 0.05, b: 0.1, a: 1 }, group: 'Background' },
  secondaryColor: { key: 'secondaryColor', label: 'Warna Sekunder', type: 'color' as const, default: { r: 0.2, g: 0.6, b: 1, a: 1 }, group: 'Style' },
  glowAmount: { key: 'glowAmount', label: 'Glow Amount', type: 'number' as const, default: 0, min: 0, max: 20, step: 1, group: 'Effects' },
}

const gridBgDefaults: GridBgParams = {
  ratio: '16:9',
  resolution: '1080p',
  fps: 30,
  duration: 15,
  background: { type: 'transparent' },
  seed: Date.now(),
  gridType: 'perspective',
  gridColor: { r: 0.4, g: 0.4, b: 0.5, a: 1 },
  gridLineWidth: 1,
  gridSpacing: 50,
  gridOpacity: 0.3,
  showPerspective: true,
  perspectiveAngle: 45,
  perspectiveDistance: 500,
  animationType: 'rotate',
  animationSpeed: 0.1,
  backgroundColor: { r: 0.05, g: 0.05, b: 0.1, a: 1 },
  secondaryColor: { r: 0.2, g: 0.6, b: 1, a: 1 },
  glowAmount: 0,
}

function getGridBgDuration(params: TemplateParams): number {
  const p = params as GridBgParams
  return p.duration
}

function renderGridBackground(renderCtx: RenderContext, params: GridBgParams, time: number): void {
  const { ctx, width, height } = renderCtx
  const spacing = params.gridSpacing
  const lineWidth = params.gridLineWidth
  const opacity = params.gridOpacity
  const angle = params.perspectiveAngle * Math.PI / 180
  const distance = params.perspectiveDistance
  
  ctx.strokeStyle = `rgba(${params.gridColor.r * 255}, ${params.gridColor.g * 255}, ${params.gridColor.b * 255}, ${opacity})`
  ctx.lineWidth = lineWidth
  
  if (params.glowAmount > 0) {
    ctx.shadowColor = `rgba(${params.secondaryColor.r * 255}, ${params.secondaryColor.g * 255}, ${params.secondaryColor.b * 255}, ${opacity})`
    ctx.shadowBlur = params.glowAmount
  }
  
  const animSpeed = params.animationSpeed
  const animType = params.animationType
  
  let offsetX = 0
  let offsetY = 0
  let rotation = 0
  let scale = 1
  
  if (animType === 'rotate') {
    rotation = time * animSpeed
  } else if (animType === 'zoom') {
    scale = 1 + Math.sin(time * animSpeed) * 0.3
  } else if (animType === 'shift') {
    offsetX = Math.sin(time * animSpeed) * spacing
    offsetY = Math.cos(time * animSpeed) * spacing
  } else if (animType === 'wave') {
    // Handled per line
  }
  
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.rotate(rotation)
  ctx.scale(scale, scale)
  ctx.translate(-width / 2, -height / 2)
  
  const halfW = width / 2 + spacing * 2
  const halfH = height / 2 + spacing * 2
  
  if (params.gridType === 'perspective' && params.showPerspective) {
    // 3D perspective grid
    const horizonY = height * 0.4
    const vanishingX = width / 2
    
    // Horizontal lines (converging)
    for (let i = -20; i < 20; i++) {
      const y = horizonY + i * spacing * 2
      if (y > height) break
      
      const lineOpacity = opacity * (1 - Math.abs(i) * 0.03)
      ctx.strokeStyle = `rgba(${params.gridColor.r * 255}, ${params.gridColor.g * 255}, ${params.gridColor.b * 255}, ${lineOpacity})`
      
      ctx.beginPath()
      ctx.moveTo(vanishingX - halfW * 3, y)
      ctx.lineTo(vanishingX, horizonY)
      ctx.lineTo(vanishingX + halfW * 3, y)
      ctx.stroke()
    }
    
    // Vertical lines
    for (let i = -30; i < 30; i++) {
      const x = vanishingX + i * spacing
      const lineOpacity = opacity * (1 - Math.abs(i) * 0.02)
      ctx.strokeStyle = `rgba(${params.gridColor.r * 255}, ${params.gridColor.g * 255}, ${params.gridColor.b * 255}, ${lineOpacity})`
      
      ctx.beginPath()
      ctx.moveTo(x, height)
      ctx.lineTo(vanishingX, horizonY)
      ctx.stroke()
    }
  } else if (params.gridType === 'isometric') {
    // Isometric grid
    const isoAngle = Math.PI / 6 // 30 degrees
    const cosA = Math.cos(isoAngle)
    const sinA = Math.sin(isoAngle)
    
    for (let i = -20; i < 20; i++) {
      // Lines in one direction
      ctx.beginPath()
      ctx.moveTo(width / 2 + (i - 10) * spacing * cosA, 0)
      ctx.lineTo(width / 2 + (i + 10) * spacing * cosA, height)
      ctx.stroke()
      
      // Lines in other direction
      ctx.beginPath()
      ctx.moveTo(0, height / 2 + (i - 10) * spacing * cosA)
      ctx.lineTo(width, height / 2 + (i + 10) * spacing * cosA)
      ctx.stroke()
    }
  } else if (params.gridType === 'hexagonal') {
    // Hexagonal grid
    const hexSize = spacing
    const hexHeight = hexSize * Math.sqrt(3)
    
    for (let row = -5; row < 10; row++) {
      for (let col = -10; col < 20; col++) {
        const cx = width / 2 + col * hexSize * 1.5 + (row % 2) * hexSize * 0.75
        const cy = height / 2 + row * hexHeight * 0.75
        
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI / 3) - Math.PI / 6
          const x = cx + hexSize * Math.cos(angle)
          const y = cy + hexSize * Math.sin(angle)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        ctx.stroke()
      }
    }
  } else if (params.gridType === 'dots') {
    // Dot grid
    ctx.fillStyle = `rgba(${params.gridColor.r * 255}, ${params.gridColor.g * 255}, ${params.gridColor.b * 255}, ${opacity})`
    
    for (let y = -spacing; y < height + spacing; y += spacing) {
      for (let x = -spacing; x < width + spacing; x += spacing) {
        let dotX = x + offsetX
        let dotY = y + offsetY
        
        if (animType === 'wave') {
          dotY += Math.sin(time * animSpeed + x * 0.02) * spacing * 0.3
        }
        
        ctx.beginPath()
        ctx.arc(dotX, dotY, lineWidth * 2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else {
    // Square or lines grid
    for (let x = -halfW; x < halfW; x += spacing) {
      ctx.beginPath()
      ctx.moveTo(x + offsetX, 0)
      ctx.lineTo(x + offsetX, height)
      if (animType === 'wave') {
        // Add wave distortion
        for (let y = 0; y < height; y += 10) {
          const waveX = x + offsetX + Math.sin(time * animSpeed + y * 0.02) * spacing * 0.2
          ctx.lineTo(waveX, y)
        }
      }
      ctx.stroke()
    }
    
    for (let y = -halfH; y < halfH; y += spacing) {
      ctx.beginPath()
      ctx.moveTo(0, y + offsetY)
      ctx.lineTo(width, y + offsetY)
      ctx.stroke()
    }
  }
  
  ctx.restore()
}

function renderGridBgThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as GridBgParams
  renderCtx.ctx.fillStyle = colorToString(p.backgroundColor)
  renderCtx.ctx.fillRect(0, 0, renderCtx.width, renderCtx.height)
  renderGridBackground(renderCtx, p, 0)
}

function renderGridBgMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as GridBgParams
  const { ctx, width, height } = renderCtx
  
  ctx.fillStyle = colorToString(p.backgroundColor)
  ctx.fillRect(0, 0, width, height)
  
  renderGridBackground(renderCtx, p, t)
}

export const GridBackgroundTemplate: Template = {
  id: 'bg-grid',
  name: 'Grid Background',
  category: 'Background',
  description: 'Grid background dengan berbagai tipe: square, isometric, hexagonal, dots, lines, perspective 3D',
  schema: gridBgSchema,
  defaults: gridBgDefaults,
  getDuration: getGridBgDuration,
  render: renderGridBgMain,
  thumbnail: renderGridBgThumbnail,
  presets: [
    { id: 'perspective', name: '3D Perspective', params: { gridType: 'perspective', showPerspective: true, animationType: 'rotate', gridColor: { r: 0.2, g: 0.6, b: 1, a: 1 } } },
    { id: 'isometric', name: 'Isometric', params: { gridType: 'isometric', animationType: 'rotate', gridColor: { r: 0.8, g: 0.4, b: 0.2, a: 1 } } },
    { id: 'hexagonal', name: 'Hexagonal', params: { gridType: 'hexagonal', animationType: 'color-cycle', gridColor: { r: 0.2, g: 0.8, b: 0.4, a: 1 } } },
    { id: 'dots', name: 'Dot Grid', params: { gridType: 'dots', animationType: 'wave', gridColor: { r: 1, g: 1, b: 1, a: 1 }, gridSpacing: 30 } },
    { id: 'lines', name: 'Clean Lines', params: { gridType: 'lines', animationType: 'shift', gridColor: { r: 0.5, g: 0.5, b: 0.6, a: 1 }, gridSpacing: 80 } },
    { id: 'cyberpunk', name: 'Cyberpunk', params: { gridType: 'perspective', showPerspective: true, animationType: 'rotate', gridColor: { r: 1, g: 0, b: 1, a: 1 }, secondaryColor: { r: 0, g: 1, b: 1, a: 1 }, glowAmount: 15, backgroundColor: { r: 0.02, g: 0.02, b: 0.05, a: 1 } } },
  ],
}

// ============================================
// DOT WAVE BACKGROUND
// ============================================

interface DotWaveParams extends TemplateParams {
  dotCount: number
  dotSize: number
  dotSizeVariation: number
  waveAmplitude: number
  waveFrequency: number
  waveSpeed: number
  colors: string // JSON array
  colorMode: 'static' | 'gradient' | 'rainbow' | 'random'
  connectDots: boolean
  connectDistance: number
  connectOpacity: number
  backgroundColor: Color
  interactive: boolean
  mouseInfluence: number
}

const dotWaveSchema = {
  dotCount: { key: 'dotCount', label: 'Jumlah Dot', type: 'number' as const, default: 100, min: 20, max: 500, step: 10, group: 'Dots' },
  dotSize: { key: 'dotSize', label: 'Ukuran Dot', type: 'number' as const, default: 3, min: 1, max: 20, step: 0.5, group: 'Dots' },
  dotSizeVariation: { key: 'dotSizeVariation', label: 'Variasi Ukuran', type: 'number' as const, default: 0.5, min: 0, max: 1, step: 0.1, group: 'Dots' },
  waveAmplitude: { key: 'waveAmplitude', label: 'Amplitudo Gelombang', type: 'number' as const, default: 100, min: 10, max: 300, step: 5, group: 'Wave' },
  waveFrequency: { key: 'waveFrequency', label: 'Frekuensi', type: 'number' as const, default: 0.01, min: 0.001, max: 0.1, step: 0.001, group: 'Wave' },
  waveSpeed: { key: 'waveSpeed', label: 'Kecepatan', type: 'number' as const, default: 1, min: 0.1, max: 5, step: 0.1, group: 'Wave' },
  colors: { key: 'colors', label: 'Warna (JSON)', type: 'text' as const, default: '["#ff6b6b","#4ecdc4","#ffe66d","#a8e6cf","#ff8b94"]', group: 'Colors' },
  colorMode: { key: 'colorMode', label: 'Mode Warna', type: 'select' as const, default: 'gradient', options: [
    { value: 'static', label: 'Static' },
    { value: 'gradient', label: 'Gradient' },
    { value: 'rainbow', label: 'Rainbow' },
    { value: 'random', label: 'Random' },
  ], group: 'Colors' },
  connectDots: { key: 'connectDots', label: 'Hubungkan Dot', type: 'boolean' as const, default: true, group: 'Connections' },
  connectDistance: { key: 'connectDistance', label: 'Jarak Koneksi', type: 'number' as const, default: 120, min: 50, max: 300, step: 10, group: 'Connections' },
  connectOpacity: { key: 'connectOpacity', label: 'Opasitas Koneksi', type: 'number' as const, default: 0.15, min: 0, max: 1, step: 0.05, group: 'Connections' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0.05, g: 0.05, b: 0.1, a: 1 }, group: 'Background' },
  interactive: { key: 'interactive', label: 'Interaktif (Mouse)', type: 'boolean' as const, default: false, group: 'Interaction' },
  mouseInfluence: { key: 'mouseInfluence', label: 'Pengaruh Mouse', type: 'number' as const, default: 100, min: 0, max: 300, step: 10, group: 'Interaction' },
}

const dotWaveDefaults: DotWaveParams = {
  ratio: '16:9',
  resolution: '1080p',
  fps: 30,
  duration: 20,
  background: { type: 'transparent' },
  seed: Date.now(),
  dotCount: 100,
  dotSize: 3,
  dotSizeVariation: 0.5,
  waveAmplitude: 100,
  waveFrequency: 0.01,
  waveSpeed: 1,
  colors: '["#ff6b6b","#4ecdc4","#ffe66d","#a8e6cf","#ff8b94"]',
  colorMode: 'gradient',
  connectDots: true,
  connectDistance: 120,
  connectOpacity: 0.15,
  backgroundColor: { r: 0.05, g: 0.05, b: 0.1, a: 1 },
  interactive: false,
  mouseInfluence: 100,
}

function getDotWaveDuration(params: TemplateParams): number {
  const p = params as DotWaveParams
  return p.duration
}

interface Dot {
  x: number
  y: number
  baseX: number
  baseY: number
  size: number
  color: Color
  phase: number
  speed: number
}

function initDots(params: DotWaveParams, width: number, height: number): Dot[] {
  const dots: Dot[] = []
  const colors = JSON.parse(params.colors)
  
  for (let i = 0; i < params.dotCount; i++) {
    const hex = colors[i % colors.length].replace('#', '')
    const color = {
      r: parseInt(hex.slice(0, 2), 16) / 255,
      g: parseInt(hex.slice(2, 4), 16) / 255,
      b: parseInt(hex.slice(4, 6), 16) / 255,
      a: 1
    }
    
    dots.push({
      x: Math.random() * width,
      y: Math.random() * height,
      baseX: Math.random() * width,
      baseY: Math.random() * height,
      size: params.dotSize * (0.5 + Math.random() * params.dotSizeVariation),
      color,
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.5
    })
  }
  
  return dots
}

function renderDotWave(renderCtx: RenderContext, params: DotWaveParams, time: number, dots: Dot[]): void {
  const { ctx, width, height } = renderCtx
  const amplitude = params.waveAmplitude
  const frequency = params.waveFrequency
  const speed = params.waveSpeed
  
  // Update dot positions
  dots.forEach(dot => {
    dot.x = dot.baseX + Math.sin(time * frequency * dot.speed + dot.phase) * amplitude
    dot.y = dot.baseY + Math.cos(time * frequency * dot.speed + dot.phase) * amplitude * 0.5
  })
  
  // Draw connections
  if (params.connectDots) {
    ctx.strokeStyle = `rgba(255,255,255,${params.connectOpacity})`
    ctx.lineWidth = 0.5
    
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const dx = dots[i].x - dots[j].x
        const dy = dots[i].y - dots[j].y
        const dist = Math.sqrt(dx * dx + dy * dy)
        
        if (dist < params.connectDistance) {
          const opacity = params.connectOpacity * (1 - dist / params.connectDistance)
          ctx.strokeStyle = `rgba(255,255,255,${opacity})`
          ctx.beginPath()
          ctx.moveTo(dots[i].x, dots[i].y)
          ctx.lineTo(dots[j].x, dots[j].y)
          ctx.stroke()
        }
      }
    }
  }
  
  // Draw dots
  dots.forEach(dot => {
    ctx.fillStyle = `rgba(${dot.color.r * 255}, ${dot.color.g * 255}, ${dot.color.b * 255}, 0.8)`
    ctx.beginPath()
    ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2)
    ctx.fill()
    
    // Glow effect
    ctx.shadowColor = `rgba(${dot.color.r * 255}, ${dot.color.g * 255}, ${dot.color.b * 255}, 0.5)`
    ctx.shadowBlur = dot.size * 2
    ctx.fill()
    ctx.shadowBlur = 0
  })
}

function renderDotWaveThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as DotWaveParams
  const { ctx, width, height } = renderCtx
  ctx.fillStyle = colorToString(p.backgroundColor)
  ctx.fillRect(0, 0, width, height)
  
  const dots = initDots(p, width, height)
  renderDotWave(renderCtx, p, 0, dots)
}

function renderDotWaveMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as DotWaveParams
  const { ctx, width, height } = renderCtx
  
  ctx.fillStyle = colorToString(p.backgroundColor)
  ctx.fillRect(0, 0, width, height)
  
  // Initialize dots once (using a simple approach with frame-based init)
  if (renderCtx.frame === 0) {
    ;(window as any).__dotWaveDots = initDots(p, width, height)
  }
  
  const dots = (window as any).__dotWaveDots || initDots(p, width, height)
  renderDotWave(renderCtx, p, t, dots)
}

export const DotWaveTemplate: Template = {
  id: 'bg-dot-wave',
  name: 'Dot Wave',
  category: 'Background',
  description: 'Partikel dot bergerak mengikuti gelombang dengan koneksi antar dot, warna gradient, dan efek glow',
  schema: dotWaveSchema,
  defaults: dotWaveDefaults,
  getDuration: getDotWaveDuration,
  render: renderDotWaveMain,
  thumbnail: renderDotWaveThumbnail,
  presets: [
    { id: 'default', name: 'Default Wave', params: {} },
    { id: 'dense', name: 'Dense Connections', params: { dotCount: 200, connectDistance: 150, connectOpacity: 0.2, dotSize: 2 } },
    { id: 'sparse', name: 'Sparse Floating', params: { dotCount: 50, connectDistance: 200, connectOpacity: 0.1, waveAmplitude: 150, dotSize: 5 } },
    { id: 'rainbow', name: 'Rainbow Flow', params: { colorMode: 'rainbow', waveSpeed: 2, colors: '["#ff0000","#ff7f00","#ffff00","#00ff00","#0000ff","#4b0082","#9400d3"]' } },
    { id: 'minimal', name: 'Minimal Dots', params: { dotCount: 30, connectDots: false, dotSize: 8, waveAmplitude: 50, colorMode: 'static' } },
  ],
}

// Export all background templates
export const backgroundTemplates = [
  GradientMeshTemplate,
  GridBackgroundTemplate,
  DotWaveTemplate,
]