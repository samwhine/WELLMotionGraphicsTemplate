'use client'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from './ui/button'
import { Slider } from './ui/slider'
import { Label } from './ui/label'
import { Separator } from './ui/separator'
import { ScrollArea } from './ui/scroll-area'
import { cn, parseTime } from '@/lib/utils'
import { 
  Play, Pause, RotateCcw, Trash2, Copy, Scissors, 
  ChevronLeft, ChevronRight, Volume2, VolumeX, 
  Maximize2, Minimize2, MoreHorizontal, FileVideo, 
  FileImage, FileAudio, Plus, Layers, BarChart2,
  Settings, Zap
} from 'lucide-react'
import { StudioClipProperties } from './StudioClipProperties'
import { StudioLayerPanel } from './StudioLayerPanel'
import { StudioKeyframeGraph } from './StudioKeyframeGraph'
import type { StudioTrack, StudioClip, StudioProject, TemplateAsset } from '@/types/engine'

interface StudioTimelineProps {
  className?: string
}

export function StudioTimeline({ className = '' }: StudioTimelineProps) {
  const {
    studioProject,
    playhead,
    zoom,
    setPlayhead,
    setZoom,
    isPlaying,
    setPlaying,
    setCurrentTime,
    duration,
    fps,
    currentTime,
    setSelectedClip,
    setSelectedTrack,
    selectedClipId,
    selectedTrackId,
    canUndo,
    canRedo,
    undo,
    redo,
    pushHistory,
    updateClip,
    removeClip,
    updateTrack,
    addTrack,
    removeTrack,
    addAsset,
  } = useAppStore()

  const timelineRef = useRef<HTMLDivElement>(null)
  const rulerRef = useRef<HTMLDivElement>(null)
  const tracksContainerRef = useRef<HTMLDivElement>(null)
  const dropZoneRef = useRef<HTMLDivElement>(null)
  
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false)
  const [isDraggingClip, setIsDraggingClip] = useState<{ clipId: string; trackId: string; startX: number; startTime: number } | null>(null)
  const [isResizingClip, setIsResizingClip] = useState<{ clipId: string; trackId: string; edge: 'left' | 'right'; startX: number; startWidth: number; startTime: number } | null>(null)
  const [dragOverTrack, setDragOverTrack] = useState<string | null>(null)
  const [dragOverTimeline, setDragOverTimeline] = useState(false)
  const [showLayerPanel, setShowLayerPanel] = useState(true)
  const [showKeyframeGraph, setShowKeyframeGraph] = useState(true)
  const [showPropertiesPanel, setShowPropertiesPanel] = useState(true)
  const [keyframeGraphHeight, setKeyframeGraphHeight] = useState(280)
  const [propertiesPanelWidth, setPropertiesPanelWidth] = useState(288)

  const pixelsPerSecond = zoom * 100
  const totalPixels = duration * pixelsPerSecond
  const trackHeight = 80
  const rulerHeight = 40

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const frames = Math.floor((seconds % 1) * fps)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}:${frames.toString().padStart(2, '0')}`
  }

  const snapToGrid = (time: number) => {
    const frameDuration = 1 / fps
    return Math.round(time / frameDuration) * frameDuration
  }

  const selectedClip = useMemo(() => {
    if (!selectedClipId || !studioProject) return null
    return studioProject.tracks.flatMap(t => t.clips).find(c => c.id === selectedClipId) ?? null
  }, [selectedClipId, studioProject])

  // Handle media file drop on timeline
  const handleTimelineDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setDragOverTimeline(true)
  }, [])

  const handleTimelineDragLeave = useCallback(() => {
    setDragOverTimeline(false)
  }, [])

  const handleTimelineDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOverTimeline(false)
    
    if (!studioProject) return
    
    const files = Array.from(e.dataTransfer.files)
    if (files.length === 0) return

    const rect = dropZoneRef.current?.getBoundingClientRect()
    if (!rect) return
    
    const x = e.clientX - rect.left - 120 // account for track labels
    const dropTime = Math.max(0, Math.min(duration, x / pixelsPerSecond))
    const snappedTime = snapToGrid(dropTime)

    files.forEach((file, index) => {
      const url = URL.createObjectURL(file)
      const assetId = `asset-${Date.now()}-${index}`
      const assetType = file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image'
      
      const asset: TemplateAsset = {
        id: assetId,
        type: assetType as TemplateAsset['type'],
        url,
        name: file.name,
        duration: 5, // placeholder
      }
      
      addAsset(asset)
      
      // Determine track type
      let trackType: StudioTrack['type'] = 'video'
      if (assetType === 'audio') trackType = 'audio'
      else if (assetType === 'image') trackType = 'image'
      
      // Find or create appropriate track
      let targetTrack = studioProject.tracks.find(t => t.type === trackType && !t.locked)
      let targetTrackId = targetTrack?.id
      
      if (!targetTrackId) {
        // Create new track
        targetTrackId = `track-${Date.now()}-${index}`
        const newTrack: StudioTrack = {
          id: targetTrackId,
          name: `${trackType.charAt(0).toUpperCase() + trackType.slice(1)} ${studioProject.tracks.length + 1}`,
          type: trackType,
          visible: true,
          locked: false,
          clips: [],
          blendMode: 'normal',
          opacity: 1,
          solo: false,
          mute: false,
        }
        addTrack(newTrack)
      }
      
      // Create clip
      const clip: StudioClip = {
        id: `clip-${Date.now()}-${index}`,
        trackId: targetTrackId!,
        startTime: snappedTime + index * 0.5, // slight stagger for multiple files
        duration: 5, // will be updated when media loads
        sourceStart: 0,
        sourceDuration: 5,
        assetId,
        transform: { keyframes: [{ time: 0, value: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 } }] },
        opacity: { keyframes: [{ time: 0, value: 1 }] },
        volume: { keyframes: [{ time: 0, value: 1 }] },
        muted: false,
        effects: [],
      }
      
      // This would need store implementation for addClip
      // For now we'll push to history
      pushHistory(studioProject!)
    })
  }, [studioProject, duration, pixelsPerSecond, snapToGrid, addAsset, addTrack, pushHistory])

  // Track reordering
  const handleReorderTracks = useCallback((fromIndex: number, toIndex: number) => {
    if (!studioProject) return
    const newTracks = [...studioProject.tracks]
    const [removed] = newTracks.splice(fromIndex, 1)
    newTracks.splice(toIndex, 0, removed)
    updateTrack('__reorder__', { } as any) // trigger re-render
    pushHistory({ ...studioProject, tracks: newTracks })
  }, [studioProject, pushHistory])

  // Keyframe management
  const handleAddKeyframe = useCallback((clipId: string, property: string, time: number, value: number) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.clips.some(c => c.id === clipId))
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return

    let updates: Partial<StudioClip> = {}
    
    if (property.startsWith('transform.')) {
      const subKey = property.replace('transform.', '') as keyof typeof clip.transform.keyframes[0]['value']
      const currentTransform = clip.transform.keyframes[0]?.value || { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 }
      const newKeyframes = [...clip.transform.keyframes, { time, value: { ...currentTransform, [subKey]: value }, easing: 'ease-out' }]
      updates.transform = { keyframes: newKeyframes }
    } else if (property === 'opacity') {
      const newKeyframes = [...clip.opacity.keyframes, { time, value, easing: 'ease-out' }]
      updates.opacity = { keyframes: newKeyframes }
    } else if (property === 'volume') {
      const newKeyframes = [...clip.volume.keyframes, { time, value, easing: 'ease-out' }]
      updates.volume = { keyframes: newKeyframes }
    }
    
    updateClip(clipId, updates)
    pushHistory(studioProject!)
  }, [studioProject, updateClip, pushHistory])

  const handleRemoveKeyframe = useCallback((clipId: string, property: string, keyframeIndex: number) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.clips.some(c => c.id === clipId))
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return

    let updates: Partial<StudioClip> = {}
    
    if (property.startsWith('transform.')) {
      const newKeyframes = clip.transform.keyframes.filter((_, i) => i !== keyframeIndex)
      updates.transform = { keyframes: newKeyframes.length > 0 ? newKeyframes : [{ time: 0, value: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 } }] }
    } else if (property === 'opacity') {
      const newKeyframes = clip.opacity.keyframes.filter((_, i) => i !== keyframeIndex)
      updates.opacity = { keyframes: newKeyframes.length > 0 ? newKeyframes : [{ time: 0, value: 1 }] }
    } else if (property === 'volume') {
      const newKeyframes = clip.volume.keyframes.filter((_, i) => i !== keyframeIndex)
      updates.volume = { keyframes: newKeyframes.length > 0 ? newKeyframes : [{ time: 0, value: 1 }] }
    }
    
    updateClip(clipId, updates)
    pushHistory(studioProject!)
  }, [studioProject, updateClip, pushHistory])

  const handleUpdateKeyframe = useCallback((clipId: string, property: string, keyframeIndex: number, updates: Partial<{ time: number; value: number; easing: string }>) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.clips.some(c => c.id === clipId))
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return

    let clipUpdates: Partial<StudioClip> = {}
    
    if (property.startsWith('transform.')) {
      const subKey = property.replace('transform.', '') as keyof typeof clip.transform.keyframes[0]['value']
      const newKeyframes = clip.transform.keyframes.map((kf, i) => {
        if (i !== keyframeIndex) return kf
        const currentValue = kf.value
        return {
          ...kf,
          time: updates.time ?? kf.time,
          value: { ...currentValue, [subKey]: updates.value ?? currentValue[subKey] },
          easing: updates.easing ?? kf.easing,
        }
      })
      clipUpdates.transform = { keyframes: newKeyframes }
    } else if (property === 'opacity') {
      const newKeyframes = clip.opacity.keyframes.map((kf, i) => 
        i !== keyframeIndex ? kf : { ...kf, time: updates.time ?? kf.time, value: updates.value ?? kf.value, easing: updates.easing ?? kf.easing }
      )
      clipUpdates.opacity = { keyframes: newKeyframes }
    } else if (property === 'volume') {
      const newKeyframes = clip.volume.keyframes.map((kf, i) => 
        i !== keyframeIndex ? kf : { ...kf, time: updates.time ?? kf.time, value: updates.value ?? kf.value, easing: updates.easing ?? kf.easing }
      )
      clipUpdates.volume = { keyframes: newKeyframes }
    }
    
    updateClip(clipId, clipUpdates)
    pushHistory(studioProject!)
  }, [studioProject, updateClip, pushHistory])

  const handlePlayheadDrag = useCallback((e: React.MouseEvent) => {
    if (!timelineRef.current) return
    const rect = timelineRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left - 120
    const time = Math.max(0, Math.min(duration, x / pixelsPerSecond))
    setPlayhead(snapToGrid(time))
    setCurrentTime(snapToGrid(time))
  }, [duration, pixelsPerSecond, setPlayhead, setCurrentTime])

  const handleRulerClick = useCallback((e: React.MouseEvent) => {
    if (!rulerRef.current) return
    const rect = rulerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = Math.max(0, Math.min(duration, x / pixelsPerSecond))
    setPlayhead(snapToGrid(time))
    setCurrentTime(snapToGrid(time))
  }, [duration, pixelsPerSecond, setPlayhead, setCurrentTime])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      setZoom(Math.max(0.1, Math.min(5, zoom - e.deltaY * 0.001)))
    } else {
      if (tracksContainerRef.current) {
        tracksContainerRef.current.scrollLeft += e.deltaY
      }
    }
  }, [zoom, setZoom])

  const handleClipDragStart = useCallback((e: MouseEvent, clipId: string, trackId: string) => {
    e.stopPropagation()
    const clip = studioProject?.tracks.find(t => t.id === trackId)?.clips.find(c => c.id === clipId)
    if (!clip) return
    
    setIsDraggingClip({
      clipId,
      trackId,
      startX: e.clientX,
      startTime: clip.startTime
    })
    setSelectedClip(clipId)
    setSelectedTrack(trackId)
  }, [studioProject, setSelectedClip, setSelectedTrack])

  const handleClipDrag = useCallback((e: MouseEvent) => {
    if (!isDraggingClip || !studioProject) return
    e.preventDefault()
    
    const deltaX = e.clientX - isDraggingClip.startX
    const deltaTime = deltaX / pixelsPerSecond
    const track = studioProject.tracks.find(t => t.id === isDraggingClip.trackId)
    const clip = track?.clips.find(c => c.id === isDraggingClip.clipId)
    const clipDuration = clip?.duration || 0
    const newTime = Math.max(0, Math.min(duration - clipDuration, isDraggingClip.startTime + deltaTime))
    
    updateClip(isDraggingClip.clipId, { startTime: snapToGrid(newTime) })
  }, [isDraggingClip, studioProject, pixelsPerSecond, duration, snapToGrid, updateClip])

  const handleClipDragEnd = useCallback((e: MouseEvent) => {
    if (isDraggingClip) {
      pushHistory(studioProject!)
    }
    setIsDraggingClip(null)
  }, [isDraggingClip, studioProject, pushHistory])

  const handleResizeStart = useCallback((e: MouseEvent, clipId: string, trackId: string, edge: 'left' | 'right') => {
    e.stopPropagation()
    const clip = studioProject?.tracks.find(t => t.id === trackId)?.clips.find(c => c.id === clipId)
    if (!clip) return
    
    setIsResizingClip({
      clipId,
      trackId,
      edge,
      startX: e.clientX,
      startWidth: clip.duration,
      startTime: clip.startTime
    })
    setSelectedClip(clipId)
    setSelectedTrack(trackId)
  }, [studioProject, setSelectedClip, setSelectedTrack])

  const handleResize = useCallback((e: MouseEvent) => {
    if (!isResizingClip || !studioProject) return
    e.preventDefault()
    
    const deltaX = e.clientX - isResizingClip.startX
    const deltaTime = deltaX / pixelsPerSecond
    
    let newTime: number
    let newDuration: number
    
    if (isResizingClip.edge === 'left') {
      newTime = Math.max(0, isResizingClip.startTime + deltaTime)
      newDuration = isResizingClip.startWidth - deltaTime
    } else {
      newTime = isResizingClip.startTime
      newDuration = Math.max(1 / fps, isResizingClip.startWidth + deltaTime)
    }
    
    newDuration = Math.min(newDuration, duration - newTime)
    newDuration = snapToGrid(newDuration)
    newTime = snapToGrid(newTime)
    
    updateClip(isResizingClip.clipId, { startTime: newTime, duration: newDuration })
  }, [isResizingClip, studioProject, pixelsPerSecond, fps, duration, snapToGrid, updateClip])

  const handleResizeEnd = useCallback((e: MouseEvent) => {
    if (isResizingClip) {
      pushHistory(studioProject!)
    }
    setIsResizingClip(null)
  }, [isResizingClip, studioProject, pushHistory])

  const handleTrackDragOver = useCallback((trackId: string) => (e: React.DragEvent) => {
    e.preventDefault()
    setDragOverTrack(trackId)
  }, [])

  const handleTrackDragLeave = useCallback(() => {
    setDragOverTrack(null)
  }, [])

  const handleTrackDrop = useCallback((trackId: string) => (e: React.DragEvent) => {
    e.preventDefault()
    setDragOverTrack(null)
    
    const file = e.dataTransfer.files[0]
    if (!file) return
    
    const url = URL.createObjectURL(file)
    const assetId = `asset-${Date.now()}`
    const assetType = file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image'
    
    const asset: TemplateAsset = {
      id: assetId,
      type: assetType as TemplateAsset['type'],
      url,
      name: file.name,
    }
    
    addAsset(asset)
    
    const clip: StudioClip = {
      id: `clip-${Date.now()}`,
      trackId,
      startTime: snapToGrid(playhead),
      duration: 5,
      sourceStart: 0,
      sourceDuration: 5,
      assetId,
      transform: { keyframes: [{ time: 0, value: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 } }] },
      opacity: { keyframes: [{ time: 0, value: 1 }] },
      volume: { keyframes: [{ time: 0, value: 1 }] },
      muted: false,
      effects: [],
    }
    
    pushHistory(studioProject!)
  }, [playhead, snapToGrid, addAsset, pushHistory, studioProject])

  const splitClip = useCallback((clipId: string, trackId: string) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.id === trackId)
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return
    
    const splitTime = playhead - clip.startTime
    if (splitTime <= 0 || splitTime >= clip.duration) return
    
    const firstClip = { ...clip, duration: splitTime }
    const secondClip: StudioClip = { 
      ...clip, 
      id: `clip-${Date.now()}`,
      startTime: clip.startTime + splitTime,
      duration: clip.duration - splitTime,
      sourceStart: clip.sourceStart + splitTime,
    }
    
    updateClip(clipId, { duration: splitTime })
    pushHistory(studioProject!)
  }, [studioProject, playhead, updateClip, pushHistory])

  const deleteClip = useCallback((clipId: string) => {
    removeClip(clipId)
    pushHistory(studioProject!)
  }, [removeClip, pushHistory, studioProject])

  const duplicateClip = useCallback((clipId: string, trackId: string) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.id === trackId)
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return
    
    const newClip = {
      ...clip,
      id: `clip-${Date.now()}`,
      startTime: clip.startTime + clip.duration
    }
    
    pushHistory(studioProject!)
  }, [studioProject, pushHistory])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    
    switch (e.key) {
      case ' ':
        e.preventDefault()
        setPlaying(!isPlaying)
        break
      case 'Delete':
      case 'Backspace':
        if (selectedClipId) deleteClip(selectedClipId)
        break
      case 's':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          if (selectedClipId && selectedTrackId) splitClip(selectedClipId, selectedTrackId)
        }
        break
      case 'd':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          if (selectedClipId && selectedTrackId) duplicateClip(selectedClipId, selectedTrackId)
        }
        break
      case 'z':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          if (e.shiftKey) redo()
          else undo()
        }
        break
      case 'ArrowLeft':
        e.preventDefault()
        setPlayhead(Math.max(0, playhead - 1 / fps))
        setCurrentTime(Math.max(0, currentTime - 1 / fps))
        break
      case 'ArrowRight':
        e.preventDefault()
        setPlayhead(Math.min(duration, playhead + 1 / fps))
        setCurrentTime(Math.min(duration, currentTime + 1 / fps))
        break
    }
  }, [isPlaying, setPlaying, selectedClipId, selectedTrackId, deleteClip, splitClip, duplicateClip, undo, redo, playhead, fps, duration, currentTime, setPlayhead, setCurrentTime])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('mouseup', handleClipDragEnd)
    window.addEventListener('mousemove', handleClipDrag)
    window.addEventListener('mouseup', handleResizeEnd)
    window.addEventListener('mousemove', handleResize)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('mouseup', handleClipDragEnd)
      window.removeEventListener('mousemove', handleClipDrag)
      window.removeEventListener('mouseup', handleResizeEnd)
      window.removeEventListener('mousemove', handleResize)
    }
  }, [handleKeyDown, isDraggingClip, isResizingClip, handleClipDrag, handleClipDragEnd, handleResize, handleResizeEnd])

  if (!studioProject) {
    return (
      <div className={cn('flex-1 bg-muted/30 rounded-xl p-8 text-center text-muted-foreground', className)}>
        <p>Buka proyek di Studio untuk menggunakan timeline</p>
      </div>
    )
  }

  const tracks = studioProject.tracks

  return (
    <div className={cn('flex-1 bg-background flex flex-col', className)} onWheel={handleWheel}>
      {/* Drop Zone Overlay */}
      {dragOverTimeline && (
        <div 
          ref={dropZoneRef}
          className="absolute inset-0 bg-primary/10 border-4 border-dashed border-primary flex items-center justify-center z-50 pointer-events-none"
          onDragOver={handleTimelineDragOver}
          onDragLeave={handleTimelineDragLeave}
          onDrop={handleTimelineDrop}
        >
          <div className="bg-background p-8 rounded-xl border border-primary text-center">
            <FileVideo className="h-12 w-12 mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium">Lepas file media di sini</p>
            <p className="text-sm text-muted-foreground">Video, audio, atau gambar</p>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-2 p-2 border-b border-border bg-card">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={undo} disabled={!canUndo()} title="Undo (Ctrl+Z)">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!canRedo()} title="Redo (Ctrl+Shift+Z)">
            <RotateCcw className="h-4 w-4" style={{ transform: 'rotate(180deg)' }} />
          </Button>
        </div>
        <Separator className="h-6 mx-2" />
        <div className="flex items-center gap-1">
          <Button variant={isPlaying ? 'secondary' : 'default'} size="icon" onClick={() => setPlaying(!isPlaying)} title="Play/Pause (Space)">
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => { setPlayhead(0); setCurrentTime(0); }} title="Restart (R)">
            <RotateCcw className="h-5 w-5" />
          </Button>
        </div>
        <div className="flex items-center gap-2 ml-2 text-sm font-mono text-muted-foreground w-32">
          {formatTime(playhead)} / {formatTime(duration)}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <Label>Zoom</Label>
          <Slider
            value={[zoom]}
            onValueChange={([v]) => setZoom(v)}
            min={0.1}
            max={5}
            step={0.1}
            className="w-40"
          />
          <span className="text-xs w-10 text-right">{Math.round(zoom * 100)}%</span>
        </div>
        <Separator className="h-6 mx-2" />
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setShowLayerPanel(!showLayerPanel)} title="Layer Panel" className={cn(showLayerPanel && 'bg-primary/10')}>
            <Layers className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowKeyframeGraph(!showKeyframeGraph)} title="Keyframe Graph" className={cn(showKeyframeGraph && 'bg-primary/10')}>
            <BarChart2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowPropertiesPanel(!showPropertiesPanel)} title="Properties" className={cn(showPropertiesPanel && 'bg-primary/10')}>
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Timeline Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left: Layer Panel */}
        {showLayerPanel && (
          <StudioLayerPanel
            studioProject={studioProject}
            selectedTrackId={selectedTrackId}
            setSelectedTrack={setSelectedTrack}
            onAddTrack={addTrack}
            onRemoveTrack={removeTrack}
            onUpdateTrack={updateTrack}
            onReorderTracks={handleReorderTracks}
          />
        )}

        {/* Center: Ruler & Timeline Tracks */}
        <div className={cn('flex-1 flex flex-col overflow-hidden relative', !showLayerPanel && 'w-full')}>
          {/* Ruler */}
          <div
            ref={rulerRef}
            className="h-[40px] border-b border-border bg-card flex-shrink-0 sticky top-0 z-10"
            onClick={handleRulerClick}
          >
            {Array.from({ length: Math.ceil(duration) + 1 }).map((_, i) => (
              <div
                key={i}
                className="absolute top-0 bottom-0 flex flex-col items-center"
                style={{ left: `${i * pixelsPerSecond}px` }}
              >
                <div className="w-px h-6 bg-border" />
                <span className="text-xs text-muted-foreground -mt-1">{formatTime(i).split(':').slice(0, 2).join(':')}</span>
              </div>
            ))}
            {zoom > 1 && Array.from({ length: Math.ceil(duration * fps) }).map((_, i) => (
              <div
                key={i}
                className="absolute top-0 bottom-0"
                style={{ left: `${(i / fps) * pixelsPerSecond}px` }}
              >
                <div className="w-px h-3 bg-border/50" />
              </div>
            ))}
            <div
              className="absolute top-0 bottom-0 w-px bg-red-500 pointer-events-none z-20"
              style={{
                left: `${playhead * pixelsPerSecond}px`,
                boxShadow: '0 0 4px 2px rgba(239, 68, 68, 0.5)'
              }}
            >
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full border-2 border-background" />
            </div>
          </div>

          {/* Tracks Container */}
          <div
            ref={tracksContainerRef}
            className="flex-1 overflow-auto relative"
            style={{ height: `calc(100% - ${showKeyframeGraph ? keyframeGraphHeight : 40}px)` }}
            onDragOver={handleTimelineDragOver}
            onDragLeave={handleTimelineDragLeave}
            onDrop={handleTimelineDrop}
          >
            <div
              className="absolute top-0 left-0 z-0"
              style={{ width: `${totalPixels}px`, height: `${tracks.length * trackHeight}px` }}
            >
              {/* Grid lines */}
              {Array.from({ length: Math.ceil(duration) + 1 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute top-0 bottom-0 w-px bg-border/50"
                  style={{ left: `${i * pixelsPerSecond}px` }}
                />
              ))}
              {Array.from({ length: tracks.length + 1 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute left-0 right-0 h-px bg-border/50"
                  style={{ top: `${i * trackHeight}px` }}
                />
              ))}
            </div>

            {/* Clips */}
            {tracks.map((track) => (
              <div
                key={track.id}
                className="relative"
                style={{ height: `${trackHeight}px` }}
              >
                {track.clips.map((clip) => {
                  const clipLeft = clip.startTime * pixelsPerSecond
                  const clipWidth = clip.duration * pixelsPerSecond
                  const isSelected = selectedClipId === clip.id
                  
                  return (
                    <div
                      key={clip.id}
                      className={cn(
                        'absolute top-1 bottom-1 rounded cursor-pointer select-none transition-all',
                        'bg-primary/20 border border-primary/30',
                        isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                        track.locked && 'opacity-50 cursor-not-allowed',
                        dragOverTrack === track.id && 'ring-2 ring-primary'
                      )}
                      style={{
                        left: `${clipLeft}px`,
                        width: `${Math.max(clipWidth, 20)}px`,
                        zIndex: isSelected ? 10 : 1
                      }}
                      onMouseDown={(e) => !track.locked && handleClipDragStart(e.nativeEvent, clip.id, track.id)}
                      onDoubleClick={() => setSelectedClip(clip.id)}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        setSelectedClip(clip.id)
                        setSelectedTrack(track.id)
                      }}
                      draggable={!track.locked}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', JSON.stringify({ clipId: clip.id, trackId: track.id }))
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                    >
                      <div className="flex items-center justify-between h-full px-2 text-xs overflow-hidden">
                        <span className="truncate font-medium">{clip.assetId ? 'Asset' : clip.templateId ? 'Template' : clip.textContent ? 'Text' : 'Clip'}</span>
                        <span className="font-mono text-muted-foreground">{formatTime(clip.duration)}</span>
                      </div>
                      
                      {!track.locked && (
                        <>
                          <div
                            className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize bg-transparent hover:bg-primary/50"
                            onMouseDown={(e) => handleResizeStart(e.nativeEvent, clip.id, track.id, 'left')}
                          />
                          <div
                            className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize bg-transparent hover:bg-primary/50"
                            onMouseDown={(e) => handleResizeStart(e.nativeEvent, clip.id, track.id, 'right')}
                          />
                        </>
                      )}
                      
                      <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={(e) => { e.stopPropagation(); splitClip(clip.id, track.id) }} title="Split (Ctrl+S)">
                          <Scissors className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={(e) => { e.stopPropagation(); duplicateClip(clip.id, track.id) }} title="Duplicate (Ctrl+D)">
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-5 w-5 p-0 text-destructive" onClick={(e) => { e.stopPropagation(); deleteClip(clip.id) }} title="Delete">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}

            {/* Playhead line */}
            <div
              className="absolute top-0 bottom-0 w-px bg-red-500 pointer-events-none z-20"
              style={{
                left: `${playhead * pixelsPerSecond}px`,
                boxShadow: '0 0 4px 2px rgba(239, 68, 68, 0.5)'
              }}
            >
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full border-2 border-background" />
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full border-2 border-background" />
            </div>
          </div>
        </div>

        {/* Right: Properties Panel */}
        {showPropertiesPanel && (
          <div className="w-[288px] flex-shrink-0 border-l border-border bg-card flex flex-col" style={{ width: `${propertiesPanelWidth}px` }}>
            <div className="flex items-center justify-between p-2 border-b border-border">
              <h4 className="font-medium text-sm">Properties</h4>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => setShowPropertiesPanel(false)}>
                  <Minimize2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <StudioClipProperties
              selectedClipId={selectedClipId}
              studioProject={studioProject}
              duration={duration}
              fps={fps}
              playhead={playhead}
              onUpdateClip={updateClip}
              onDeleteClip={deleteClip}
              formatTime={formatTime}
              snapToGrid={snapToGrid}
            />
          </div>
        )}

        {/* Bottom: Keyframe Graph */}
        {showKeyframeGraph && (
          <div 
            className="w-full border-t border-border bg-card flex-shrink-0" 
            style={{ height: `${keyframeGraphHeight}px`, minHeight: '200px', maxHeight: '500px' }}
          >
            <div className="flex items-center justify-between p-2 border-b border-border">
              <div className="flex items-center gap-2">
                <h4 className="font-medium text-sm flex items-center gap-1">
                  <BarChart2 className="h-4 w-4" />
                  Keyframe Graph
                </h4>
                {selectedClip && (
                  <span className="text-xs text-muted-foreground px-2 py-0.5 bg-secondary rounded">
                    {selectedClip.id}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => setShowKeyframeGraph(false)}>
                  <Minimize2 className="h-4 w-4" />
                </Button>
                <div className="w-px h-6 bg-border mx-1" />
                <Button variant="ghost" size="icon" onClick={() => setKeyframeGraphHeight(Math.min(500, keyframeGraphHeight + 50))} title="Perbesar">
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setKeyframeGraphHeight(Math.max(200, keyframeGraphHeight - 50))} title="Perkecil">
                  <Minimize2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <StudioKeyframeGraph
              selectedClip={selectedClip}
              studioProject={studioProject}
              duration={duration}
              fps={fps}
              playhead={playhead}
              onUpdateClip={updateClip}
              onAddKeyframe={handleAddKeyframe}
              onRemoveKeyframe={handleRemoveKeyframe}
              onUpdateKeyframe={handleUpdateKeyframe}
            />
          </div>
        )}
      </div>
    </div>
  )
}