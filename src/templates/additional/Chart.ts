import type { Template, TemplateParams, TemplateAsset, RenderContext, Color, FontStyle } from '@/types/engine'
import { evaluateAnimation, lerp } from '@/engine/animation'
import { drawBackground, drawRoundedRect, drawText, measureText, colorToString, colorToHex } from '@/engine/canvas'

interface ChartDataPoint {
  label: string
  value: number
  color?: Color
}

interface ChartParams extends TemplateParams {
  type: 'bar' | 'line' | 'donut' | 'candlestick' | 'progress-ring'
  data: ChartDataPoint[]
  backgroundColor: Color
  gridColor: Color
  textColor: Color
  animationPreset: 'gentle' | 'firm' | 'bouncy' | 'linear'
  showGrid: boolean
  showLabels: boolean
  showValues: boolean
  barRadius: number
  lineWidth: number
  lineTension: number
  donutThickness: number
  progressRingValue: number
  fontSize: number
  padding: number
}

const schema = {
  type: { key: 'type', label: 'Tipe Chart', type: 'select' as const, default: 'bar', options: [
    { value: 'bar', label: 'Bar Chart' },
    { value: 'line', label: 'Line Chart' },
    { value: 'donut', label: 'Donut Chart' },
    { value: 'candlestick', label: 'Candlestick' },
    { value: 'progress-ring', label: 'Progress Ring' },
  ], group: 'Konten' },
  data: { key: 'data', label: 'Data', type: 'array' as const, default: [
    { label: 'Jan', value: 65, color: { r: 0, g: 122, b: 255, a: 1 } },
    { label: 'Feb', value: 78, color: { r: 52, g: 199, b: 89, a: 1 } },
    { label: 'Mar', value: 92, color: { r: 255, g: 149, b: 0, a: 1 } },
    { label: 'Apr', value: 58, color: { r: 255, g: 59, b: 48, a: 1 } },
    { label: 'May', value: 87, color: { r: 88, g: 86, b: 214, a: 1 } },
    { label: 'Jun', value: 73, color: { r: 175, g: 82, b: 222, a: 1 } },
  ], group: 'Konten' },
  backgroundColor: { key: 'backgroundColor', label: 'Background', type: 'color' as const, default: { r: 255, g: 255, b: 255, a: 1 }, group: 'Gaya' },
  gridColor: { key: 'gridColor', label: 'Warna Grid', type: 'color' as const, default: { r: 229, g: 229, b: 234, a: 1 }, group: 'Gaya' },
  textColor: { key: 'textColor', label: 'Warna Teks', type: 'color' as const, default: { r: 60, g: 60, b: 60, a: 1 }, group: 'Gaya' },
  animationPreset: { key: 'animationPreset', label: 'Preset Animasi', type: 'select' as const, default: 'gentle', options: [
    { value: 'gentle', label: 'Lembut' },
    { value: 'firm', label: 'Tegas' },
    { value: 'bouncy', label: 'Memantul' },
    { value: 'linear', label: 'Linear' },
  ], group: 'Animasi' },
  showGrid: { key: 'showGrid', label: 'Tampilkan Grid', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showLabels: { key: 'showLabels', label: 'Tampilkan Label', type: 'boolean' as const, default: true, group: 'Tampilan' },
  showValues: { key: 'showValues', label: 'Tampilkan Nilai', type: 'boolean' as const, default: true, group: 'Tampilan' },
  barRadius: { key: 'barRadius', label: 'Radius Bar', type: 'number' as const, default: 4, min: 0, max: 16, step: 1, group: 'Gaya' },
  lineWidth: { key: 'lineWidth', label: 'Ketebalan Garis', type: 'number' as const, default: 3, min: 1, max: 8, step: 1, group: 'Gaya' },
  lineTension: { key: 'lineTension', label: 'Tension Garis', type: 'number' as const, default: 0.4, min: 0, max: 1, step: 0.1, group: 'Gaya' },
  donutThickness: { key: 'donutThickness', label: 'Ketebalan Donut', type: 'number' as const, default: 24, min: 8, max: 64, step: 2, group: 'Gaya' },
  progressRingValue: { key: 'progressRingValue', label: 'Nilai Progress (0-1)', type: 'number' as const, default: 0.75, min: 0, max: 1, step: 0.01, group: 'Konten' },
  fontSize: { key: 'fontSize', label: 'Ukuran Font', type: 'number' as const, default: 12, min: 8, max: 20, step: 1, group: 'Gaya' },
  padding: { key: 'padding', label: 'Padding', type: 'number' as const, default: 40, min: 16, max: 100, step: 4, group: 'Layout' },
}

const defaults = {
  type: 'bar',
  data: [
    { label: 'Jan', value: 65, color: { r: 0, g: 122, b: 255, a: 1 } },
    { label: 'Feb', value: 78, color: { r: 52, g: 199, b: 89, a: 1 } },
    { label: 'Mar', value: 92, color: { r: 255, g: 149, b: 0, a: 1 } },
    { label: 'Apr', value: 58, color: { r: 255, g: 59, b: 48, a: 1 } },
    { label: 'May', value: 87, color: { r: 88, g: 86, b: 214, a: 1 } },
    { label: 'Jun', value: 73, color: { r: 175, g: 82, b: 222, a: 1 } },
  ],
  backgroundColor: { r: 255, g: 255, b: 255, a: 1 },
  gridColor: { r: 229, g: 229, b: 234, a: 1 },
  textColor: { r: 60, g: 60, b: 60, a: 1 },
  animationPreset: 'gentle',
  showGrid: true,
  showLabels: true,
  showValues: true,
  barRadius: 4,
  lineWidth: 3,
  lineTension: 0.4,
  donutThickness: 24,
  progressRingValue: 0.75,
  fontSize: 12,
  padding: 40,
}

const animationPresets = {
  gentle: { type: 'spring' as const, duration: 0.6, bounce: 0.15 },
  firm: { type: 'spring' as const, duration: 0.4, bounce: 0.05 },
  bouncy: { type: 'spring' as const, duration: 0.6, bounce: 0.25 },
  linear: { type: 'easing' as const, easing: 'linear', duration: 1 },
}

function getDuration(params: TemplateParams): number {
  return 4
}

function getAnimationConfig(preset: string) {
  return animationPresets[preset as keyof typeof animationPresets] || animationPresets.gentle
}

function drawBarChart(renderCtx: RenderContext, params: ChartParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { data, backgroundColor, gridColor, textColor, showGrid, showLabels, showValues, barRadius, padding, fontSize } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  const startX = padding
  const startY = padding + chartHeight
  
  const maxValue = Math.max(...params.data.map(d => d.value))
  const barCount = params.data.length
  const barWidth = (chartWidth - (barCount + 1) * 12) / barCount
  const barGap = 12
  
  if (params.showGrid) {
    ctx.strokeStyle = colorToString(params.gridColor)
    ctx.lineWidth = 1
    for (let i = 0; i <= 5; i++) {
      const y = startY - (chartHeight / 5) * i
      ctx.beginPath()
      ctx.moveTo(startX, y)
      ctx.lineTo(startX + chartWidth, y)
      ctx.stroke()
    }
  }
  
  params.data.forEach((point, index) => {
    const barHeight = (point.value / maxValue) * chartHeight * easedProgress
    const x = startX + barGap + index * (barWidth + barGap)
    const y = startY - barHeight
    
    const barColor = point.color || { r: 0, g: 122, b: 255, a: 1 }
    
    drawRoundedRect(ctx, x, y, barWidth, barHeight, params.barRadius)
    ctx.fillStyle = colorToString(barColor)
    ctx.fill()
    
    if (params.showValues) {
      const valueFontStyle = {
        family: 'Inter',
        size: params.fontSize,
        weight: 600,
        lineHeight: 1.2,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'center' as const,
        baseline: 'bottom' as const,
      }
      drawText(ctx, point.value.toString(), x + barWidth / 2, y - 4, valueFontStyle)
    }
    
    if (params.showLabels) {
      const labelFontStyle = {
        family: 'Inter',
        size: params.fontSize,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, point.label, x + barWidth / 2, startY + 8, labelFontStyle)
    }
  })
}

function drawLineChart(renderCtx: RenderContext, params: ChartParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { data, backgroundColor, gridColor, textColor, showGrid, showLabels, showValues, lineWidth, lineTension, padding, fontSize } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  const startX = padding
  const startY = padding + chartHeight
  
  const maxValue = Math.max(...params.data.map(d => d.value))
  const minValue = Math.min(...params.data.map(d => d.value))
  const valueRange = maxValue - minValue || 1
  
  if (params.showGrid) {
    ctx.strokeStyle = colorToString(params.gridColor)
    ctx.lineWidth = 1
    for (let i = 0; i <= 5; i++) {
      const y = startY - (chartHeight / 5) * i
      ctx.beginPath()
      ctx.moveTo(startX, y)
      ctx.lineTo(startX + chartWidth, y)
      ctx.stroke()
    }
  }
  
  const points = params.data.map((point, index) => ({
    x: startX + (chartWidth / (params.data.length - 1)) * index,
    y: startY - ((point.value - minValue) / valueRange) * chartHeight * easedProgress,
    value: point.value,
    label: point.label,
    color: point.color || { r: 0, g: 122, b: 255, a: 1 },
  }))
  
  ctx.strokeStyle = colorToString(points[0].color)
  ctx.lineWidth = params.lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2
    const yc = (points[i].y + points[i + 1].y) / 2
    ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc)
  }
  
  ctx.quadraticCurveTo(
    points[points.length - 2].x,
    points[points.length - 2].y,
    points[points.length - 1].x,
    points[points.length - 1].y
  )
  ctx.stroke()
  
  points.forEach((point, index) => {
    const pointColor = params.data[index].color || { r: 0, g: 122, b: 255, a: 1 }
    
    ctx.beginPath()
    ctx.arc(point.x, point.y, 6, 0, Math.PI * 2)
    ctx.fillStyle = colorToString(pointColor)
    ctx.fill()
    
    ctx.beginPath()
    ctx.arc(point.x, point.y, 3, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    
    if (params.showValues) {
      const valueFontStyle = {
        family: 'Inter',
        size: params.fontSize,
        weight: 600,
        lineHeight: 1.2,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'center' as const,
        baseline: 'bottom' as const,
      }
      drawText(ctx, point.value.toString(), point.x, point.y - 12, valueFontStyle)
    }
    
    if (params.showLabels) {
      const labelFontStyle = {
        family: 'Inter',
        size: params.fontSize,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, point.label, point.x, startY + 8, labelFontStyle)
    }
  })
}

