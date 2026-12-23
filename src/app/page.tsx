'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { CanvasPreview } from '@/components/CanvasPreview'
import { ControlPanel } from '@/components/ControlPanel'
import { TemplateGallery } from '@/components/TemplateGallery'
import { ExportPanel } from '@/components/ExportPanel'
import { StudioTimeline } from '@/components/StudioTimeline'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Play, Pause, RotateCcw, Download, LayoutGrid, Settings, Zap, Scissors, FileVideo, FileImage, FileAudio, Plus, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TemplateAsset } from '@/types/engine'

export default function HomePage() {
  const {
    currentTemplate,
    params,
    isPlaying,
    currentTime,
    duration,
    fps,
    ratio,
    resolution,
    setPlaying,
    setCurrentTime,
    setMode,
    mode,
    seed,
    studioProject,
    setStudioProject,
    addTrack,
    pushHistory,
  } = useAppStore()
  
  const [showStudioImport, setShowStudioImport] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  
  const canvasRef = useRef<HTMLDivElement>(null)
  
  const handlePlayPause = () => {
    setPlaying(!isPlaying)
  }
  
  const handleRestart = () => {
    setCurrentTime(0)
  }
  
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
      return
    }
    
    switch (e.code) {
      case 'Space':
        e.preventDefault()
        handlePlayPause()
        break
      case 'KeyR':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          handleRestart()
        }
        break
      case 'ArrowLeft':
        e.preventDefault()
        setCurrentTime(Math.max(0, currentTime - 1 / fps))
        break
      case 'ArrowRight':
        e.preventDefault()
        setCurrentTime(Math.min(duration, currentTime + 1 / fps))
        break
    }
  }, [isPlaying, currentTime, duration, fps, setPlaying, setCurrentTime])
  
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const frames = Math.floor((seconds % 1) * fps)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}:${frames.toString().padStart(2, '0')}`
  }
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(true)
  }
  
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
  }
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
    
    if (mode !== 'studio' || !studioProject) return
    
    const files = Array.from(e.dataTransfer.files)
    const trackId = studioProject.tracks[0]?.id
    if (!trackId) return
    
    files.forEach((file, index) => {
      const url = URL.createObjectURL(file)
      const assetId = `asset-${Date.now()}-${index}`
      const assetType = file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image'
      const asset: TemplateAsset = {
        id: assetId,
        type: assetType as TemplateAsset['type'],
        url,
        name: file.name,
        duration: 5 // placeholder
      }
      
      // Add asset to store
      const { addAsset } = useAppStore.getState()
      addAsset(asset)
      
      const clip = {
        id: `clip-${Date.now()}-${index}`,
        trackId: studioProject.tracks[0]?.id || '',
        startTime: studioProject.tracks[0]?.clips.length > 0 
          ? Math.max(...studioProject.tracks[0].clips.map(c => c.startTime + c.duration))
          : 0,
        duration: 5, // placeholder
        sourceStart: 0,
        sourceDuration: 5,
        assetId,
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
        opacity: 1,
        volume: 1,
        muted: false,
        effects: []
      }
      
      // This would need proper store implementation
    })
  }
  
  const openInStudio = () => {
    if (!currentTemplate) return
    const project = {
      version: 1,
      name: `${currentTemplate.name} Project`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      duration: currentTemplate.getDuration(params),
      fps: params.fps,
      ratio: params.ratio,
      resolution: params.resolution,
      background: params.background,
      tracks: [
        {
          id: 'track-1',
          name: 'Main',
          type: 'template' as const,
          visible: true,
          locked: false,
          clips: [{
            id: 'clip-1',
            trackId: 'track-1',
            startTime: 0,
            duration: currentTemplate.getDuration(params),
            sourceStart: 0,
            sourceDuration: currentTemplate.getDuration(params),
            templateId: currentTemplate.id,
            templateParams: params,
            transform: { keyframes: [{ time: 0, value: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 } }] },
            opacity: { keyframes: [{ time: 0, value: 1 }] },
            volume: { keyframes: [{ time: 0, value: 1 }] },
            muted: false,
            effects: []
          }]
        }
      ],
      seed: params.seed
    }
    setStudioProject(project)
    setMode('studio')
  }
  return (
    <div 
      className="flex h-screen bg-background font-sans antialiased" 
      style={{ fontFamily: 'var(--font-inter)' }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <TemplateGallery />
      
      <Separator className="h-full w-px" />
      
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Mode Switcher */}
        <div className="flex items-center justify-between p-2 border-b border-border bg-card sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <Button 
              variant={mode === 'template' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setMode('template')}
            >
              <LayoutGrid className="h-4 w-4 mr-2" />
              Template
            </Button>
            <Button 
              variant={mode === 'studio' ? 'default' : 'ghost'} 
              size="sm"
              onClick={openInStudio}
              disabled={!currentTemplate}
            >
              <Scissors className="h-4 w-4 mr-2" />
              Studio
            </Button>
          </div>
          
          <div className="flex items-center gap-2">
            {mode === 'studio' && studioProject && (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowStudioImport(!showStudioImport)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Import Media
                </Button>
                <Button variant="outline" size="sm" onClick={() => {
                  const newTrack = {
                    id: `track-${Date.now()}`,
                    name: `Track ${studioProject.tracks.length + 1}`,
                    type: 'video' as const,
                    visible: true,
                    locked: false,
                    clips: []
                  }
                  const { addTrack } = useAppStore.getState()
                  addTrack(newTrack)
                  pushHistory(studioProject!)
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Track
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2 ml-4">
              <span className="text-xs text-muted-foreground">{ratio}</span>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground">{resolution}</span>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground">{fps}fps</span>
            </div>
          </div>
        </div>
        
        {/* Drag Overlay */}
        {dragOver && mode === 'studio' && (
          <div className="absolute inset-0 bg-primary/10 border-4 border-dashed border-primary flex items-center justify-center z-50 pointer-events-none">
            <div className="bg-background p-8 rounded-xl border border-primary text-center">
              <FileVideo className="h-12 w-12 mx-auto mb-4 text-primary" />
              <p className="text-lg font-medium">Drop media files here</p>
              <p className="text-sm text-muted-foreground">Video, audio, or images</p>
            </div>
          </div>
        )}
        
        {/* Import Modal */}
        {showStudioImport && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowStudioImport(false)}>
            <div className="bg-card rounded-xl p-6 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold mb-4">Import Media</h3>
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center mb-4"
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e); setShowStudioImport(false); }}>
                <FileVideo className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                <FileImage className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                <FileAudio className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Drag & drop video, image, or audio files</p>
                <p className="text-xs text-muted-foreground mt-1">Or click to browse</p>
                <input 
                  type="file" 
                  multiple 
                  accept="video/*,image/*,audio/*"
                  className="hidden"
                  id="file-import"
                  onChange={(e) => { handleDrop({ dataTransfer: { files: e.target.files } } as any); setShowStudioImport(false); }}
                />
                <Button variant="outline" className="mt-4" onClick={() => document.getElementById('file-import')?.click()}>
                  Browse Files
                </Button>
              </div>
              <Button variant="ghost" className="w-full" onClick={() => setShowStudioImport(false)}>Cancel</Button>
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          {mode === 'template' ? (
            <>
              <div className="flex h-[calc(100%-280px)] flex-col">
                <div className="relative flex-1 bg-muted/30 rounded-xl m-4 overflow-hidden" 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <CanvasPreview />
                  
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background/90 to-transparent">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleRestart}
                          aria-label="Restart"
                        >
                          <RotateCcw className="h-5 w-5" />
                        </Button>
                        <Button
                          variant={isPlaying ? 'secondary' : 'default'}
                          size="icon"
                          onClick={handlePlayPause}
                          aria-label={isPlaying ? 'Pause' : 'Play'}
                          className="h-12 w-12 rounded-full"
                        >
                          {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                        </Button>
                        <div className="text-sm font-mono text-muted-foreground w-32 text-center">
                          {formatTime(currentTime)} / {formatTime(duration)}
                        </div>
                        <div className="flex-1 max-w-md h-2 bg-secondary rounded-full relative cursor-pointer" 
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect()
                            const progress = (e.clientX - rect.left) / rect.width
                            setCurrentTime(progress * duration)
                          }}
                        >
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-75"
                            style={{ width: `${(currentTime / duration) * 100}%` }}
                          />
                          <div
                            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full shadow-lg border-2 border-background"
                            style={{ left: `${(currentTime / duration) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{ratio}</span>
                        <span>•</span>
                        <span>{resolution}</span>
                        <span>•</span>
                        <span>{fps}fps</span>
                        <span>•</span>
                        <span>Seed: {seed}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <Separator className="mx-4" />
              
              <div className="h-64 flex flex-col">
                <Tabs defaultValue="controls" className="flex-1">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="controls">
                      <LayoutGrid className="h-4 w-4 mr-2" />
                      Kontrol
                    </TabsTrigger>
                    <TabsTrigger value="export">
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </TabsTrigger>
                    <TabsTrigger value="settings">
                      <Settings className="h-4 w-4 mr-2" />
                      Pengaturan
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="controls" className="flex-1 overflow-hidden">
                    <ControlPanel />
                  </TabsContent>
                  
                  <TabsContent value="export" className="flex-1 overflow-hidden p-4">
                    <ExportPanel />
                  </TabsContent>
                  
                  <TabsContent value="settings" className="flex-1 overflow-hidden p-4">
                    <div className="space-y-4">
                      <h3 className="font-semibold">Pengaturan Umum</h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span>Mode Gelap</span>
                          <Button variant="outline" size="sm">Toggle</Button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Bahasa</span>
                          <select className="text-sm border border-input rounded px-2 py-1 bg-background">
                            <option>Indonesia</option>
                            <option>English</option>
                          </select>
                        </div>
                      </div>
                      
                      <Separator />
                      
                      <h3 className="font-semibold">Canvas</h3>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm mb-1">Rasio</label>
                          <select
                            className="w-full text-sm border border-input rounded px-2 py-1 bg-background"
                            value={ratio}
                            onChange={(e) => useAppStore.getState().setParam('ratio', e.target.value as '16:9' | '9:16' | '1:1' | '4:5')}
                          >
                            <option value="16:9">16:9 (Landscape)</option>
                            <option value="9:16">9:16 (Portrait)</option>
                            <option value="1:1">1:1 (Square)</option>
                            <option value="4:5">4:5 (Portrait)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm mb-1">Resolusi</label>
                          <select
                            className="w-full text-sm border border-input rounded px-2 py-1 bg-background"
                            value={resolution}
                            onChange={(e) => useAppStore.getState().setParam('resolution', e.target.value as '1080p')}
                          >
                            <option value="1080p">1080p</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm mb-1">FPS</label>
                          <select
                            className="w-full text-sm border border-input rounded px-2 py-1 bg-background"
                            value={fps}
                            onChange={(e) => useAppStore.getState().setParam('fps', parseInt(e.target.value) as 30 | 60)}
                          >
                            <option value="30">30 FPS</option>
                            <option value="60">60 FPS</option>
                          </select>
                        </div>
                      </div>
                      
                      <Separator />
                      
                      <h3 className="font-semibold">Preset</h3>
                      <div className="space-y-2">
                        <Button variant="outline" onClick={() => useAppStore.getState().resetParams()}>
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Reset ke Default
                        </Button>
                        <Button variant="outline" onClick={() => useAppStore.getState().setSeed(Date.now())}>
                          <Zap className="h-4 w-4 mr-2" />
                          Random Seed
                        </Button>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </>
          ) : (
            <StudioTimeline />
          )}
        </div>
      </div>
    </div>
  )
}