'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from './ui/button'
import { Slider } from './ui/slider'
import { Label } from './ui/label'
import { Separator } from './ui/separator'
import { cn, parseTime } from '@/lib/utils'
import { Play, Pause, RotateCcw, Trash2, Copy, Scissors, ChevronLeft, ChevronRight, Volume2, VolumeX, Maximize2, Minimize2, MoreHorizontal } from 'lucide-react'
import { StudioClipProperties } from './StudioClipProperties'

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
  } = useAppStore()

  const timelineRef = useRef<HTMLDivElement>(null)
  const rulerRef = useRef<HTMLDivElement>(null)
  const tracksContainerRef = useRef<HTMLDivElement>(null)
  
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false)
  const [isDraggingClip, setIsDraggingClip] = useState<{ clipId: string; trackId: string; startX: number; startTime: number } | null>(null)
  const [isResizingClip, setIsResizingClip] = useState<{ clipId: string; trackId: string; edge: 'left' | 'right'; startX: number; startWidth: number; startTime: number } | null>(null)
  const [dragOverTrack, setDragOverTrack] = useState<string | null>(null)

  const pixelsPerSecond = zoom * 100
  const totalPixels = duration * pixelsPerSecond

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

  const handlePlayheadDrag = (e: React.MouseEvent) => {
    if (!timelineRef.current) return
    const rect = timelineRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left - 80 // account for track labels
    const time = Math.max(0, Math.min(duration, x / pixelsPerSecond))
    setPlayhead(snapToGrid(time))
    setCurrentTime(snapToGrid(time))
  }

  const handleRulerClick = (e: React.MouseEvent) => {
    if (!rulerRef.current) return
    const rect = rulerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = Math.max(0, Math.min(duration, x / pixelsPerSecond))
    setPlayhead(snapToGrid(time))
    setCurrentTime(snapToGrid(time))
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      setZoom(Math.max(0.1, Math.min(5, zoom - e.deltaY * 0.001)))
    } else {
      if (tracksContainerRef.current) {
        tracksContainerRef.current.scrollLeft += e.deltaY
      }
    }
  }

  const handleClipDragStart = (e: MouseEvent, clipId: string, trackId: string) => {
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
  }

  const handleClipDrag = (e: MouseEvent) => {
    if (!isDraggingClip || !studioProject) return
    e.preventDefault()
    
    const deltaX = e.clientX - isDraggingClip.startX
    const deltaTime = deltaX / pixelsPerSecond
    const track = studioProject.tracks.find(t => t.id === isDraggingClip.trackId)
    const clip = track?.clips.find(c => c.id === isDraggingClip.clipId)
    const clipDuration = clip?.duration || 0
    const newTime = Math.max(0, Math.min(duration - clipDuration, isDraggingClip.startTime + deltaTime))
    
    updateClip(isDraggingClip.clipId, { startTime: snapToGrid(newTime) })
  }

  const handleClipDragEnd = (e: MouseEvent) => {
    if (isDraggingClip) {
      pushHistory(studioProject!)
    }
    setIsDraggingClip(null)
  }

  const handleResizeStart = (e: MouseEvent, clipId: string, trackId: string, edge: 'left' | 'right') => {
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
  }

  const handleResize = (e: MouseEvent) => {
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
  }

  const handleResizeEnd = (e: MouseEvent) => {
    if (isResizingClip) {
      pushHistory(studioProject!)
    }
    setIsResizingClip(null)
  }

  const handleTrackDragOver = (trackId: string) => (e: React.DragEvent) => {
    e.preventDefault()
    setDragOverTrack(trackId)
  }

  const handleTrackDragLeave = () => {
    setDragOverTrack(null)
  }

  const handleTrackDrop = (trackId: string) => (e: React.DragEvent) => {
    e.preventDefault()
    setDragOverTrack(null)
    
    const file = e.dataTransfer.files[0]
    if (!file) return
    
    const url = URL.createObjectURL(file)
    const assetId = `asset-${Date.now()}`
    const asset = {
      id: assetId,
      type: file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image',
      url,
      name: file.name
    }
    
    // Add asset to store
    // This would need to be implemented in store
    
    const clip = {
      id: `clip-${Date.now()}`,
      trackId,
      startTime: snapToGrid(playhead),
      duration: 5, // default, will be updated when metadata loads
      sourceStart: 0,
      sourceDuration: 5,
      assetId,
      transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 },
      opacity: 1,
      volume: 1,
      muted: false,
      effects: []
    }
    
    // Add clip to track
    // This would need store implementation
  }

  const splitClip = (clipId: string, trackId: string) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.id === trackId)
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return
    
    const splitTime = playhead - clip.startTime
    if (splitTime <= 0 || splitTime >= clip.duration) return
    
    // Create two clips
    const firstClip = { ...clip, duration: splitTime }
    const secondClip = { 
      ...clip, 
      id: `clip-${Date.now()}`,
      startTime: clip.startTime + splitTime,
      duration: clip.duration - splitTime,
      sourceStart: clip.sourceStart + splitTime
    }
    
    updateClip(clipId, { duration: splitTime })
    // Add second clip - would need store implementation
    pushHistory(studioProject!)
  }

  const deleteClip = (clipId: string) => {
    removeClip(clipId)
    pushHistory(studioProject!)
  }

  const duplicateClip = (clipId: string, trackId: string) => {
    if (!studioProject) return
    const track = studioProject.tracks.find(t => t.id === trackId)
    const clip = track?.clips.find(c => c.id === clipId)
    if (!clip) return
    
    const newClip = {
      ...clip,
      id: `clip-${Date.now()}`,
      startTime: clip.startTime + clip.duration
    }
    
    // Add new clip - would need store implementation
    pushHistory(studioProject!)
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    
    switch (e.key) {
      case ' ':
        e.preventDefault()
        setPlaying(!isPlaying)
        break
      case 'Delete':
      case 'Backspace':
        if (selectedClipId) {
          deleteClip(selectedClipId)
        }
        break
      case 's':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          if (selectedClipId && selectedTrackId) {
            splitClip(selectedClipId, selectedTrackId)
          }
        }
        break
      case 'd':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          if (selectedClipId && selectedTrackId) {
            duplicateClip(selectedClipId, selectedTrackId)
          }
        }
        break
      case 'z':
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault()
          if (e.shiftKey) {
            redo()
          } else {
            undo()
          }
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
  }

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
  }, [isDraggingClip, isResizingClip])

  if (!studioProject) {
    return (
      <div className={cn('flex-1 bg-muted/30 rounded-xl p-8 text-center text-muted-foreground', className)}>
        <p>Buka proyek di Studio untuk menggunakan timeline</p>
      </div>
    )
  }

  const tracks = studioProject.tracks
  const trackHeight = 80
  const rulerHeight = 40
  const trackLabelWidth = 120

  return (
    <div className={cn('flex-1 bg-background flex flex-col', className)} onWheel={handleWheel}>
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
      </div>

      {/* Timeline */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Track Labels & Ruler */}
        <div className="w-[120px] flex-shrink-0 border-r border-border bg-card">
          <div className="h-[40px] border-b border-border flex items-center justify-center text-xs font-medium text-muted-foreground">
            Tracks
          </div>
          {tracks.map((track, index) => (
            <div
              key={track.id}
              className={`h-[${trackHeight}px] border-b border-border flex items-center justify-center px-2 relative ${track.id === selectedTrackId ? 'bg-primary/10' : ''}`}
              onDragOver={handleTrackDragOver(track.id)}
              onDragLeave={handleTrackDragLeave}
              onDrop={handleTrackDrop(track.id)}
            >
              <div className="flex items-center gap-2 w-full">
                <input
                  type="checkbox"
                  checked={track.visible}
                  onChange={(e) => updateTrack(track.id, { visible: e.target.checked })}
                  className="w-4 h-4"
                />
                <input
                  type="checkbox"
                  checked={track.locked}
                  onChange={(e) => updateTrack(track.id, { locked: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium truncate">{track.name}</span>
                <span className="text-xs text-muted-foreground uppercase">{track.type}</span>
              </div>
              {dragOverTrack === track.id && (
                <div className="absolute inset-0 bg-primary/10 border-2 border-dashed border-primary pointer-events-none" />
              )}
            </div>
          ))}
          <div className="flex-1 border-b border-border">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => addTrack({ id: `track-${Date.now()}`, name: `Track ${tracks.length + 1}`, type: 'video', visible: true, locked: false, clips: [] })}>
              + Add Track
            </Button>
          </div>
        </div>

        {/* Ruler & Timeline Tracks */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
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
            {/* Sub-frame markers */}
            {zoom > 1 && Array.from({ length: Math.ceil(duration * fps) }).map((_, i) => (
              <div
                key={i}
                className="absolute top-0 bottom-0"
                style={{ left: `${(i / fps) * pixelsPerSecond}px` }}
              >
                <div className="w-px h-3 bg-border/50" />
              </div>
            ))}
            {/* Playhead */}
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
            style={{ height: `calc(100% - 40px)` }}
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
                      {/* Clip content */}
                      <div className="flex items-center justify-between h-full px-2 text-xs overflow-hidden">
                        <span className="truncate font-medium">{clip.assetId ? 'Asset' : clip.templateId ? 'Template' : clip.textContent ? 'Text' : 'Clip'}</span>
                        <span className="font-mono text-muted-foreground">{formatTime(clip.duration)}</span>
                      </div>
                      
                      {/* Resize handles */}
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
                      
                      {/* Clip menu */}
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

        {/* Clip Properties Panel */}
        <StudioClipProperties
          selectedClipId={selectedClipId}
          studioProject={studioProject}
          duration={duration}
          fps={fps}
          onUpdateClip={updateClip}
          onDeleteClip={deleteClip}
          formatTime={formatTime}
          snapToGrid={snapToGrid}
        />
      </div>
    </div>
  )
}