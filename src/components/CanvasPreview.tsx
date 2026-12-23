'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { useAppStore } from '@/lib/store'
import type { TemplateParams, RenderContext, TemplateAsset } from '@/types/engine'
import { getCanvasContext, clearCanvas, drawBackground } from '@/engine/canvas'

interface CanvasPreviewProps {
  width?: number
  height?: number
  className?: string
}

export function CanvasPreview({ width = 640, height = 360, className = '' }: CanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>()
  const lastFrameTime = useRef<number>(0)
  const frameCount = useRef<number>(0)
  
  const {
    currentTemplate,
    params,
    assets,
    isPlaying,
    currentTime,
    setCurrentTime,
    duration,
    fps,
    ratio,
    resolution,
    background,
    seed,
  } = useAppStore()
  
  const [canvasReady, setCanvasReady] = useState(false)
  
  const renderFrame = useCallback((timestamp: number) => {
    if (!canvasRef.current || !currentTemplate) return
    
    const canvas = canvasRef.current
    const ctx = getCanvasContext(canvas)
    const totalFrames = Math.ceil(duration * fps)
    const frame = Math.floor((currentTime * fps)) % totalFrames
    const t = currentTime
    const progress = frame / totalFrames
    
    clearCanvas(ctx, canvas.width, canvas.height)
    
    const renderCtx: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height,
      ratio,
      fps,
      duration,
      background,
      assets,
      time: t,
      progress,
      frame,
      totalFrames,
      isExport: false,
      seed,
    }
    
    drawBackground(ctx, background, canvas.width, canvas.height)
    currentTemplate.render(renderCtx, t, params, assets)
    
    frameCount.current = frame
  }, [currentTemplate, params, assets, duration, fps, ratio, background, seed, currentTime])
  
  useEffect(() => {
    if (!canvasRef.current) return
    
    const canvas = canvasRef.current
    canvas.width = width
    canvas.height = height
    setCanvasReady(true)
    
    if (!currentTemplate) {
      const ctx = getCanvasContext(canvas)
      clearCanvas(ctx, width, height)
      drawBackground(ctx, background, width, height)
    }
  }, [width, height, background, currentTemplate])
  
  useEffect(() => {
    if (!isPlaying || !currentTemplate) return
    
    const animate = (timestamp: number) => {
      if (!lastFrameTime.current) lastFrameTime.current = timestamp
      const delta = (timestamp - lastFrameTime.current) / 1000
      lastFrameTime.current = timestamp
      
      const newTime = Math.min(currentTime + delta, duration)
      setCurrentTime(newTime)
      
      if (newTime >= duration) {
        setCurrentTime(0)
        lastFrameTime.current = 0
      }
      
      animationRef.current = requestAnimationFrame(animate)
    }
    
    animationRef.current = requestAnimationFrame(animate)
    lastFrameTime.current = 0
    
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [isPlaying, currentTemplate, currentTime, duration, setCurrentTime])
  
  useEffect(() => {
    if (canvasReady && currentTemplate) {
      renderFrame(performance.now())
    }
  }, [canvasReady, currentTemplate, params, assets, currentTime, renderFrame])
  
  const handleScrub = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const progress = x / rect.width
    const newTime = progress * duration
    setCurrentTime(newTime)
    lastFrameTime.current = 0
  }
  
  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full h-auto border border-border rounded-lg bg-background cursor-crosshair"
        onMouseDown={handleScrub}
        onMouseMove={(e) => e.buttons === 1 && handleScrub(e)}
        style={{ touchAction: 'none' }}
      />
      {!currentTemplate && (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
          <p>Pilih template untuk memulai</p>
        </div>
      )}
      {isPlaying && (
        <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/50 text-white text-xs rounded">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
          REC
        </div>
      )}
    </div>
  )
}