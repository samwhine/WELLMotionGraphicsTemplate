export type Ratio = '16:9' | '9:16' | '1:1' | '4:5'
export type FPS = 30 | 60
export type Resolution = '1080p'
export type BackgroundType = 'transparent' | 'color' | 'gradient' | 'image'

export interface Size {
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Color {
  r: number
  g: number
  b: number
  a: number
}

export interface GradientStop {
  color: Color
  position: number
}

export interface Gradient {
  type: 'linear' | 'radial'
  stops: GradientStop[]
  angle?: number
  center?: Point
  radius?: number
}

export interface Background {
  type: BackgroundType
  color?: Color
  gradient?: Gradient
  image?: string
  fit?: 'cover' | 'contain' | 'fill' | 'none'
  position?: Point
}

export interface Shadow {
  color: Color
  offsetX: number
  offsetY: number
  blur: number
  spread?: number
}

export interface FontStyle {
  family: string
  size: number
  weight: number
  lineHeight: number
  letterSpacing: number
  color: Color
  align: 'left' | 'center' | 'right'
  baseline: 'top' | 'middle' | 'bottom'
}

export interface Transform {
  x: number
  y: number
  scaleX: number
  scaleY: number
  rotation: number
  opacity: number
}

export interface SpringConfig {
  type: 'spring'
  duration: number
  bounce: number
}

export interface EasingConfig {
  type: 'easing'
  easing: string
  duration: number
}

export type AnimationConfig = SpringConfig | EasingConfig

export interface Animation {
  enter: AnimationConfig
  exit: AnimationConfig
  delay: number
}

export interface Keyframe<T> {
  time: number
  value: T
  easing?: string
}

export interface AnimatedValue<T> {
  keyframes: Keyframe<T>[]
}

export interface TemplateSchemaField {
  key: string
  label: string
  type: 'text' | 'number' | 'color' | 'select' | 'font' | 'image' | 'boolean' | 'array' | 'gradient' | 'shadow'
  default: unknown
  options?: { value: string; label: string }[]
  min?: number
  max?: number
  step?: number
  description?: string
  group?: string
  dependsOn?: string
  condition?: (value: unknown) => boolean
}

export interface TemplateSchema {
  [key: string]: TemplateSchemaField
}

export interface TemplateDefaults {
  [key: string]: unknown
}

export interface TemplateAsset {
  id: string
  type: 'image' | 'video' | 'audio' | 'font'
  url: string
  name: string
  width?: number
  height?: number
  duration?: number
}

export interface RenderContext {
  canvas: OffscreenCanvas | HTMLCanvasElement
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
  width: number
  height: number
  ratio: Ratio
  fps: FPS
  duration: number
  background: Background
  assets: Map<string, TemplateAsset>
  time: number
  progress: number
  frame: number
  totalFrames: number
  isExport: boolean
  seed: number
}

export interface TemplateParams {
  [key: string]: unknown
  ratio: Ratio
  resolution: Resolution
  fps: FPS
  duration: number
  background: Background
  seed: number
}

export interface Template {
  id: string
  name: string
  category: string
  description: string
  schema: TemplateSchema
  defaults: TemplateDefaults
  getDuration: (params: TemplateParams) => number
  render: (ctx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>) => void
  thumbnail?: (ctx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>) => void
  presets?: TemplatePreset[]
}

export interface TemplatePreset {
  id: string
  name: string
  params: Partial<TemplateParams>
}

export interface ExportOptions {
  format: 'mp4' | 'webm' | 'png-sequence' | 'png' | 'jpg'
  codec?: 'h264' | 'vp9' | 'vp8'
  quality?: number
  bitrate?: number
  transparent?: boolean
  includeAudio?: boolean
}

export interface ExportProgress {
  stage: 'preparing' | 'encoding' | 'finalizing' | 'complete' | 'error'
  progress: number
  message: string
  framesEncoded?: number
  totalFrames?: number
  error?: string
}

export interface PresetFile {
  version: number
  templateId: string
  params: TemplateParams
  createdAt: number
  name: string
}

export interface StudioProject {
  version: number
  name: string
  createdAt: number
  updatedAt: number
  duration: number
  fps: FPS
  ratio: Ratio
  resolution: Resolution
  background: Background
  tracks: StudioTrack[]
  seed: number
}

export interface StudioTrack {
  id: string
  name: string
  type: 'template' | 'video' | 'image' | 'text' | 'audio'
  visible: boolean
  locked: boolean
  clips: StudioClip[]
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion'
  opacity?: number
  solo?: boolean
  mute?: boolean
}

export interface StudioClip {
  id: string
  trackId: string
  startTime: number
  duration: number
  sourceStart: number
  sourceDuration: number
  assetId?: string
  templateId?: string
  templateParams?: TemplateParams
  textContent?: string
  transform: AnimatedValue<Transform>
  opacity: AnimatedValue<number>
  volume: AnimatedValue<number>
  muted: boolean
  effects: StudioEffect[]
}

export interface StudioEffect {
  id: string
  type: string
  params: Record<string, unknown>
  enabled: boolean
  keyframes?: AnimatedValue<unknown>
}

export interface EngineState {
  currentTemplate: Template | null
  params: TemplateParams
  assets: Map<string, TemplateAsset>
  isPlaying: boolean
  currentTime: number
  duration: number
  fps: FPS
  ratio: Ratio
  resolution: Resolution
  background: Background
  seed: number
  presetName: string
}

export interface EditorState {
  mode: 'template' | 'studio'
  studioProject: StudioProject | null
  selectedClipId: string | null
  selectedTrackId: string | null
  playhead: number
  zoom: number
  showSafeArea: boolean
  showGrid: boolean
  history: StudioProject[]
  historyIndex: number
}