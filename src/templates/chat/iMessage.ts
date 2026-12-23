import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle, Transform } from '@/types/engine'
import { evaluateAnimation, lerpTransform, getValueAtTime } from '@/engine/animation'
import { drawBackground, applyTransform, restoreTransform, drawRoundedRect, drawText, measureText, colorToString, drawGlass } from '@/engine/canvas'

interface Message {
  id: string
  sender: 'me' | 'other'
  text: string
  timestamp: string
  avatar?: string
  reactions?: string[]
  isTyping?: boolean
}

interface iMessageParams extends TemplateParams {
  messages: Message[]
  myName: string
  otherName: string
  myColor: Color
  otherColor: Color
  backgroundColor: Color
  bubbleRadius: number
  fontSize: number
  showAvatars: boolean
  showTimestamps: boolean
  typingSpeed: number
  autoScroll: boolean
  padding: number
  gap: number
  maxWidth: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
}

const DEFAULT_MESSAGES: Message[] = [
  { id: '1', sender: 'other', text: 'Hey! How are you?', timestamp: '10:30', avatar: '', reactions: ['❤️'] },
  { id: '2', sender: 'me', text: 'I\'m doing great! Thanks for asking.', timestamp: '10:31', reactions: [] },
  { id: '3', sender: 'other', text: 'That\'s awesome. Want to grab coffee later?', timestamp: '10:32', avatar: '' },
  { id: '4', sender: 'me', text: 'Sure! What time works for you?', timestamp: '10:33' },
  { id: '5', sender: 'other', text: 'How about 2pm?', timestamp: '10:34', isTyping: false },
]

