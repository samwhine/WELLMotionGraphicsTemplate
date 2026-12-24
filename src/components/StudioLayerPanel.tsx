'use client'

import { useState, useMemo } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from './ui/button'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import { cn } from '@/lib/utils'
import { 
  Eye, EyeOff, Lock, LockOpen, Layers, 
  Minimize2, Maximize2, MoreHorizontal, 
  Trash2, Copy, Plus, GripVertical,
  Volume2, VolumeX
} from 'lucide-react'
import type { StudioTrack, StudioProject } from '@/types/engine'

const BLEND_MODES = [
  'normal', 'multiply', 'screen', 'overlay', 
  'darken', 'lighten', 'color-dodge', 'color-burn',
  'hard-light', 'soft-light', 'difference', 'exclusion'
] as const

type BlendMode = typeof BLEND_MODES[number]

export function StudioLayerPanel({ 
  studioProject, 
  selectedTrackId, 
  setSelectedTrack,
  onAddTrack,
  onRemoveTrack,
  onUpdateTrack,
  onReorderTracks,
}: {
  studioProject: StudioProject | null
  selectedTrackId: string | null
  setSelectedTrack: (id: string | null) => void
  onAddTrack: (track: StudioTrack) => void
  onRemoveTrack: (trackId: string) => void
  onUpdateTrack: (trackId: string, updates: Partial<StudioTrack>) => void
  onReorderTracks: (fromIndex: number, toIndex: number) => void
}) {
  const [draggingTrackId, setDraggingTrackId] = useState<string | null>(null)
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null)

  const tracks = studioProject?.tracks || []

  const handleDragStart = (e: React.DragEvent, trackId: string) => {
    setDraggingTrackId(trackId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e: React.DragEvent, targetTrackId: string) => {
    e.preventDefault()
    if (!draggingTrackId || draggingTrackId === targetTrackId) return
    
    const fromIndex = tracks.findIndex(t => t.id === draggingTrackId)
    const toIndex = tracks.findIndex(t => t.id === targetTrackId)
    if (fromIndex !== -1 && toIndex !== -1) {
      onReorderTracks(fromIndex, toIndex)
    }
    setDraggingTrackId(null)
  }

  const handleDragEnd = () => setDraggingTrackId(null)

  const toggleExpanded = (trackId: string) => {
    setExpandedTrackId(prev => prev === trackId ? null : trackId)
  }

  const trackLabel = (track: StudioTrack) => {
    const icons: Record<string, string> = {
      video: '🎬', image: '🖼️', template: '⚡', 
      text: '🔤', audio: '🔊', shape: '🔷'
    }
    return `${icons[track.type] || '📦'} ${track.name}`
  }

  return (
    <div className="w-72 flex flex-col bg-card border-r border-border">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border">
        <h3 className="font-semibold flex items-center gap-2">
          <Layers className="h-5 w-5" />
          Layer
        </h3>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => onAddTrack({
            id: `track-${Date.now()}`,
            name: `Track ${tracks.length + 1}`,
            type: 'video',
            visible: true,
            locked: false,
            clips: [],
            blendMode: 'normal',
            opacity: 1,
            solo: false,
            mute: false,
          })}
          title="Tambah Track"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Track List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {tracks.map((track, index) => (
            <TrackItem
              key={track.id}
              track={track}
              index={index}
              isSelected={selectedTrackId === track.id}
              isDragging={draggingTrackId === track.id}
              isExpanded={expandedTrackId === track.id}
              onSelect={() => setSelectedTrack(track.id)}
              onToggleExpand={toggleExpanded}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
              onUpdateTrack={onUpdateTrack}
              onRemoveTrack={onRemoveTrack}
              trackLabel={trackLabel(track)}
            />
          ))}
          
          {/* Drop zone at bottom */}
          <div 
            className="h-8 border-2 border-dashed border-border/50 rounded-lg flex items-center justify-center"
            onDragOver={handleDragOver}
            onDrop={(e) => {
              e.preventDefault()
              if (draggingTrackId) {
                const fromIndex = tracks.findIndex(t => t.id === draggingTrackId)
                onReorderTracks(fromIndex, tracks.length)
                setDraggingTrackId(null)
              }
            }}
            onDragLeave={handleDragEnd}
          >
            <span className="text-xs text-muted-foreground">Lepas untuk pindah ke bawah</span>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}

interface TrackItemProps {
  track: StudioTrack
  index: number
  isSelected: boolean
  isDragging: boolean
  isExpanded: boolean
  onSelect: () => void
  onToggleExpand: (trackId: string) => void
  onDragStart: (e: React.DragEvent, trackId: string) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent, trackId: string) => void
  onDragEnd: () => void
  onUpdateTrack: (trackId: string, updates: Partial<StudioTrack>) => void
  onRemoveTrack: (trackId: string) => void
  trackLabel: string
}

