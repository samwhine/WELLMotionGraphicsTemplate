import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle, Rect } from '@/types/engine'
import { evaluateAnimation, lerp, lerpColor } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface SocialPlatform {
  id: string
  name: string
  color: Color
  icon: string
}

const socialPlatforms: SocialPlatform[] = [
  { id: 'instagram', name: 'Instagram', color: { r: 225, g: 48, b: 108, a: 1 }, icon: '📷' },
  { id: 'youtube', name: 'YouTube', color: { r: 255, g: 0, b: 0, a: 1 }, icon: '▶️' },
  { id: 'x', name: 'X (Twitter)', color: { r: 0, g: 0, b: 0, a: 1 }, icon: '𝕏' },
  { id: 'tiktok', name: 'TikTok', color: { r: 255, g: 0, b: 0, a: 1 }, icon: '🎵' },
  { id: 'whatsapp', name: 'WhatsApp', color: { r: 25, g: 195, b: 125, a: 1 }, icon: '💬' },
  { id: 'discord', name: 'Discord', color: { r: 88, g: 101, b: 242, a: 1 }, icon: '🎮' },
  { id: 'reddit', name: 'Reddit', color: { r: 255, g: 69, b: 0, a: 1 }, icon: '🤖' },
  { id: 'imessage', name: 'iMessage', color: { r: 0, g: 122, b: 255, a: 1 }, icon: '💬' },
]