const schema = {
  messages: { key: 'messages', label: 'Pesan', type: 'array' as const, default: DEFAULT_MESSAGES, group: 'Konten' },
  myName: { key: 'myName', label: 'Nama Saya', type: 'text' as const, default: 'Saya', group: 'Konten' },
  otherName: { key: 'otherName', label: 'Nama Lawan Bicara', type: 'text' as const, default: 'Alex', group: 'Konten' },
  myColor: { key: 'myColor', label: 'Warna Bubble Saya', type: 'color' as const, default: { r: 0, g: 122, b: 255, a: 1 }, group: 'Gaya' },
  otherColor: { key: 'otherColor', label: 'Warna Bubble Lawan', type: 'color' as const, default: { r: 229, g: 229, b: 234, a: 1 }, group: 'Gaya' },
  backgroundColor: { key: 'backgroundColor', label: 'Warna Background', type: 'color' as const, default: { r: 242, g: 242, b: 247, a: 1 }, group: 'Gaya' },
  bubbleRadius: { key: 'bubbleRadius', label: 'Radius Bubble', type: 'number' as const, default: 18, min: 8, max: 32, step: 1, group: 'Gaya' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 16, min: 12, max: 24, step: 1, group: 'Gaya' },
  showAvatars: { key: 'showAvatars', label: 'Tampilkan Avatar', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showTimestamps: { key: 'showTimestamps', label: 'Tampilkan Waktu', type: 'boolean' as const, default: true, group: 'Tampilan' },
  typingSpeed: { key: 'typingSpeed', label: 'Kecepatan Ketik', type: 'number' as const, default: 30, min: 10, max: 100, step: 5, group: 'Animasi' },
  autoScroll: { key: 'autoScroll', label: 'Auto Scroll', type: 'boolean' as const, default: true, group: 'Animasi' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 16, min: 8, max: 48, step: 4, group: 'Layout' },
  gap: { key: 'gap', label: 'Gap Pesan', type: 'number' as const, default: 8, min: 4, max: 24, step: 2, group: 'Layout' },
  maxWidth: { key: 'maxWidth', label: 'Max Lebar Bubble', type: 'number' as const, default: 0.75, min: 0.5, max: 0.9, step: 0.05, group: 'Layout' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
}

const defaults = {
  messages: DEFAULT_MESSAGES,
  myName: 'Saya',
  otherName: 'Alex',
  myColor: { r: 0, g: 122, b: 255, a: 1 },
  otherColor: { r: 229, g: 229, b: 234, a: 1 },
  backgroundColor: { r: 242, g: 242, b: 247, a: 1 },
  bubbleRadius: 18,
  fontSize: 16,
  showAvatars: true,
  showTimestamps: true,
  typingSpeed: 30,
  autoScroll: true,
  padding: 16,
  gap: 8,
  maxWidth: 0.75,
  animationPreset: 'gentle',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  const p = params as iMessageParams
  const messageCount = p.messages.length
  const baseTime = 1.5
  const perMessage = 0.8
  const typingTime = p.messages.filter(m => m.isTyping).length * 1.5
  return baseTime + messageCount * perMessage + typingTime
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawBubble(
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
      ctx.lineTo(x + width - 16, y + height)
      ctx.lineTo(x + width, y + height + 16)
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
      ctx.lineTo(x + 16, y + height)
      ctx.lineTo(x, y + height + 16)
      ctx.lineTo(x, y + height)
    }
  }
  
  ctx.closePath()
  ctx.fillStyle = colorToString(color)
  ctx.fill()
}

function drawTypingIndicator(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  color: Color,
  time: number
): void {
  const dotRadius = 4
  const spacing = 10
  const animationOffset = (time * 1000) % 1200 / 1200
  
  for (let i = 0; i < 3; i++) {
    const phase = (animationOffset + i * 0.15) % 1
    const bounce = Math.sin(phase * Math.PI * 2) * 0.5 + 0.5
    const dotY = y + Math.sin(phase * Math.PI * 2) * -4
    const alpha = 0.4 + bounce * 0.6
    
    ctx.beginPath()
    ctx.arc(x + i * spacing, dotY, dotRadius, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha * color.a})`
    ctx.fill()
  }
}

function renderMessages(
  renderCtx: RenderContext,
  params: iMessageParams,
  scrollY: number
): void {
  const { ctx, width, height } = renderCtx
  const { messages, fontSize, bubbleRadius, showAvatars, showTimestamps, padding, gap, maxWidth, myColor, otherColor, myName, otherName } = params
  
  const maxBubbleWidth = width * maxWidth
  const fontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: -0.01,
    color: { r: 0, g: 0, b: 0, a: 1 },
    align: 'left',
    baseline: 'top',
  }
  
  let currentY = padding - scrollY
  const avatarSize = 32
  const avatarGap = 8
  const bubblePaddingH = 16
  const bubblePaddingV = 10
  const timestampFontSize = 11
  const timestampColor: Color = { r: 142, g: 142, b: 147, a: 1 }
  
  messages.forEach((msg, index) => {
    const isMe = msg.sender === 'me'
    const bubbleColor = isMe ? myColor : otherColor
    const textColor: Color = isMe ? { r: 255, g: 255, b: 255, a: 1 } : { r: 0, g: 0, b: 0, a: 1 }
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
    
    if (msg.isTyping) {
      drawTypingIndicator(ctx, bubbleX + 16, bubbleY + bubbleHeight / 2, otherColor, renderCtx.time)
    } else {
      drawBubble(ctx, bubbleX, bubbleY, bubbleWidth, bubbleHeight, bubbleRadius, bubbleColor, msg.sender, showTail)
      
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
        const tsY = bubbleY + bubbleHeight + 4
        drawText(ctx, msg.timestamp, tsX, tsY, tsFontStyle)
      }
      
      if (msg.reactions && msg.reactions.length > 0) {
        const reactionSize = 16
        const reactionGap = 4
        let rx = isMe ? bubbleX + bubbleWidth - bubblePaddingH : bubbleX + bubblePaddingH
        const ry = bubbleY + bubbleHeight + (showTimestamps ? 20 : 4)
        
        msg.reactions.forEach(reaction => {
          ctx.font = `${reactionSize}px "Noto Color Emoji"`
          ctx.textAlign = isMe ? 'right' : 'left'
          ctx.textBaseline = 'top'
          ctx.fillText(reaction, rx, ry)
          const metrics = ctx.measureText(reaction)
          rx += (isMe ? -1 : 1) * (metrics.width + reactionGap)
        })
      }
    }
    
    currentY += bubbleHeight + gap
  })
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as iMessageParams
  const { ctx, width, height } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  const mockParams = { ...p, messages: p.messages.slice(0, 3) }
  renderMessages(renderCtx, mockParams, 0)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  const p = params as iMessageParams
  const { ctx, width, height, duration, fps } = renderCtx
  
  drawBackground(ctx, { type: 'color', color: p.backgroundColor }, width, height)
  
  const totalFrames = Math.ceil(duration * fps)
  const progress = renderCtx.frame / totalFrames
  
  const animConfig = getAnimationConfig(p.animationPreset)
  const enterProgress = Math.min(1, progress * 2)
  const easedProgress = evaluateAnimation(enterProgress, animConfig)
  
  const contentHeight = p.messages.reduce((acc, msg) => {
    const lines = msg.text.split('\n').length
    return acc + lines * p.fontSize * 1.4 + 20 + p.gap
  }, 0)
  
  const maxScroll = Math.max(0, contentHeight - height + p.padding * 2)
  const scrollY = p.autoScroll ? maxScroll * easedProgress : 0
  
  renderMessages(renderCtx, p, scrollY)
}

const iMessageTemplate: Template = {
  id: 'imessage',
  name: 'iMessage Style',
  category: 'Chat',
  description: 'Percakapan bergaya iMessage dengan bubble, avatar, reaksi, dan typing indicator',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'light', name: 'Light', params: { backgroundColor: { r: 242, g: 242, b: 247, a: 1 }, myColor: { r: 0, g: 122, b: 255, a: 1 }, otherColor: { r: 229, g: 229, b: 234, a: 1 } } },
    { id: 'dark', name: 'Dark', params: { backgroundColor: { r: 28, g: 28, b: 30, a: 1 }, myColor: { r: 10, g: 132, b: 255, a: 1 }, otherColor: { r: 56, g: 56, b: 58, a: 1 } } },
    { id: 'glass', name: 'Glass', params: { backgroundColor: { r: 242, g: 242, b: 247, a: 0.8 }, myColor: { r: 0, g: 122, b: 255, a: 0.9 }, otherColor: { r: 229, g: 229, b: 234, a: 0.9 } } },
  ],
}

export default iMessageTemplate