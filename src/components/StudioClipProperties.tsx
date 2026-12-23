'use client'

import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from './ui/button'
import { Slider } from './ui/slider'
import { Label } from './ui/label'
import { Separator } from './ui/separator'
import { cn } from '@/lib/utils'
import { Trash2, Volume2, VolumeX } from 'lucide-react'
import { parseTime } from '@/lib/utils'
import type { StudioProject, StudioClip, AnimatedValue, Transform } from '@/types/engine'

function getAnimatedValue<T>(animated: AnimatedValue<T>, fallback: T): T {
  return animated.keyframes[0]?.value ?? fallback
}

function getAnimatedNumber(animated: AnimatedValue<number>, fallback: number): number {
  return animated.keyframes[0]?.value ?? fallback
}

interface StudioClipPropertiesProps {
  selectedClipId: string | null
  studioProject: StudioProject | null
  duration: number
  fps: number
  onUpdateClip: (clipId: string, updates: Partial<StudioClip>) => void
  onDeleteClip: (clipId: string) => void
  formatTime: (seconds: number) => string
  snapToGrid: (time: number) => number
}

export function StudioClipProperties({ 
  selectedClipId, 
  studioProject, 
  duration, 
  fps, 
  onUpdateClip, 
  onDeleteClip, 
  formatTime, 
  snapToGrid 
}: StudioClipPropertiesProps) {
  if (!selectedClipId || !studioProject || !studioProject.tracks) return null
  
  const clip = studioProject.tracks.flatMap(t => t.clips).find(c => c.id === selectedClipId)
  if (!clip) return null

  const opacityValue = getAnimatedNumber(clip.opacity, 1)
  const volumeValue = getAnimatedNumber(clip.volume, 1)
  const transformValue = getAnimatedValue(clip.transform, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 })

  return (
    <div className="w-72 border-l border-border bg-card p-4 overflow-y-auto">
      <h3 className="font-semibold mb-4">Clip Properties</h3>
      <div className="space-y-4">
        <div>
          <Label>Start Time</Label>
          <input
            type="text"
            value={formatTime(clip.startTime)}
            onChange={(e) => {
              const time = parseTime(e.target.value, fps)
              if (time >= 0 && time <= duration - clip.duration) {
                onUpdateClip(clip.id, { startTime: time })
              }
            }}
            className="w-full mt-1 px-2 py-1 text-sm border border-input rounded bg-background"
          />
        </div>
        <div>
          <Label>Duration</Label>
          <input
            type="text"
            value={formatTime(clip.duration)}
            onChange={(e) => {
              const time = parseTime(e.target.value, fps)
              if (time > 0 && clip.startTime + time <= duration) {
                onUpdateClip(clip.id, { duration: time })
              }
            }}
            className="w-full mt-1 px-2 py-1 text-sm border border-input rounded bg-background"
          />
        </div>
        <div>
          <Label>Opacity</Label>
          <Slider
            value={[opacityValue]}
            onValueChange={([v]) => onUpdateClip(clip.id, { opacity: { keyframes: [{ time: 0, value: v }] } })}
            min={0}
            max={1}
            step={0.01}
            className="w-full"
          />
        </div>
        <div>
          <Label>Volume</Label>
          <div className="flex items-center gap-2">
            <Slider
              value={[volumeValue]}
              onValueChange={([v]) => onUpdateClip(clip.id, { volume: { keyframes: [{ time: 0, value: v }] } })}
              min={0}
              max={1}
              step={0.01}
              className="flex-1"
            />
            <Button variant="ghost" size="icon" onClick={() => onUpdateClip(clip.id, { muted: !clip.muted })}>
              {clip.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div>
          <Label>Transform</Label>
          <div className="grid grid-cols-2 gap-2">
            {(['x', 'y', 'scaleX', 'scaleY', 'rotation'] as const).map(prop => (
              <div key={prop} className="space-y-1">
                <label className="text-xs text-muted-foreground">{prop}</label>
                <input
                  type="number"
                  step="0.1"
                  value={transformValue[prop]}
                  onChange={(e) => {
                    const newTransform = { ...transformValue, [prop]: parseFloat(e.target.value) }
                    onUpdateClip(clip.id, { transform: { keyframes: [{ time: 0, value: newTransform }] } })
                  }}
                  className="w-full px-2 py-1 text-sm border border-input rounded bg-background"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="pt-2 border-t">
          <Button variant="destructive" className="w-full" onClick={() => onDeleteClip(selectedClipId!)}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Clip
          </Button>
        </div>
      </div>
    </div>
  )
}