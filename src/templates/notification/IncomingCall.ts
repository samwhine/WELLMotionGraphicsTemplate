import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString } from '@/engine/canvas'

interface IncomingCallParams extends TemplateParams {
  callerName: string
  callerAvatar: string
  backgroundColor: Color
  textColor: Color
  buttonColor: Color
  buttonTextColor: Color
  declineColor: Color
  declineTextColor: Color
  borderRadius: number
  padding: number
  avatarSize: number
  fontSize: number
  nameFontSize: number
  pulseSpeed: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
}

const schema = {
  callerName: { key: 'callerName', label: 'Nama Penelepon', type: 'text' as const, default: 'Alex Morgan', group: 'Konten' },
  callerAvatar: { key: 'callerAvatar', label: 'Avatar (emoji)', type: 'text' as const, default: '👤', group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0.9 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  buttonColor: { key: 'buttonColor', label: 'Warna Tombol Terima', type: 'color' as const, default: { r: 52, g: 199, b: 89, a: 1 }, group: 'Gaya' },
  buttonTextColor: { key: 'buttonTextColor', label: 'Warna Teks Terima', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  declineColor: { key: 'declineColor', label: 'Warna Tombol Tolak', type: 'color' as const, default: { r: 255, g: 59, b: 48, a: 1 }, group: 'Gaya' },
  declineTextColor: { key: 'declineTextColor', label: 'Warna Teks Tolak', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 28, min: 16, max: 64, step: 2, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 40, min: 20, max: 80, step: 4, group: 'Layout' },
  avatarSize: { key: 'avatarSize', label: 'Ukuran Avatar', type: 'number' as const, default: 140, min: 80, max: 200, step: 10, group: 'Layout' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font Label', type: 'number' as const, default: 15, min: 11, max: 22, step: 1, group: 'Gaya' },
  nameFontSize: { key: 'nameFontSize', label: 'Ukuran Font Nama', type: 'number' as const, default: 36, min: 24, max: 56, step: 2, group: 'Gaya' },
  pulseSpeed: { key: 'pulseSpeed', label: 'Kecepatan Pulse', type: 'number' as const, default: 1.5, min: 0.5, max: 3, step: 0.1, group: 'Animasi' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
}

const defaults = {
  callerName: 'Alex Morgan',
  callerAvatar: '👤',
  backgroundColor: { r: 0, g: 0, b: 0, a: 0.9 },
  textColor: { r: 255, g: 255, b: 255, a: 1 },
  buttonColor: { r: 52, g: 199, b: 89, a: 1 },
  buttonTextColor: { r: 255, g: 255, b: 255, a: 1 },
  declineColor: { r: 255, g: 59, b: 48, a: 1 },
  declineTextColor: { r: 255, g: 255, b: 255, a: 1 },
  borderRadius: 28,
  padding: 40,
  avatarSize: 140,
  fontSize: 15,
  nameFontSize: 36,
  pulseSpeed: 1.5,
  animationPreset: 'gentle',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  return 10
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderIncomingCall(
  renderCtx: RenderContext,
  params: IncomingCallParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { callerName, callerAvatar, backgroundColor, textColor, buttonColor, buttonTextColor, declineColor, declineTextColor, borderRadius, padding, avatarSize, fontSize, nameFontSize, pulseSpeed } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const centerX = width / 2
  const centerY = height / 2
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const enterProgress = Math.min(1, progress * 3)
  const easedEnter = evaluateAnimation(enterProgress, animConfig)
  
  const pulsePhase = (renderCtx.time * pulseSpeed) % 2
  const pulseScale = 1 + Math.sin(pulsePhase * Math.PI) * 0.08
  
  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(easedEnter * pulseScale, easedEnter * pulseScale)
  ctx.translate(-centerX, -centerY)
  
  const avatarX = centerX - avatarSize / 2
  const avatarY = centerY - avatarSize / 2 - 60
  
  ctx.save()
  ctx.beginPath()
  ctx.arc(centerX, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
  ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(callerAvatar, centerX, avatarY + avatarSize / 2)
  ctx.restore()
  
  const ringRadius = avatarSize / 2 + 8
  const ringProgress = (renderCtx.time * 0.5) % 1
  ctx.strokeStyle = 'rgba(52, 199, 89, 0.6)'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(centerX, avatarY + avatarSize / 2, ringRadius, -Math.PI / 2, -Math.PI / 2 + ringProgress * Math.PI * 2)
  ctx.stroke()
  
  const nameY = avatarY + avatarSize + 32
  const nameFontStyle: FontStyle = {
    family: 'Inter',
    size: nameFontSize,
    weight: 600,
    lineHeight: 1.2,
    letterSpacing: -0.02,
    color: textColor,
    align: 'center',
    baseline: 'top',
  }
  drawText(ctx, callerName, centerX, nameY, nameFontStyle)
  
  const labelY = nameY + nameFontSize * 1.2 + 8
  const labelFontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: -0.01,
    color: { ...textColor, a: 0.7 },
    align: 'center',
    baseline: 'top',
  }
  drawText(ctx, 'Incoming Call', centerX, labelY, labelFontStyle)
  
  const buttonY = centerY + 120
  const buttonWidth = 140
  const buttonHeight = 140
  const buttonGap = 80
  
  const declineX = centerX - buttonGap / 2 - buttonWidth
  const acceptX = centerX + buttonGap / 2
  
  ctx.save()
  ctx.beginPath()
  ctx.arc(declineX + buttonWidth / 2, buttonY + buttonHeight / 2, buttonWidth / 2, 0, Math.PI * 2)
  ctx.fillStyle = colorToString(declineColor)
  ctx.fill()
  ctx.font = `${fontSize + 4}px "Noto Color Emoji"`
  ctx.fillStyle = colorToString(declineTextColor)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('📞', declineX + buttonWidth / 2, buttonY + buttonHeight / 2 + 2)
  ctx.restore()
  
  const acceptPulse = 1 + Math.sin(pulsePhase * Math.PI * 2) * 0.12
  ctx.save()
  ctx.translate(acceptX + buttonWidth / 2, buttonY + buttonHeight / 2)
  ctx.scale(acceptPulse, acceptPulse)
  ctx.translate(-(acceptX + buttonWidth / 2), -(buttonY + buttonHeight / 2))
  ctx.beginPath()
  ctx.arc(acceptX + buttonWidth / 2, buttonY + buttonHeight / 2, buttonWidth / 2, 0, Math.PI * 2)
  ctx.fillStyle = colorToString(buttonColor)
  ctx.fill()
  ctx.font = `${fontSize + 8}px "Noto Color Emoji"`
  ctx.fillStyle = colorToString(buttonTextColor)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('📞', acceptX + buttonWidth / 2, buttonY + buttonHeight / 2 + 2)
  ctx.restore()
  
  ctx.restore()
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderIncomingCall(renderCtx, params as IncomingCallParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderIncomingCall(renderCtx, params as IncomingCallParams, renderCtx.progress)
}

const incomingCallTemplate: Template = {
  id: 'incoming-call',
  name: 'Incoming Call',
  category: 'Notifikasi',
  description: 'Incoming call screen dengan avatar pulse, tombol terima/tolak, animasi ring',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'ios', name: 'iOS Style', params: { backgroundColor: { r: 0, g: 0, b: 0, a: 0.95 }, buttonColor: { r: 52, g: 199, b: 89, a: 1 }, declineColor: { r: 255, g: 59, b: 48, a: 1 } } },
    { id: 'android', name: 'Android Style', params: { backgroundColor: { r: 0, g: 0, b: 0, a: 0.9 }, buttonColor: { r: 25, g: 118, b: 210, a: 1 }, declineColor: { r: 244, g: 67, b: 54, a: 1 } } },
    { id: 'dark', name: 'Dark Glass', params: { backgroundColor: { r: 0, g: 0, b: 0, a: 0.7 }, buttonColor: { r: 52, g: 199, b: 89, a: 0.9 }, declineColor: { r: 255, g: 59, b: 48, a: 0.9 } } },
  ],
}

export default incomingCallTemplate