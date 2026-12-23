import type { RenderContext, Background, Color, Gradient, Point, Rect, Transform, FontStyle, Shadow } from '@/types/engine'

export function createOffscreenCanvas(width: number, height: number): OffscreenCanvas {
  const canvas = new OffscreenCanvas(width, height)
  return canvas
}

export function getCanvasContext(canvas: OffscreenCanvas | HTMLCanvasElement): OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: false, desynchronized: true })
  if (!ctx) throw new Error('Failed to get canvas context')
  return ctx as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D
}

export function clearCanvas(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, width: number, height: number): void {
  ctx.clearRect(0, 0, width, height)
}

export function drawBackground(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, bg: Background, width: number, height: number): void {
  switch (bg.type) {
    case 'transparent':
      break
    case 'color':
      if (bg.color) {
        ctx.fillStyle = colorToString(bg.color)
        ctx.fillRect(0, 0, width, height)
      }
      break
    case 'gradient':
      if (bg.gradient) {
        const grad = createGradient(ctx, bg.gradient, width, height)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, width, height)
      }
      break
    case 'image':
      if (bg.image) {
        drawImage(ctx, bg.image, bg.fit || 'cover', bg.position || { x: 0.5, y: 0.5 }, width, height)
      }
      break
  }
}

function createGradient(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, grad: Gradient, width: number, height: number): CanvasGradient {
  let gradient: CanvasGradient
  
  if (grad.type === 'linear') {
    const angle = grad.angle || 0
    const rad = (angle * Math.PI) / 180
    const cx = width / 2
    const cy = height / 2
    const halfW = width / 2
    const halfH = height / 2
    const x1 = cx - Math.cos(rad) * halfW - Math.sin(rad) * halfH
    const y1 = cy - Math.sin(rad) * halfW + Math.cos(rad) * halfH
    const x2 = cx + Math.cos(rad) * halfW + Math.sin(rad) * halfH
    const y2 = cy + Math.sin(rad) * halfW - Math.cos(rad) * halfH
    gradient = ctx.createLinearGradient(x1, y1, x2, y2)
  } else {
    const center = grad.center || { x: 0.5, y: 0.5 }
    const radius = grad.radius || Math.max(width, height) / 2
    gradient = ctx.createRadialGradient(center.x * width, center.y * height, 0, center.x * width, center.y * height, radius)
  }
  
  grad.stops.forEach(stop => {
    gradient.addColorStop(stop.position, colorToString(stop.color))
  })
  
  return gradient
}

function drawImage(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  imageSrc: string,
  fit: 'cover' | 'contain' | 'fill' | 'none',
  position: Point,
  width: number,
  height: number
): void {
  const img = new Image()
  img.src = imageSrc
  img.onload = () => {
    let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height
    let dx = 0, dy = 0, dWidth = width, dHeight = height
    
    if (fit === 'cover') {
      const scale = Math.max(width / img.width, height / img.height)
      sWidth = width / scale
      sHeight = height / scale
      sx = (img.width - sWidth) * position.x
      sy = (img.height - sHeight) * position.y
    } else if (fit === 'contain') {
      const scale = Math.min(width / img.width, height / img.height)
      dWidth = img.width * scale
      dHeight = img.height * scale
      dx = (width - dWidth) * position.x
      dy = (height - dHeight) * position.y
    } else if (fit === 'none') {
      dWidth = img.width
      dHeight = img.height
      dx = (width - dWidth) * position.x
      dy = (height - dHeight) * position.y
    }
    
    ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
  }
}

export function applyTransform(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  transform: Transform,
  origin: Point = { x: 0.5, y: 0.5 }
): void {
  ctx.save()
  ctx.translate(
    transform.x + origin.x * transform.scaleX,
    transform.y + origin.y * transform.scaleY
  )
  ctx.rotate(transform.rotation)
  ctx.scale(transform.scaleX, transform.scaleY)
  ctx.translate(-origin.x * transform.scaleX, -origin.y * transform.scaleY)
  ctx.globalAlpha *= transform.opacity
}

export function restoreTransform(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D): void {
  ctx.restore()
}

export function drawText(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: FontStyle
): void {
  ctx.font = `${style.weight} ${style.size}px "${style.family}"`
  ctx.fillStyle = colorToString(style.color)
  ctx.textAlign = style.align
  ctx.textBaseline = style.baseline
  // @ts-ignore - letterSpacing is supported in modern browsers
  ctx.letterSpacing = `${style.letterSpacing}px`
  
  const lines = text.split('\n')
  const lineHeight = style.size * style.lineHeight
  
  lines.forEach((line, i) => {
    const lineY = y + i * lineHeight
    ctx.fillText(line, x, lineY)
  })
}

export function measureText(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  text: string,
  style: FontStyle
): { width: number; height: number } {
  ctx.font = `${style.weight} ${style.size}px "${style.family}"`
  const lines = text.split('\n')
  const lineHeight = style.size * style.lineHeight
  let maxWidth = 0
  
  lines.forEach(line => {
    const metrics = ctx.measureText(line)
    maxWidth = Math.max(maxWidth, metrics.width)
  })
  
  return { width: maxWidth, height: lines.length * lineHeight }
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export function drawShadow(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  shadow: Shadow
): void {
  ctx.shadowColor = colorToString(shadow.color)
  ctx.shadowOffsetX = shadow.offsetX
  ctx.shadowOffsetY = shadow.offsetY
  ctx.shadowBlur = shadow.blur
}

export function clearShadow(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
  ctx.shadowBlur = 0
}

export function drawGlass(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  rect: Rect,
  radius: number,
  opacity: number = 0.1,
  blur: number = 20,
  borderOpacity: number = 0.2,
  borderWidth: number = 1
): void {
  ctx.save()
  
  drawRoundedRect(ctx, rect.x, rect.y, rect.width, rect.height, radius)
  ctx.clip()
  
  ctx.filter = `blur(${blur}px)`
  ctx.globalAlpha = opacity
  ctx.fillStyle = 'white'
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
  ctx.filter = 'none'
  
  ctx.globalAlpha = borderOpacity
  ctx.strokeStyle = 'white'
  ctx.lineWidth = borderWidth
  ctx.stroke()
  
  ctx.restore()
}

export function colorToString(color: Color): string {
  if (color.a === 1) {
    return `rgb(${color.r}, ${color.g}, ${color.b})`
  }
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`
}

export function parseColor(str: string): Color {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = str
  ctx.fillRect(0, 0, 1, 1)
  const data = ctx.getImageData(0, 0, 1, 1).data
  return { r: data[0], g: data[1], b: data[2], a: data[3] / 255 }
}

export function hexToColor(hex: string): Color {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1
  return { r, g, b, a }
}

export function colorToHex(color: Color): string {
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`
}

export function getSafeAreaInsets(ratio: string): { top: number; bottom: number; left: number; right: number } {
  const baseInset = 24
  return { top: baseInset, bottom: baseInset, left: baseInset, right: baseInset }
}

export function getResolutionSize(ratio: string, resolution: string): { width: number; height: number } {
  const baseWidth = 1920
  const baseHeight = 1080
  
  switch (ratio) {
    case '16:9':
      return { width: baseWidth, height: baseHeight }
    case '9:16':
      return { width: baseHeight, height: baseWidth }
    case '1:1':
      return { width: 1080, height: 1080 }
    case '4:5':
      return { width: 864, height: 1080 }
    default:
      return { width: baseWidth, height: baseHeight }
  }
}