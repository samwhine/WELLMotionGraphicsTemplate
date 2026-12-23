import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation, lerpTransform } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface WhatsAppMessage {
  id: string
  sender: 'me' | 'other'
  text: string
  timestamp: string
  status: 'sent' | 'delivered' | 'read'
  avatar?: string
}

interface WhatsAppParams extends TemplateParams {
  messages: WhatsAppMessage[]
  myName: string
  otherName: string
  myColor: Color
  otherColor: Color
  backgroundColor: Color
  wallpaper: string
  bubbleRadius: number
  fontSize: number
  showAvatars: boolean
  showTimestamps: boolean
  showStatus: boolean
  padding: number
  gap: number
  maxWidth: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
}

const DEFAULT_MESSAGES: WhatsAppMessage[] = [
  { id: '1', sender: 'other', text: 'Halo!', timestamp: '10:30', status: 'read', avatar: '' },
  { id: '2', sender: 'me', text: 'Hai, apa kabar?', timestamp: '10:31', status: 'read' },
  { id: '3', sender: 'other', text: 'Baik baik saja', timestamp: '10:32', status: 'read', avatar: '' },
  { id: '4', sender: 'me', text: 'Senang mendengarnya!', timestamp: '10:33', status: 'delivered' },
]

const schema = {
  messages: { key: 'messages', label: 'Pesan', type: 'array' as const, default: DEFAULT_MESSAGES, group: 'Konten' },
  myName: { key: 'myName', label: 'Nama Saya', type: 'text' as const, default: 'Saya', group: 'Konten' },
  otherName: { key: 'otherName', label: 'Nama Lawan Bicara', type: 'text' as const, default: 'Budi', group: 'Konten' },
  myColor: { key: 'myColor', label: 'Warna Bubble Saya', type: 'color' as const, default: { r: 218, g: 255, b: 147, a: 1 }, group: 'Gaya' },
  otherColor: { key: 'otherColor', label: 'Warna Bubble Lawan', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  backgroundColor: { key: 'backgroundColor', label: 'Warna Background', type: 'color' as const, default: { r: 235, g: 236, b: 238, a: 1 }, group: 'Gaya' },
  wallpaper: { key: 'wallpaper', label: 'Wallpaper', type: 'text' as const, default: '', group: 'Gaya' },
  bubbleRadius: { key: 'bubbleRadius', label: 'Radius Bubble', type: 'number' as const, default: 12, min: 4, max: 24, step: 1, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 15, min: 11, max: 22, step: 1, group: 'Gaya' },
  showAvatars: { key: 'showAvatars', label: 'Tampilkan Avatar', type: 'boolean' as const, default: false, group: 'Tampilan' },
  showTimestamps: { key: 'showTimestamps', label: 'Tampilkan Waktu', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showStatus: { key: 'showStatus', label: 'Tampilkan Status', type: 'boolean' as const, default: true, group: 'Tampilan' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 12, min: 8, max: 32, step: 4, group: 'Layout' },
  gap: { key: 'gap', label: 'Gap Pesan', type: 'number' as const, default: 4, min: 2, max: 16, step: 1, group: 'Layout' },
  maxWidth: { key: 'maxWidth', label: 'Max Lebar Bubble', type: 'number' as const, default: 0.7, min: 0.5, max: 0.85, step: 0.05, group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
}

const defaults = {
  messages: DEFAULT_MESSAGES,
  myName: 'Saya',
  otherName: 'Budi',
  myColor: { r: 218, g: 255, b: 147, a: 1 },
  otherColor: { r: 255, g: 255, b: 255, a: 1 },
  backgroundColor: { r: 235, g: 236, b: 238, a: 1 },
  wallpaper: '',
  bubbleRadius: 12,
  fontSize: 15,
  showAvatars: false,
  showTimestamps: true,
  showStatus: true,
  padding: 12,
  gap: 4,
  maxWidth: 0.7,
  animationPreset: 'gentle',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.45, bounce: 0.12 },
  firm: { type: 'spring' as const, duration: 0.3, bounce: 0.04 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.22 },
}

function getDuration(params: TemplateParams): number {
  const p = params as WhatsAppParams
  return 1.2 + p.messages.length * 0.6
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawWhatsAppBubble(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: Color,
  sender: 'me' | 'other',
  tail: boolean
): void {
  const r = radius
  const isMe = sender === 'me'
  
  ctx.beginPath()
  
  if (isMe) {
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + width - r, y)
    ctx.quadraticCurveTo(x + width, y, x + width, y + r)
    ctx.lineTo(x + width, y + height - r)
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
    ctx.lineTo(x + r, y + height)
    ctx.quadraticCurveTo(x, y + height, x, y + height - r)
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    if (tail) {
      ctx.lineTo(x + width - 18, y + height)
      ctx.lineTo(x + width, y + height + 18)
      ctx.lineTo(x + width, y + height)
    }
  } else {
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + width - r, y)
    ctx.quadraticCurveTo(x + width, y, x + width, y + r)
    ctx.lineTo(x + width, y + height - r)
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
    ctx.lineTo(x + r, y + height)
    ctx.quadraticCurveTo(x, y + height, x, y + height - r)
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    if (tail) {
      ctx.lineTo(x + 18, y + height)
      ctx.lineTo(x, y + height + 18)
      ctx.lineTo(x, y + height)
    }
  }
  
  ctx.closePath()
  ctx.fillStyle = colorToString(color)
  ctx.fill()
}

function drawStatusIcon(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  status: 'sent' | 'delivered' | 'read',
  color: Color
): void {
  const checkSize = size * 0.7
  const offsetX = (size - checkSize) / 2
  const offsetY = (size - checkSize) / 2
  
  ctx.fillStyle = colorToString(color)
  
  if (status === 'sent') {
    ctx.beginPath()
    ctx.moveTo(x + offsetX, y + offsetY + checkSize * 0.5)
    ctx.lineTo(x + offsetX + checkSize * 0.3, y + offsetY + checkSize * 0.8)
    ctx.lineTo(x + offsetX + checkSize, y + offsetY + checkSize * 0.2)
    ctx.strokeStyle = colorToString(color)
    ctx.lineWidth = 2
    ctx.stroke()
  } else if (status === 'delivered') {
    ctx.beginPath()
    ctx.moveTo(x + offsetX, y + offsetY + checkSize * 0.5)
    ctx.lineTo(x + offsetX + checkSize * 0.3, y + offsetY + checkSize * 0.8)
    ctx.lineTo(x + offsetX + checkSize, y + offsetY + checkSize * 0.2)
    ctx.moveTo(x + offsetX + checkSize * 0.6, y + offsetY + checkSize * 0.1)
    ctx.lineTo(x + offsetX + checkSize * 0.9, y + offsetY + checkSize * 0.4)
    ctx.lineTo(x + offsetX + checkSize * 1.4, y + offsetY + checkSize * 0.9)
    ctx.strokeStyle = colorToString(color)
    ctx.lineWidth = 2
    ctx.stroke()
  } else if (status === 'read') {
    ctx.beginPath()
    ctx.moveTo(x + offsetX, y + offsetY + checkSize * 0.5)
    ctx.lineTo(x + offsetX + checkSize * 0.3, y + offsetY + checkSize * 0.8)
    ctx.lineTo(x + offsetX + checkSize, y + offsetY + checkSize * 0.2)
    ctx.moveTo(x + offsetX + checkSize * 0.6, y + offsetY + checkSize * 0.1)
    ctx.lineTo(x + offsetX + checkSize * 0.9, y + offsetY + checkSize * 0.4)
    ctx.lineTo(x + offsetX + checkSize * 1.4, y + offsetY + checkSize * 0.9)
    ctx.fillStyle = '#53bdeb'
    ctx.fill()
  }
}

function renderMessages(
  renderCtx: RenderContext,
  params: WhatsAppParams,
  scrollY: number
): void {
  const { ctx, width, height } = renderCtx
  const { messages, fontSize, bubbleRadius, showAvatars, showTimestamps, showStatus, padding, gap, maxWidth, myColor, otherColor, myName, otherName } = params
  
  const maxBubbleWidth = width * maxWidth
  const fontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 400,
    lineHeight: 1.35,
    letterSpacing: -0.008,
    color: { r: 0, g: 0, b: 0, a: 1 },
    align: 'left',
    baseline: 'top',
  }
  
  let currentY = padding - scrollY
  const avatarSize = 28
  const avatarGap = 8
  const bubblePaddingH = 14
  const bubblePaddingV = 8
  const timestampFontSize = 10
  const timestampColor: Color = { r: 128, g: 128, b: 128, a: 1 }
  const statusColor: Color = { r: 83, g: 189, b: 235, a: 1 }
  
  messages.forEach((msg, index) => {
    const isMe = msg.sender === 'me'
    const bubbleColor = isMe ? myColor : otherColor
    const textColor: Color = isMe ? { r: 0, g: 0, b: 0, a: 1 } : { r: 0, g: 0, b: 0, a: 1 }
    const name = isMe ? myName : otherName
    
    ctx.font = `${fontStyle.weight} ${fontStyle.size}px "${fontStyle.family}"`
    const lines = msg.text.split('\n')
    let maxLineWidth = 0
    lines.forEach(line => {
      const metrics = ctx.measureText(line)
      maxLineWidth = Math.max(maxLineWidth, metrics.width)
    })
    
    const bubbleWidth = Math.min(maxLineWidth + bubblePaddingH * 2, maxBubbleWidth)
    const bubbleHeight = lines.length * fontSize * fontStyle.lineHeight + bubblePaddingV * 2
    
    let bubbleX: number
    if (isMe) {
      bubbleX = width - padding - bubbleWidth
    } else {
      bubbleX = padding + (showAvatars ? avatarSize + avatarGap : 0)
    }
    
    const bubbleY = currentY
    const showTail = index === 0 || messages[index - 1].sender !== msg.sender
    
    if (showAvatars && !isMe) {
      const avatarX = padding
      const avatarY = bubbleY + (showTail ? 0 : 4)
      ctx.save()
      drawRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, avatarSize / 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "${fontStyle.family}"`
      ctx.fillStyle = '#999'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(name.charAt(0).toUpperCase(), avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
    }
    
    drawWhatsAppBubble(ctx, bubbleX, bubbleY, bubbleWidth, bubbleHeight, bubbleRadius, bubbleColor, msg.sender, showTail)
    
    const textX = bubbleX + bubblePaddingH
    const textY = bubbleY + bubblePaddingV
    fontStyle.color = textColor
    fontStyle.align = isMe ? 'right' : 'left'
    
    if (isMe) {
      drawText(ctx, msg.text, bubbleX + bubbleWidth - bubblePaddingH, textY, { ...fontStyle, align: 'right' })
    } else {
      drawText(ctx, msg.text, textX, textY, fontStyle)
    }
    
    if (showTimestamps && msg.timestamp) {
      const tsFontStyle: FontStyle = {
        ...fontStyle,
        size: timestampFontSize,
        color: timestampColor,
        align: isMe ? 'right' : 'left',
      }
      const tsX = isMe ? bubbleX + bubbleWidth - bubblePaddingH : bubbleX + bubblePaddingH
      const tsY = bubbleY + bubbleHeight + 2
      drawText(ctx, msg.timestamp, tsX, tsY, tsFontStyle)
    }
    
    if (showStatus && isMe && msg.status) {
      const statusSize = 14
      const statusX = bubbleX + bubbleWidth - bubblePaddingH + 4
      const statusY = bubbleY + bubbleHeight + 2
      drawStatusIcon(ctx, statusX, statusY, statusSize, msg.status, statusColor)
    }
    
    currentY += bubbleHeight + gap
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as WhatsAppParams
  const { ctx, width, height } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  const mockParams = { ...p, messages: p.messages.slice(0, 3) }
  renderMessages(renderCtx, mockParams, 0)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as WhatsAppParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  const enterProgress = Math.min(1, progress * 2)
  const easedProgress = evaluateAnimation(enterProgress, animConfig)
  
  const contentHeight = p.messages.reduce((acc, msg) => {
    const lines = msg.text.split('\n').length
    return acc + lines * p.fontSize * 1.35 + 16 + p.gap
  }, 0)
  
  const maxScroll = Math.max(0, contentHeight - height + p.padding * 2)
  const scrollY = maxScroll * easedProgress
  
  renderMessages(renderCtx, p, scrollY)
}

const whatsAppTemplate: Template = {
  id: 'whatsapp',
  name: 'WhatsApp Style',
  category: 'Chat',
  description: 'Percakapan bergaya WhatsApp dengan bubble hijau, status centang, dan wallpaper',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'light', name: 'Light', params: { backgroundColor: { r: 235, g: 236, b: 238, a: 1 }, myColor: { r: 218, g: 255, b: 147, a: 1 }, otherColor: { r: 255, g: 255, b: 255, a: 1 } } },
    { id: 'dark', name: 'Dark', params: { backgroundColor: { r: 30, g: 30, b: 30, a: 1 }, myColor: { r: 0, g: 158, b: 96, a: 1 }, otherColor: { r: 36, g: 36, b: 36, a: 1 } } },
    { id: 'classic', name: 'Classic', params: { backgroundColor: { r: 229, g: 228, b: 226, a: 1 }, myColor: { r: 218, g: 255, b: 147, a: 1 }, otherColor: { r: 255, g: 255, b: 255, a: 1 } } },
  ],
}

export default whatsAppTemplate