function drawDonutChart(renderCtx: RenderContext, params: ChartParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { data, backgroundColor, textColor, donutThickness, padding, fontSize, showLabels, showValues } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const centerX = width / 2
  const centerY = height / 2
  const outerRadius = Math.min(width, height) / 2 - padding
  const innerRadius = outerRadius - params.donutThickness
  
  const totalValue = params.data.reduce((sum, d) => sum + d.value, 0)
  let currentAngle = -Math.PI / 2
  
  params.data.forEach((point, index) => {
    const sliceAngle = (point.value / totalValue) * Math.PI * 2 * easedProgress
    const pointColor = point.color || { r: 0, g: 122, b: 255, a: 1 }
    
    ctx.beginPath()
    ctx.arc(centerX, centerY, outerRadius, currentAngle, currentAngle + sliceAngle)
    ctx.arc(centerX, centerY, innerRadius, currentAngle + sliceAngle, currentAngle, true)
    ctx.closePath()
    ctx.fillStyle = colorToString(pointColor)
    ctx.fill()
    
    if (params.showValues) {
      const midAngle = currentAngle + sliceAngle / 2
      const labelRadius = (outerRadius + innerRadius) / 2
      const labelX = centerX + Math.cos(midAngle) * labelRadius
      const labelY = centerY + Math.sin(midAngle) * labelRadius
      
      const valueFontStyle = {
        family: 'Inter',
        size: params.fontSize + 2,
        weight: 600,
        lineHeight: 1.2,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'center' as const,
        baseline: 'middle' as const,
      }
      drawText(ctx, `${((point.value / totalValue) * 100).toFixed(1)}%`, labelX, labelY, valueFontStyle)
    }
    
    currentAngle += sliceAngle
  })
  
  if (params.showLabels) {
    const legendY = height - padding + 20
    params.data.forEach((point, index) => {
      const pointColor = point.color || { r: 0, g: 122, b: 255, a: 1 }
      const x = padding + index * 120
      
      ctx.beginPath()
      ctx.arc(x, legendY, 6, 0, Math.PI * 2)
      ctx.fillStyle = colorToString(pointColor)
      ctx.fill()
      
      const labelFontStyle = {
        family: 'Inter',
        size: params.fontSize,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'left' as const,
        baseline: 'middle' as const,
      }
      drawText(ctx, point.label, x + 14, legendY, labelFontStyle)
    })
  }
}