function TrackItem({ 
  track, index, isSelected, isDragging, isExpanded,
  onSelect, onToggleExpand, onDragStart, onDragOver, onDrop, onDragEnd,
  onUpdateTrack, onRemoveTrack, trackLabel 
}: TrackItemProps) {
  const [showBlendMenu, setShowBlendMenu] = useState(false)

  return (
    <div
      className={cn(
        'group relative rounded-lg transition-all',
        isSelected && 'bg-primary/10 border border-primary',
        isDragging && 'opacity-50 rotate-1 shadow-lg',
        'border border-border'
      )}
      draggable={!track.locked}
      onDragStart={(e) => onDragStart(e, track.id)}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop(e, track.id)}
      onDragEnd={onDragEnd}
      onClick={onSelect}
    >
      {/* Main Track Row */}
      <div className="flex items-center gap-2 p-2">
        {/* Drag Handle */}
        <button
          className="p-1 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-5 w-5" />
        </button>

        {/* Visibility */}
        <button
          className="p-1.5 rounded hover:bg-accent transition-colors"
          onClick={(e) => {
            e.stopPropagation()
            onUpdateTrack(track.id, { visible: !track.visible })
          }}
          title={track.visible ? 'Sembunyikan' : 'Tampilkan'}
        >
          {track.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>

        {/* Lock */}
        <button
          className="p-1.5 rounded hover:bg-accent transition-colors"
          onClick={(e) => {
            e.stopPropagation()
            onUpdateTrack(track.id, { locked: !track.locked })
          }}
          title={track.locked ? 'Buka Kunci' : 'Kunci'}
        >
          {track.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
        </button>

        {/* Solo */}
        <button
          className={cn(
            'p-1.5 rounded hover:bg-accent transition-colors',
            track.solo && 'bg-yellow-500/20 text-yellow-500'
          )}
          onClick={(e) => {
            e.stopPropagation()
            onUpdateTrack(track.id, { solo: !track.solo })
          }}
          title={track.solo ? 'Matikan Solo' : 'Solo'}
        >
          <span className="text-xs font-bold">S</span>
        </button>

        {/* Mute */}
        <button
          className={cn(
            'p-1.5 rounded hover:bg-accent transition-colors',
            track.mute && 'bg-red-500/20 text-red-500'
          )}
          onClick={(e) => {
            e.stopPropagation()
            onUpdateTrack(track.id, { mute: !track.mute })
          }}
          title={track.mute ? 'Bunyikan' : 'Mute'}
        >
          {track.mute ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        {/* Track Name & Type */}
        <div className="flex-1 min-w-0 flex items-center gap-2" onClick={onSelect}>
          <span className="text-sm font-medium truncate">{trackLabel}</span>
          <span className="text-xs px-1.5 py-0.5 bg-secondary rounded text-muted-foreground">
            {track.clips.length} clip
          </span>
        </div>

        {/* Opacity Slider (when expanded) */}
        {isExpanded && (
          <div className="flex items-center gap-2 px-2">
            <span className="text-xs text-muted-foreground w-10">Op</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={track.opacity ?? 1}
              onChange={(e) => onUpdateTrack(track.id, { opacity: parseFloat(e.target.value) })}
              className="flex-1 h-1.5 appearance-none bg-secondary rounded-full accent-primary"
            />
            <span className="text-xs text-muted-foreground w-10 text-right">
              {Math.round((track.opacity ?? 1) * 100)}%
            </span>
          </div>
        )}

        {/* Expand/Collapse */}
        <button
          className="p-1 rounded hover:bg-accent transition-colors"
          onClick={(e) => {
            e.stopPropagation()
            onToggleExpand(track.id)
          }}
        >
          {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        {/* More Menu */}
        <div className="relative">
          <button
            className="p-1 rounded hover:bg-accent transition-colors opacity-0 group-hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation()
              setShowBlendMenu(!showBlendMenu)
            }}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          
          {showBlendMenu && (
            <div className="absolute right-0 top-full mt-1 z-20 bg-card border border-border rounded-lg shadow-lg py-1 min-w-[140px]">
              <div className="px-3 py-1 text-xs font-medium text-muted-foreground border-b">Blend Mode</div>
              {BLEND_MODES.map(mode => (
                <button
                  key={mode}
                  className={cn(
                    'w-full px-3 py-1.5 text-sm text-left hover:bg-accent transition-colors',
                    track.blendMode === mode && 'bg-primary/10 text-primary'
                  )}
                  onClick={(e) => {
                    e.stopPropagation()
                    onUpdateTrack(track.id, { blendMode: mode })
                    setShowBlendMenu(false)
                  }}
                >
                  {mode}
                </button>
              ))}
              <Separator className="my-1" />
              <button
                className="w-full px-3 py-1.5 text-sm text-left text-destructive hover:bg-accent transition-colors flex items-center gap-2"
                onClick={(e) => {
                  e.stopPropagation()
                  onRemoveTrack(track.id)
                }}
              >
                <Trash2 className="h-3 w-3" />
                Hapus Track
              </button>
              <button
                className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent transition-colors flex items-center gap-2"
                onClick={(e) => {
                  e.stopPropagation()
                  onUpdateTrack(track.id, { 
                    id: `track-${Date.now()}`,
                    name: `${track.name} Copy`,
                    clips: track.clips.map(c => ({ ...c, id: `clip-${Date.now()}-${Math.random()}` }))
                  })
                }}
              >
                <Copy className="h-3 w-3" />
                Duplikasi
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Clip List */}
      {isExpanded && track.clips.length > 0 && (
        <div className="border-t border-border pl-10 pb-2 space-y-1">
          {track.clips.map((clip, clipIndex) => (
            <div
              key={clip.id}
              className="flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-accent transition-colors"
            >
              <span className="w-4 text-center">{clipIndex + 1}</span>
              <span className="flex-1 truncate">{clip.templateId || clip.assetId || clip.textContent || 'Clip'}</span>
              <span className="text-muted-foreground font-mono">
                {clip.startTime.toFixed(1)}s - {(clip.startTime + clip.duration).toFixed(1)}s
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}