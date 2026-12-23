import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString } from '@/engine/canvas'

interface FollowSubscribeParams extends TemplateParams {
  avatar: string
  username: string
  displayName: string
  followerCount: string
  buttonText: string
  backgroundColor: Color
  cardColor: Color
  textColor: Color
  buttonColor: Color
  buttonTextColor: Color
  borderColor: Color
  borderRadius: number
  padding: number
  avatarSize: number
  fontSize: number
  nameFontSize: number
  countFontSize: number
  animationPreset: 'gentle' | 'firm' | 'bouncy'
  clickAnimation: 'pulse' | 'scale' | 'morph'
}

const schema = {
  avatar: { key: 'avatar', label: 'Avatar (emoji)', type: 'text' as const, default: '👤', group: 'Konten' },
  username: { key: 'username', label: 'Username', type: 'text' as const, default: '@johndoe', group: 'Konten' },
  displayName: { key: 'displayName', label: 'Display Name', type: 'text' as const, default: 'John Doe', group: 'Konten' },
  followerCount: { key: 'followerCount', label: 'Follower Count', type: 'text' as const, default: '12.5K', group: 'Konten' },
  buttonText: { key: 'buttonText', label: 'Teks Tombol', type: 'text' as const, default: 'Follow', group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 0 }, group: 'Gaya' },
  cardColor: { key: 'cardColor', label: 'Warna Card', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
  buttonColor: { key: 'buttonColor', label: 'Warna Tombol', type: 'color' as const, default: { r: 29, g: 161, b: 242, a: 1 }, group: 'Gaya' },
  buttonTextColor: { key: 'buttonTextColor', label: 'Warna Teks Tombol', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  borderColor: { key: 'borderColor', label: 'Warna Border', type: 'color' as const, default: { r: 207, g: 217, b: 222, a: 1 }, group: 'Gaya' },
  borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 16, min: 8, max: 32, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 20, min: 12, max: 40, step: 2, group: 'Layout' },
  avatarSize: { key: 'avatarSize', label: 'Ukuran Avatar', type: 'number' as const, default: 64, min: 40, max: 100, step: 4, group: 'Layout' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 14, min: 10, max: 20, step: 1, group: 'Gaya' },
  nameFontSize: { key: 'nameFontSize', label: 'Ukuran Font Nama', type: 'number' as const, default: 20, min: 14, max: 32, step: 1, group: 'Gaya' },
  countFontSize: { key: 'countFontSize', label: 'Ukuran Font Count', type: 'number' as const, default: 14, min: 10, max: 20, step: 1, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
  ], group: 'Animasi' },
  clickAnimation: { key: 'clickAnimation', label: 'Animasi Klik', type: 'select' as const, default: 'pulse', options: [
    { value: 'pulse', label: 'Pulse' },
    { value: 'scale', label: 'Scale' },
    { value: 'morph', label: 'Morph to Following' },
  ], group: 'Animasi' },
}

const defaults = {
  avatar: '👤',
  username: '@johndoe',
  displayName: 'John Doe',
  followerCount: '12.5K',
  buttonText: 'Follow',
  backgroundColor: { r: 0, g: 0, b: 0, a: 0 },
  cardColor: { r: 255, g: 255, b: 255, a: 1 },
  textColor: { r: 0, g: 0, b: 0, a: 1 },
  buttonColor: { r: 29, g: 161, b: 242, a: 1 },
  buttonTextColor: { r: 255, g: 255, b: 255, a: 1 },
  borderColor: { r: 207, g: 217, b: 222, a: 1 },
  borderRadius: 16,
  padding: 20,
  avatarSize: 64,
  fontSize: 14,
  nameFontSize: 20,
  countFontSize: 14,
  animationPreset: 'gentle',
  clickAnimation: 'pulse',
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
}

