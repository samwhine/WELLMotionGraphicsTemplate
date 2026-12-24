import { registerTemplate, getAllTemplates, getTemplatesByCategory, getCategories, clearRegistry } from '@/engine/registry'

import iMessageTemplate from './chat/iMessage'
import whatsAppTemplate from './chat/WhatsApp'
import dmTemplate from './chat/DM'

import bannerTemplate from './notification/Banner'
import stackedTemplate from './notification/Stacked'
import incomingCallTemplate from './notification/IncomingCall'
import nowPlayingTemplate from './notification/NowPlaying'

import lowerThirdTemplate from './text/LowerThird'
import textRevealTemplate from './text/TextReveal'
import followSubscribeTemplate from './text/FollowSubscribe'
import counterTemplate from './text/Counter'

import gridTemplate from './collage/Grid'
import bentoTemplate from './collage/Bento'
import polaroidTemplate from './collage/Polaroid'
import filmStripTemplate from './collage/FilmStrip'
import carousel3DTemplate from './collage/Carousel3D'

import swipeCardsTemplate from './carousel/SwipeCards'
import loopMarqueeTemplate from './carousel/LoopMarquee'
import carouselFeedTemplate from './carousel/CarouselFeed'

import chartTemplate from './additional/Chart'
import mockupTemplate from './additional/Mockup'
import titleTemplate from './additional/Title'
import tutorialTemplate from './additional/Tutorial'
import backgroundLoopTemplate from './additional/BackgroundLoop'

import socialTemplates from './social/SocialTemplates'

// Device templates
import iPhoneTemplate from './device/iPhone'
import macBookTemplate from './device/MacBook'
import cameraTemplate from './device/Camera'
import folderTemplate from './device/Folder'

// Background templates
import { GradientMeshTemplate, GridBackgroundTemplate, DotWaveTemplate } from './background/BackgroundCollection'

export function registerAllTemplates(): void {
  clearRegistry()
  
  registerTemplate(iMessageTemplate)
  registerTemplate(whatsAppTemplate)
  registerTemplate(dmTemplate)
  
  registerTemplate(bannerTemplate)
  registerTemplate(stackedTemplate)
  registerTemplate(incomingCallTemplate)
  registerTemplate(nowPlayingTemplate)
  
  registerTemplate(lowerThirdTemplate)
  registerTemplate(textRevealTemplate)
  registerTemplate(followSubscribeTemplate)
  registerTemplate(counterTemplate)
  
  registerTemplate(gridTemplate)
  registerTemplate(bentoTemplate)
  registerTemplate(polaroidTemplate)
  registerTemplate(filmStripTemplate)
  registerTemplate(carousel3DTemplate)
  
  registerTemplate(swipeCardsTemplate)
  registerTemplate(loopMarqueeTemplate)
  registerTemplate(carouselFeedTemplate)
  
  registerTemplate(chartTemplate)
  registerTemplate(mockupTemplate)
  registerTemplate(titleTemplate)
  registerTemplate(tutorialTemplate)
  registerTemplate(backgroundLoopTemplate)
  
  // Device templates
  registerTemplate(iPhoneTemplate)
  registerTemplate(macBookTemplate)
  registerTemplate(cameraTemplate)
  registerTemplate(folderTemplate)
  
  // Background templates
  registerTemplate(GradientMeshTemplate)
  registerTemplate(GridBackgroundTemplate)
  registerTemplate(DotWaveTemplate)
  
  socialTemplates.forEach(t => registerTemplate(t))
}

export { getAllTemplates, getTemplatesByCategory, getCategories }
export { registerTemplate }
export type { Template } from '@/types/engine'