function drawProgressRing(renderCtx: RenderContext, params: ChartParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { backgroundColor, textColor, donutThickness, padding, fontSize, progressRingValue } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  const currentProgress = params.progressRingValue * easedProgress
  
  const centerX = width / 2
  const centerY = height / 2
  const outerRadius = Math.min(width, height) / 2 - padding
  const innerRadius = outerRadius - params.donutThickness
  
  ctx.beginPath()
  ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2)
  ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true)
  ctx.closePath()
  ctx.fillStyle = '#e0e0e0'
  ctx.fill()
  
  const progressAngle = currentProgress * Math.PI * 2
  ctx.beginPath()
  ctx.arc(centerX, centerY, outerRadius, -Math.PI / 2, -Math.PI / 2 + progressAngle)
  ctx.arc(centerX, centerY, innerRadius, -Math.PI / 2 + progressAngle, -Math.PI / 2, true)
  ctx.closePath()
  ctx.fillStyle = '#007aff'
  ctx.fill()
  
  const percentFontStyle = {
    family: 'Inter',
    size: params.fontSize * 3,
    weight: 700,
    lineHeight: 1.1,
    letterSpacing: -0.02,
    color: params.textColor,
    align: 'center' as const,
    baseline: 'middle' as const,
  }
  drawText(ctx, `${Math.round(currentProgress * 100)}%`, centerX, centerY, percentFontStyle)
}