function getDuration(params: TemplateParams): number {
  return 4
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function renderFollowSubscribe(
  renderCtx: RenderContext,
  params: FollowSubscribeParams,
  progress: number
): void {
  const { ctx, width, height } = renderCtx
  const { avatar, username, displayName, followerCount, buttonText, backgroundColor, cardColor, textColor, buttonColor, buttonTextColor, borderColor, borderRadius, padding, avatarSize, fontSize, nameFontSize, countFontSize, clickAnimation } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const enterProgress = Math.min(1, progress * 2)
  const easedEnter = evaluateAnimation(enterProgress, animConfig)
  
  const cardWidth = 320
  const cardHeight = 180
  const x = (width - cardWidth) / 2
  const y = (height - cardHeight) / 2
  
  ctx.save()
  ctx.translate(x + cardWidth / 2, y + cardHeight / 2)
  ctx.scale(easedEnter, easedEnter)
  ctx.translate(-(x + cardWidth / 2), -(y + cardHeight / 2))
  
  drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
  ctx.fillStyle = colorToString(cardColor)
  ctx.fill()
  
  ctx.strokeStyle = colorToString(borderColor)
  ctx.lineWidth = 1
  ctx.stroke()
  
  const avatarX = x + padding
  const avatarY = y + padding
  ctx.save()
  ctx.beginPath()
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#e1e8ed'
  ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
  ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
  ctx.restore()
  
  const infoX = avatarX + avatarSize + 16
  const infoY = avatarY
  
  const nameFontStyle: FontStyle = {
    family: 'Inter',
    size: nameFontSize,
    weight: 700,
    lineHeight: 1.25,
    letterSpacing: -0.02,
    color: textColor,
    align: 'left',
    baseline: 'top',
  }
  drawText(ctx, displayName, infoX, infoY, nameFontStyle)
  
  const usernameFontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: -0.01,
    color: { ...textColor, a: 0.6 },
    align: 'left',
    baseline: 'top',
  }
  drawText(ctx, username, infoX, infoY + nameFontSize * 1.25 + 4, usernameFontStyle)
  
  const countY = infoY + nameFontSize * 1.25 + fontSize * 1.4 + 12
  const countFontStyle: FontStyle = {
    family: 'Inter',
    size: countFontSize,
    weight: 400,
    lineHeight: 1.4,
    letterSpacing: -0.01,
    color: { ...textColor, a: 0.6 },
    align: 'left',
    baseline: 'top',
  }
  drawText(ctx, `${followerCount} Followers`, infoX, countY, countFontStyle)
  
  const buttonWidth = 100
  const buttonHeight = 36
  const buttonX = x + cardWidth - padding - buttonWidth
  const buttonY = y + cardHeight - padding - buttonHeight
  
  const clickProgress = Math.sin(renderCtx.time * 3) * 0.5 + 0.5
  let buttonScale = 1
  
  if (clickAnimation === 'pulse') {
    buttonScale = 1 + clickProgress * 0.05
  } else if (clickAnimation === 'scale') {
    buttonScale = 1
  }
  
  ctx.save()
  ctx.translate(buttonX + buttonWidth / 2, buttonY + buttonHeight / 2)
  ctx.scale(buttonScale, buttonScale)
  ctx.translate(-(buttonX + buttonWidth / 2), -(buttonY + buttonHeight / 2))
  
  drawRoundedRect(ctx, buttonX, buttonY, buttonWidth, buttonHeight, borderRadius)
  ctx.fillStyle = colorToString(buttonColor)
  ctx.fill()
  
  const buttonFontStyle: FontStyle = {
    family: 'Inter',
    size: fontSize,
    weight: 600,
    lineHeight: 1.3,
    letterSpacing: -0.01,
    color: buttonTextColor,
    align: 'center',
    baseline: 'middle',
  }
  drawText(ctx, buttonText, buttonX + buttonWidth / 2, buttonY + buttonHeight / 2, buttonFontStyle)
  
  ctx.restore()
  ctx.restore()
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderFollowSubscribe(renderCtx, params as FollowSubscribeParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderFollowSubscribe(renderCtx, params as FollowSubscribeParams, renderCtx.progress)
}

const followSubscribeTemplate: Template = {
  id: 'follow-subscribe',
  name: 'Follow/Subscribe Button',
  category: 'Teks & Sosmed',
  description: 'Follow/subscribe button dengan avatar, nama, follower count, cursor click effect, state change morph',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'twitter', name: 'Twitter Style', params: { buttonColor: { r: 29, g: 161, b: 242, a: 1 }, borderColor: { r: 207, g: 217, b: 222, a: 1 } } },
    { id: 'instagram', name: 'Instagram Style', params: { buttonColor: { r: 255, g: 48, b: 85, a: 1 }, borderColor: { r: 219, g: 219, b: 219, a: 1 } } },
    { id: 'youtube', name: 'YouTube Style', params: { buttonColor: { r: 255, g: 0, b: 0, a: 1 }, borderColor: { r: 255, g: 255, b: 255, a: 0.2 } } },
  ],
}

export default followSubscribeTemplate