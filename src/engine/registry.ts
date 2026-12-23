import type { Template, TemplateParams, TemplateAsset } from '@/types/engine'

const templates = new Map<string, Template>()

export function registerTemplate(template: Template): void {
  if (templates.has(template.id)) {
    console.warn(`Template ${template.id} already registered, overwriting`)
  }
  templates.set(template.id, template)
}

export function getTemplate(id: string): Template | undefined {
  return templates.get(id)
}

export function getAllTemplates(): Template[] {
  return Array.from(templates.values())
}

export function getTemplatesByCategory(category: string): Template[] {
  return Array.from(templates.values()).filter(t => t.category === category)
}

export function getCategories(): string[] {
  const categories = new Set<string>()
  templates.forEach(t => categories.add(t.category))
  return Array.from(categories).sort()
}

export function unregisterTemplate(id: string): boolean {
  return templates.delete(id)
}

export function clearRegistry(): void {
  templates.clear()
}

export async function renderTemplateToCanvas(
  template: Template,
  params: TemplateParams,
  assets: Map<string, TemplateAsset>,
  canvas: OffscreenCanvas | HTMLCanvasElement,
  frame: number
): Promise<void> {
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) throw new Error('Failed to get canvas context')
  const ctx2d = ctx as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D
  
  const { width, height } = canvas
  const duration = template.getDuration(params)
  const fps = params.fps
  const totalFrames = Math.ceil(duration * fps)
  const t = frame / fps
  const progress = frame / totalFrames
  
  const renderCtx = {
    canvas,
    ctx: ctx2d,
    width,
    height,
    ratio: params.ratio,
    fps,
    duration,
    background: params.background,
    assets,
    time: t,
    progress,
    frame,
    totalFrames,
    isExport: true,
    seed: params.seed,
  }
  
  ctx2d.clearRect(0, 0, width, height)
  template.render(renderCtx, t, params, assets)
}

export function createDefaultParams(template: Template): TemplateParams {
  const defaults = template.defaults as Record<string, unknown>
  return {
    ratio: '16:9',
    resolution: '1080p',
    fps: 30,
    duration: template.getDuration(defaults as TemplateParams),
    background: { type: 'transparent' },
    seed: Date.now(),
    ...defaults,
  } as TemplateParams
}