function drawCandlestickChart(renderCtx: RenderContext, params: ChartParams, progress: number): void {
  const { ctx, width, height } = renderCtx
  const { data, backgroundColor, gridColor, textColor, showGrid, padding, fontSize } = params
  
  drawBackground(ctx, { type: 'color', color: backgroundColor }, width, height)
  
  const animConfig = getAnimationConfig(params.animationPreset)
  const easedProgress = evaluateAnimation(progress, animConfig)
  
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  const startX = padding
  const startY = padding + chartHeight
  
  const values = params.data.flatMap(d => [d.value, d.value * 1.1, d.value * 0.9, d.value * 1.05])
  const maxValue = Math.max(...values)
  const minValue = Math.min(...values)
  const valueRange = maxValue - minValue || 1
  
  if (params.showGrid) {
    ctx.strokeStyle = colorToString(params.gridColor)
    ctx.lineWidth = 1
    for (let i = 0; i <= 5; i++) {
      const y = startY - (chartHeight / 5) * i
      ctx.beginPath()
      ctx.moveTo(startX, y)
      ctx.lineTo(startX + chartWidth, y)
      ctx.stroke()
    }
  }
  
  const candleWidth = (chartWidth - (params.data.length + 1) * 10) / params.data.length
  const candleGap = 10
  
  params.data.forEach((point, index) => {
    const open = point.value
    const high = point.value * 1.1
    const low = point.value * 0.9
    const close = point.value * 1.05
    
    const x = startX + candleGap + index * (candleWidth + candleGap)
    const highY = startY - ((high - minValue) / valueRange) * chartHeight * easedProgress
    const lowY = startY - ((low - minValue) / valueRange) * chartHeight * easedProgress
    const openY = startY - ((open - minValue) / valueRange) * chartHeight * easedProgress
    const closeY = startY - ((close - minValue) / valueRange) * chartHeight * easedProgress
    
    const isBullish = close > open
    const color = isBullish ? { r: 52, g: 199, b: 89, a: 1 } : { r: 255, g: 59, b: 48, a: 1 }
    
    ctx.strokeStyle = colorToString(color)
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x + candleWidth / 2, highY)
    ctx.lineTo(x + candleWidth / 2, lowY)
    ctx.stroke()
    
    ctx.fillStyle = isBullish ? colorToString(color) : 'transparent'
    ctx.strokeStyle = colorToString(color)
    ctx.lineWidth = 2
    const bodyTop = Math.min(openY, closeY)
    const bodyHeight = Math.abs(openY - closeY) || 1
    drawRoundedRect(ctx, x, bodyTop, candleWidth, bodyHeight, 2)
    ctx.fill()
    ctx.stroke()
    
    if (params.showLabels) {
      const labelFontStyle = {
        family: 'Inter',
        size: params.fontSize,
        weight: 400,
        lineHeight: 1.3,
        letterSpacing: -0.01,
        color: params.textColor,
        align: 'center' as const,
        baseline: 'top' as const,
      }
      drawText(ctx, point.label, x + candleWidth / 2, startY + 8, labelFontStyle)
    }
  })
}