function createSocialTemplate(platform: typeof socialPlatforms[0]) {
  const schema = {
    type: { key: 'type', label: 'Tipe Template', type: 'select' as const, default: 'profile', options: [
      { value: 'profile', label: 'Profile Card' },
      { value: 'follow', label: 'Follow Button' },
      { value: 'comment', label: 'Comment' },
      { value: 'story', label: 'Story' },
      { value: 'post', label: 'Post' },
      { value: 'dm', label: 'DM' },
      { value: 'notification', label: 'Notification' },
      { value: 'call', label: 'Incoming Call' },
      { value: 'subscribe', label: 'Subscribe' },
      { value: 'channel', label: 'Channel Card' },
      { value: 'chapter', label: 'Progress Chapter' },
      { value: 'like', label: 'Like Counter' },
      { value: 'caption', label: 'Caption Per Kata' },
      { value: 'post-card', label: 'Post Card' },
    ], group: 'Konten' },
    username: { key: 'username', label: 'Username', type: 'text' as const, default: 'johndoe', group: 'Konten' },
    displayName: { key: 'displayName', label: 'Display Name', type: 'text' as const, default: 'John Doe', group: 'Konten' },
    avatar: { key: 'avatar', label: 'Avatar (emoji/URL)', type: 'text' as const, default: '👤', group: 'Konten' },
    verified: { key: 'verified', label: 'Verified', type: 'boolean' as const, default: true, group: 'Konten' },
    followerCount: { key: 'followerCount', label: 'Follower Count', type: 'text' as const, default: '12.5K', group: 'Konten' },
    followingCount: { key: 'followingCount', label: 'Following Count', type: 'text' as const, default: '1,234', group: 'Konten' },
    bio: { key: 'bio', label: 'Bio', type: 'text' as const, default: 'Content creator | Designer', group: 'Konten' },
    postContent: { key: 'postContent', label: 'Post Content', type: 'text' as const, default: 'Just sharing this amazing moment!', group: 'Konten' },
    likesCount: { key: 'likesCount', label: 'Likes', type: 'text' as const, default: '1,234', group: 'Konten' },
    commentsCount: { key: 'commentsCount', label: 'Comments', type: 'text' as const, default: '56', group: 'Konten' },
    sharesCount: { key: 'sharesCount', label: 'Shares', type: 'text' as const, default: '12', group: 'Konten' },
    timestamp: { key: 'timestamp', label: 'Timestamp', type: 'text' as const, default: '2h ago', group: 'Konten' },
    backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
    cardColor: { key: 'cardColor', label: 'Warna Card', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
    textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 0, g: 0, b: 0, a: 1 }, group: 'Gaya' },
    accentColor: { key: 'accentColor', label: 'Warna Aksen', type: 'color' as const, default: platform.color, group: 'Gaya' },
    borderColor: { key: 'borderColor', label: 'Warna Border', type: 'color' as const, default: { r: 219, g: 219, b: 219, a: 1 }, group: 'Gaya' },
    fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 14, min: 10, max: 22, step: 1, group: 'Gaya' },
    titleFontSize: { key: 'titleFontSize', label: 'Ukuran Font Judul', type: 'number' as const, default: 18, min: 12, max: 28, step: 1, group: 'Gaya' },
    padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 16, min: 8, max: 48, step: 2, group: 'Layout' },
    borderRadius: { key: 'borderRadius', label: 'Radius Border', type: 'number' as const, default: 12, min: 4, max: 28, step: 1, group: 'Gaya' },
    animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
      { value: 'gentle', label: 'Lembut' },
      { value: 'firm', label: 'Tegas' },
      { value: 'bouncy', label: 'Memantul' },
    ], group: 'Animasi' },
  }

  const defaults = {
    type: 'profile',
    username: 'johndoe',
    displayName: 'John Doe',
    avatar: '👤',
    verified: true,
    followerCount: '12.5K',
    followingCount: '1,234',
    bio: 'Content creator | Designer',
    postContent: 'Just sharing this amazing moment!',
    likesCount: '1,234',
    commentsCount: '56',
    sharesCount: '12',
    timestamp: '2h ago',
    backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
    cardColor: { r: 255, g: 255, b: 255, a: 1 },
    textColor: { r: 0, g: 0, b: 0, a: 1 },
    accentColor: platform.color,
    borderColor: { r: 219, g: 219, b: 219, a: 1 },
    fontSize: 14,
    titleFontSize: 18,
    padding: 16,
    borderRadius: 12,
    animationPreset: 'gentle',
  }

  const animationPresets = {
    gentle: { type: 'spring' as const, duration: 0.5, bounce: 0.15 },
    firm: { type: 'spring' as const, duration: 0.35, bounce: 0.05 },
    bouncy: { type: 'spring' as const, duration: 0.5, bounce: 0.25 },
  }

  function getDuration(params: TemplateParams): number {
    return 3
  }

  function getAnimationConfig(preset: string) {
    return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
  }

  function renderSocial(renderCtx: RenderContext, t: number, params: any, assets: Map<string, TemplateAsset>): void {
    const { ctx, width, height } = renderCtx
    const { type, backgroundColor, cardColor, textColor, accentColor, borderColor, padding, borderRadius, fontSize, titleFontSize, avatar, username, displayName, verified, followerCount, followingCount, bio, postContent, likesCount, commentsCount, sharesCount, timestamp, animationPreset } = params
    
    const cardWidth = 320 as number
    const cardHeight = 400 as number
    
    drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
    
    const animConfig = getAnimationConfig(animationPreset)
    const easedProgress = evaluateAnimation(t / getDuration(params), animConfig)
    
    const centerX = width / 2
    const centerY = height / 2
    
    ctx.save()
    ctx.translate(centerX, centerY)
    ctx.scale(easedProgress, easedProgress)
    ctx.translate(-centerX, -centerY)
    
    const renderProfileCard = () => {
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(cardColor)
      ctx.fill()
      
      ctx.shadowColor = 'rgba(0, 0, 0, 0.08)'
      ctx.shadowOffsetX = 0
      ctx.shadowOffsetY = 8
      ctx.shadowBlur = 24
      ctx.strokeStyle = colorToString(borderColor)
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.shadowColor = 'transparent'
      
      const avatarSize = 80
      const avatarX = x + (cardWidth - avatarSize) / 2
      const avatarY = y + 20
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      if (verified) {
        const badgeSize = 20
        const badgeX = avatarX + avatarSize - badgeSize + 2
        const badgeY = avatarY + avatarSize - badgeSize + 2
        ctx.fillStyle = colorToString(accentColor)
        ctx.beginPath()
        ctx.arc(badgeX + badgeSize / 2, badgeY + badgeSize / 2, badgeSize / 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.font = `${badgeSize * 0.6}px "Noto Color Emoji"`
        ctx.fillStyle = '#fff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('✓', badgeX + badgeSize / 2, badgeY + badgeSize / 2)
      }
      
      const nameY = avatarY + avatarSize + 16
      const nameFontStyle = {
        family: 'Inter',
        size: titleFontSize,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, x + cardWidth / 2, nameY, nameFontStyle)
      
      const userFontStyle = {
        family: 'Inter',
        size: fontSize,
        weight: 400,
        lineHeight: 1.4,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.6 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `@${username}`, x + cardWidth / 2, nameY + titleFontSize * 1.3 + 4, userFontStyle)
      
      const statsY = nameY + titleFontSize * 1.3 + fontSize * 1.4 + 20
      const statFontStyle = {
        family: 'Inter',
        size: 16,
        weight: 600,
        lineHeight: 1.2,
        letterSpacing: -0.02,
        color: textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      const statLabelFontStyle = {
        family: 'Inter',
        size: 12,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.5 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      
      const statWidth = 93.33333333333333 as number
      (['Posts', 'Followers', 'Following'] as const).forEach((label, i) => {
        const statX = x + 20 + i * statWidth
        drawText(ctx, i === 0 ? '0' : (i === 1 ? followerCount : followingCount), statX + statWidth / 2, statsY, statFontStyle)
        drawText(ctx, label, statX + statWidth / 2, statsY + 20, statLabelFontStyle)
      })
      
      const bioY = statsY + 50
      const bioFontStyle = {
        family: 'Inter',
        size: fontSize,
        weight: 400,
        lineHeight: 1.5,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.8 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, bio, x + cardWidth / 2, bioY, bioFontStyle)
    }
    
    const renderFollowButton = () => {
      const btnWidth = 200
      const btnHeight = 48
      const x = centerX - btnWidth / 2
      const y = centerY - btnHeight / 2
      
      drawRoundedRect(ctx, x, y, btnWidth, btnHeight, borderRadius)
      ctx.fillStyle = colorToString(accentColor)
      ctx.fill()
      
      const btnFontStyle = {
        family: 'Inter',
        size: fontSize + 2,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'center' as const,
        baseline: 'middle' as const,
      }
      drawText(ctx, 'Follow', x + btnWidth / 2, y + btnHeight / 2, btnFontStyle)
    }
    
    const renderComment = () => {
      const cardWidth = 360
      const cardHeight = 140
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(cardColor)
      ctx.fill()
      
      const avatarSize = 32
      const avatarX = x + 16
      const avatarY = y + 16
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameX = avatarX + avatarSize + 12
      const nameY = avatarY
      const nameFontStyle = {
        family: 'Inter',
        size: 15,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, nameX, nameY, nameFontStyle)
      
      const timeFontStyle = {
        family: 'Inter',
        size: 11,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.5 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, timestamp, nameX, nameY + 15 * 1.3 + 2, timeFontStyle)
      
      const commentFontStyle = {
        family: 'Inter',
        size: fontSize,
        weight: 400,
        lineHeight: 1.5,
        letterSpacing: -0.01,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, postContent, nameX, nameY + 15 * 1.3 + 11 * 1.3 + 8, commentFontStyle)
      
      const actionY = y + cardHeight - 32
      const actionFontStyle = {
        family: 'Inter',
        size: 13,
        weight: 500,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: accentColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `❤️ ${likesCount}  💬 ${commentsCount}`, x + 16, actionY, actionFontStyle)
    }
    
    const renderStory = () => {
      const cardWidth = 120
      const cardHeight = 200
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, cardWidth / 2)
      ctx.fillStyle = '#f0f0f0'
      ctx.fill()
      
      const gradient = ctx.createLinearGradient(x, y, x, y + cardHeight)
      gradient.addColorStop(0, '#ff6b6b')
      gradient.addColorStop(0.5, '#f9c74f')
      gradient.addColorStop(1, '#4ecdc4')
      ctx.strokeStyle = gradient
      ctx.lineWidth = 3
      ctx.stroke()
      
      const avatarSize = 60
      const avatarX = x + (cardWidth - avatarSize) / 2
      const avatarY = y + 16
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameFontStyle = {
        family: 'Inter',
        size: 11,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, username, x + cardWidth / 2, y + cardHeight - 24, nameFontStyle)
    }
    
    const renderPost = () => {
      const cardWidth = 360
      const cardHeight = 500
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(cardColor)
      ctx.fill()
      
      const avatarSize = 36
      const avatarX = x + 16
      const avatarY = y + 16
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameX = avatarX + avatarSize + 12
      const nameY = avatarY + 2
      const nameFontStyle = {
        family: 'Inter',
        size: 15,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, nameX, nameY, nameFontStyle)
      
      const timeFontStyle = {
        family: 'Inter',
        size: 11,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.5 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, timestamp, nameX, nameY + 15 * 1.3 + 2, timeFontStyle)
      
      const postImageY = avatarY + avatarSize + 16
      const postImageHeight = 300
      drawRoundedRect(ctx, x + 16, postImageY, cardWidth - 32, postImageHeight, borderRadius - 4)
      ctx.fillStyle = '#f0f0f0'
      ctx.fill()
      ctx.font = `${Math.min(cardWidth - 32, postImageHeight) * 0.2}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🖼️', x + cardWidth / 2, postImageY + postImageHeight / 2)
      
      const actionsY = postImageY + postImageHeight + 16
      const actionFontStyle = {
        family: 'Inter',
        size: 18,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `❤️ ${likesCount}   💬 ${commentsCount}   🔁 ${sharesCount}`, x + 16, actionsY, actionFontStyle)
      
      const captionY = actionsY + 36
      const captionFontStyle = {
        family: 'Inter',
        size: fontSize,
        weight: 400,
        lineHeight: 1.5,
        letterSpacing: -0.01,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `${displayName} ${postContent}`, x + 16, captionY, captionFontStyle)
    }
    
    const renderDM = () => {
      const cardWidth = 340
      const cardHeight = 180
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(cardColor)
      ctx.fill()
      
      const avatarSize = 44
      const avatarX = x + 16
      const avatarY = y + 16
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameX = avatarX + avatarSize + 12
      const nameY = avatarY + 2
      const nameFontStyle = {
        family: 'Inter',
        size: 16,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, nameX, nameY, nameFontStyle)
      
      const msgFontStyle = {
        family: 'Inter',
        size: fontSize,
        weight: 400,
        lineHeight: 1.5,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.8 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, postContent, nameX, nameY + 16 * 1.3 + 4, msgFontStyle)
      
      const timeY = y + cardHeight - 24
      const timeFontStyle = {
        family: 'Inter',
        size: 11,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.5 },
        align: 'right' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, timestamp, x + cardWidth - 16, timeY, timeFontStyle)
    }
    
    const renderNotification = () => {
      const cardWidth = 360
      const cardHeight = 100
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(accentColor)
      ctx.fill()
      
      const iconX = x + 16
      const iconY = y + (cardHeight - 48) / 2
      ctx.font = `32px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🔔', iconX + 24, iconY + 24)
      
      const notifX = iconX + 48 + 12
      const notifY = y + 16
      const titleFontStyle = {
        family: 'Inter',
        size: 15,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, notifX, notifY, titleFontStyle)
      
      const msgFontStyle = {
        family: 'Inter',
        size: 13,
        weight: 400,
        lineHeight: 1.4,
        letterSpacing: -0.01,
        color: { r: 255, g: 255, b: 255, a: 0.9 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, postContent, notifX, notifY + 15 * 1.3 + 4, msgFontStyle)
    }
    
    const renderCall = () => {
      const cardWidth = 340
      const cardHeight = 480
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = '#000'
      ctx.fill()
      
      const avatarSize = 140
      const avatarX = x + (cardWidth - avatarSize) / 2
      const avatarY = y + 40
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#1a1a2e'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameY = avatarY + avatarSize + 24
      const nameFontStyle = {
        family: 'Inter',
        size: 32,
        weight: 600,
        lineHeight: 1.2,
        letterSpacing: -0.02,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, x + cardWidth / 2, nameY, nameFontStyle)
      
      const labelFontStyle = {
        family: 'Inter',
        size: 14,
        weight: 400,
        lineHeight: 1.4,
        letterSpacing: -0.01,
        color: { r: 255, g: 255, b: 255, a: 0.7 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, 'Incoming Call', x + cardWidth / 2, nameY + 32 * 1.2 + 8, labelFontStyle)
      
      const buttonY = y + cardHeight - 180
      const buttonWidth = 120
      const buttonHeight = 120
      const declineX = x + (cardWidth - buttonWidth * 2 - 60) / 2
      const acceptX = declineX + buttonWidth + 60
      
      ctx.fillStyle = '#ff3b30'
      ctx.beginPath()
      ctx.arc(declineX + buttonWidth / 2, buttonY + buttonHeight / 2, buttonWidth / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = `${24}px "Noto Color Emoji"`
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('📞', declineX + buttonWidth / 2, buttonY + buttonHeight / 2)
      
      const pulseScale = 1 + Math.sin(renderCtx.time * 3) * 0.1
      ctx.save()
      ctx.translate(acceptX + buttonWidth / 2, buttonY + buttonHeight / 2)
      ctx.scale(pulseScale, pulseScale)
      ctx.translate(-(acceptX + buttonWidth / 2), -(buttonY + buttonHeight / 2))
      ctx.fillStyle = '#34c759'
      ctx.beginPath()
      ctx.arc(acceptX + buttonWidth / 2, buttonY + buttonHeight / 2, buttonWidth / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = `${28}px "Noto Color Emoji"`
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('📞', acceptX + buttonWidth / 2, buttonY + buttonHeight / 2)
      ctx.restore()
    }
    
    const renderSubscribe = () => {
      const cardWidth = 280
      const cardHeight = 140
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(accentColor)
      ctx.fill()
      
      const btnFontStyle = {
        family: 'Inter',
        size: fontSize + 4,
        weight: 700,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'center' as const,
        baseline: 'middle' as const,
      }
      drawText(ctx, 'SUBSCRIBE', x + cardWidth / 2, y + cardHeight / 2 - 16, btnFontStyle)
      
      const bellFontStyle = {
        family: 'Inter',
        size: 32,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'center' as const,
        baseline: 'middle' as const,
      }
      drawText(ctx, '🔔', x + cardWidth / 2, y + cardHeight / 2 + 24, bellFontStyle)
    }
    
    const renderChannel = () => {
      const cardWidth = 360
      const cardHeight = 220
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(cardColor)
      ctx.fill()
      
      const bannerHeight = 80
      const gradient = ctx.createLinearGradient(x, y, x, y + bannerHeight)
      gradient.addColorStop(0, '#ff0000')
      gradient.addColorStop(1, '#cc0000')
      ctx.fillStyle = gradient
      drawRoundedRect(ctx, x, y, cardWidth, bannerHeight, borderRadius)
      ctx.fill()
      
      const avatarSize = 70
      const avatarX = x + (cardWidth - avatarSize) / 2
      const avatarY = y + bannerHeight - avatarSize / 2
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#f0f0f0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameY = avatarY + avatarSize / 2 + 20
      const nameFontStyle = {
        family: 'Inter',
        size: 20,
        weight: 700,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, x + cardWidth / 2, nameY, nameFontStyle)
      
      const subFontStyle = {
        family: 'Inter',
        size: 14,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.6 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `${followerCount} subscribers`, x + cardWidth / 2, nameY + 20 * 1.3 + 8, subFontStyle)
    }
    
    const renderChapter = () => {
      const cardWidth = 500
      const cardHeight = 120
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = '#000'
      ctx.fill()
      
      const progressHeight = 4
      const progressY = y + cardHeight - 40
      const progressWidth = cardWidth - 40
      const progressX = x + 20
      
      drawRoundedRect(ctx, progressX, progressY, progressWidth, progressHeight, progressHeight / 2)
      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      ctx.fill()
      
      drawRoundedRect(ctx, progressX, progressY, progressWidth * 0.65, progressHeight, progressHeight / 2)
      ctx.fillStyle = '#ff0000'
      ctx.fill()
      
      const timeFontStyle = {
        family: 'Inter',
        size: 14,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, '12:34', x + 20, progressY - 30, timeFontStyle)
      drawText(ctx, '45:00', x + cardWidth - 20, progressY - 30, { ...timeFontStyle, align: 'right' })
      
      const titleFontStyle = {
        family: 'Inter',
        size: 18,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, 'Chapter 3: The Final Battle', x + 20, y + 20, titleFontStyle)
    }
    
    const renderLike = () => {
      const cardWidth = 140
      const cardHeight = 140
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, cardWidth / 2)
      ctx.fillStyle = accentColor.r === 255 && accentColor.g === 0 ? '#ff0000' : '#000'
      ctx.fill()
      
      const pulseScale = 1 + Math.sin(renderCtx.time * 3) * 0.2
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.scale(pulseScale, pulseScale)
      ctx.translate(-centerX, -centerY)
      
      ctx.font = `64px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('❤️', centerX, centerY)
      ctx.restore()
      
      const countFontStyle = {
        family: 'Inter',
        size: 24,
        weight: 700,
        lineHeight: 1.2,
        letterSpacing: -0.02,
        color: { r: 255, g: 255, b: 255, a: 1 },
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, likesCount, centerX, centerY + 50, countFontStyle)
    }
    
    const renderCaption = () => {
      const words = postContent.split(' ')
      const centerX = width / 2
      const centerY = height / 2
      const fontSize = 32
      
      words.forEach((word: string, index: number) => {
        const wordStartTime = index * 0.15
        const wordProgress = Math.max(0, Math.min(1, (t / getDuration(params) - wordStartTime) / 0.15))
        const easedProgress = evaluateAnimation(wordProgress, { type: 'spring', duration: 0.4, bounce: 0.2 })
        
        const scale = 0.5 + 0.5 * easedProgress
        const opacity = easedProgress
        const blur = (1 - easedProgress) * 10
        
        ctx.save()
        ctx.globalAlpha = opacity
        ctx.translate(centerX, centerY)
        ctx.scale(scale, scale)
        ctx.filter = `blur(${blur}px)`
        
        const fontStyle = {
          family: 'Inter',
          size: fontSize,
          weight: 700,
          lineHeight: 1.2,
          letterSpacing: -0.02,
          color: textColor,
          align: 'center' as const,
          baseline: 'middle' as const,
        }
        
        const wordWidth = ctx.measureText(word).width
        const xPos = -wordWidth / 2 + index * (wordWidth + 10)
        
        drawText(ctx, word, xPos, 0, fontStyle)
        
        ctx.restore()
      })
    }
    
    const renderPostCard = () => {
      const cardWidth = 360
      const cardHeight = 480
      const x = centerX - cardWidth / 2
      const y = centerY - cardHeight / 2
      
      drawRoundedRect(ctx, x, y, cardWidth, cardHeight, borderRadius)
      ctx.fillStyle = colorToString(cardColor)
      ctx.fill()
      
      const avatarSize = 36
      const avatarX = x + 16
      const avatarY = y + 16
      
      ctx.save()
      ctx.beginPath()
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#e0e0e0'
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize)
      ctx.font = `${avatarSize * 0.5}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(avatar, avatarX + avatarSize / 2, avatarY + avatarSize / 2)
      ctx.restore()
      
      const nameX = avatarX + avatarSize + 12
      const nameY = avatarY + 2
      const nameFontStyle = {
        family: 'Inter',
        size: 15,
        weight: 600,
        lineHeight: 1.3,
        letterSpacing: -0.02,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, displayName, nameX, nameY, nameFontStyle)
      
      const timeFontStyle = {
        family: 'Inter',
        size: 11,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: { ...textColor, a: 0.5 },
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, timestamp, nameX, nameY + 15 * 1.3 + 2, timeFontStyle)
      
      const postImageY = avatarY + avatarSize + 16
      const postImageHeight = 280
      drawRoundedRect(ctx, x + 16, postImageY, cardWidth - 32, postImageHeight, borderRadius - 4)
      ctx.fillStyle = '#f0f0f0'
      ctx.fill()
      ctx.font = `${Math.min(cardWidth - 32, postImageHeight) * 0.2}px "Noto Color Emoji"`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🖼️', x + cardWidth / 2, postImageY + postImageHeight / 2)
      
      const actionsY = postImageY + postImageHeight + 16
      const actionFontStyle = {
        family: 'Inter',
        size: 18,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `❤️ ${likesCount}   💬 ${commentsCount}   🔁 ${sharesCount}`, x + 16, actionsY, actionFontStyle)
      
      const captionY = actionsY + 36
      const captionFontStyle = {
        family: 'Inter',
        size: fontSize,
        weight: 400,
        lineHeight: 1.5,
        letterSpacing: -0.01,
        color: textColor,
        align: 'left' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, `${displayName} ${postContent}`, x + 16, captionY, captionFontStyle)
    }
    
    switch (type) {
      case 'profile':
        renderProfileCard()
        break
      case 'follow':
        renderFollowButton()
        break
      case 'comment':
        renderComment()
        break
      case 'story':
        renderStory()
        break
      case 'post':
        renderPost()
        break
      case 'dm':
        renderDM()
        break
      case 'notification':
        renderNotification()
        break
      case 'call':
        renderCall()
        break
      case 'subscribe':
        renderSubscribe()
        break
      case 'channel':
        renderChannel()
        break
      case 'chapter':
        renderChapter()
        break
      case 'like':
        renderLike()
        break
      case 'caption':
        renderCaption()
        break
      case 'post-card':
        renderPostCard()
        break
    }
    
    ctx.restore()
  }

  const template: Template = {
    id: platform.id,
    name: platform.name,
    category: 'Sosmed',
    description: `${platform.name} style templates: profile, follow, comment, story, post, DM, notification, call, subscribe, channel, chapter, like, caption, post-card`,
    schema,
    defaults,
    getDuration,
    render: renderSocial,
    thumbnail: (ctx, params, assets) => renderSocial({ ...ctx }, 1, params, new Map()),
    presets: [
      { id: 'profile', name: 'Profile Card', params: { type: 'profile' } },
      { id: 'follow', name: 'Follow Button', params: { type: 'follow' } },
      { id: 'comment', name: 'Comment', params: { type: 'comment' } },
      { id: 'story', name: 'Story', params: { type: 'story' } },
      { id: 'post', name: 'Post', params: { type: 'post' } },
      { id: 'dm', name: 'DM', params: { type: 'dm' } },
    ],
  }

  return template
}

const socialTemplates = socialPlatforms.map(createSocialTemplate)

export default socialTemplates