function renderChart(
  renderCtx: RenderContext,
  params: ChartParams,
  progress: number
): void {
  switch (params.type) {
    case 'bar':
      drawBarChart(renderCtx, params, progress)
      break
    case 'line':
      drawLineChart(renderCtx, params, progress)
      break
    case 'donut':
      drawDonutChart(renderCtx, params, progress)
      break
    case 'candlestick':
      drawCandlestickChart(renderCtx, params, progress)
      break
    case 'progress-ring':
      drawProgressRing(renderCtx, params, progress)
      break
  }
}

function renderThumbnail(renderCtx: RenderContext, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderChart(renderCtx, params as ChartParams, 1)
}

function renderMain(renderCtx: RenderContext, t: number, params: TemplateParams, assets: Map<string, TemplateAsset>): void {
  renderChart(renderCtx, params as ChartParams, renderCtx.progress)
}

const chartTemplate: Template = {
  id: 'chart',
  name: 'Chart',
  category: 'Tambahan',
  description: 'Chart bar, line, donut, candlestick, progress ring dengan animasi reveal, grid, label, value',
  schema,
  defaults,
  getDuration,
  render: renderMain,
  thumbnail: renderThumbnail,
  presets: [
    { id: 'bar', name: 'Bar Chart', params: { type: 'bar' } },
    { id: 'line', name: 'Line Chart', params: { type: 'line' } },
    { id: 'donut', name: 'Donut Chart', params: { type: 'donut' } },
    { id: 'candlestick', name: 'Candlestick', params: { type: 'candlestick' } },
    { id: 'progress', name: 'Progress Ring', params: { type: 'progress-ring', progressRingValue: 0.8 } },
  ],
}

export default chartTemplate