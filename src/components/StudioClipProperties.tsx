'use client'

import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from './ui/button'
import { Slider } from './ui/slider'
import { Label } from './ui/label'
import { Separator } from './ui/separator'
import { cn } from '@/lib/utils'
import { Trash2, Volume2, VolumeX, Diamond, Plus, Minus } from 'lucide-react'
import { parseTime } from '@/lib/utils'
import type { StudioProject, StudioClip, AnimatedValue, Transform, Keyframe as KeyframeType } from '@/types/engine'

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
  playhead: number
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
  playhead,
  onUpdateClip, 
  onDeleteClip, 
  formatTime, 
  snapToGrid 
}: StudioClipPropertiesProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    timing: true,
    transform: true,
    opacity: true,
    volume: true,
    effects: false,
  })

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  if (!selectedClipId || !studioProject || !studioProject.tracks) return null
  
  const clip = studioProject.tracks.flatMap(t => t.clips).find(c => c.id === selectedClipId)
  if (!clip) return null

  const opacityValue = getAnimatedNumber(clip.opacity, 1)
  const volumeValue = getAnimatedNumber(clip.volume, 1)
  const transformValue = getAnimatedValue(clip.transform, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1 })

  const addKeyframeAtPlayhead = (property: keyof StudioClip, value: unknown) => {
    const updates: Partial<StudioClip> = {
      [property]: { keyframes: [{ time: playhead, value }] }
    }
    onUpdateClip(clip.id, updates)
  }

  return (
    <div className="w-72 border-l border-border bg-card p-4 overflow-y-auto flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Clip Properties</h3>
        <span className="text-xs text-muted-foreground font-mono">{clip.id}</span>
      </div>
      
      <div className="space-y-3 flex-1 overflow-y-auto">
        {/* Timing Section */}
        <PropertySection title="Timing" expanded={expandedSections.timing} onToggle={() => toggleSection('timing')}>
          <div className="space-y-3">
            <PropertyField label="Start Time">
              <input
                type="text"
                value={formatTime(clip.startTime)}
                onChange={(e) => {
                  const time = parseTime(e.target.value, fps)
                  if (time >= 0 && time <= duration - clip.duration) {
                    onUpdateClip(clip.id, { startTime: time })
                  }
                }}
                className="w-full px-2 py-1 text-sm border border-input rounded bg-background font-mono"
              />
              <button
                className="mt-1 text-xs text-primary hover:underline"
                onClick={() => addKeyframeAtPlayhead('startTime', playhead)}
              >
                + Keyframe di playhead ({formatTime(playhead)})
              </button>
            </PropertyField>
            
            <PropertyField label="Duration">
              <input
                type="text"
                value={formatTime(clip.duration)}
                onChange={(e) => {
                  const time = parseTime(e.target.value, fps)
                  if (time > 0 && clip.startTime + time <= duration) {
                    onUpdateClip(clip.id, { duration: time })
                  }
                }}
                className="w-full px-2 py-1 text-sm border border-input rounded bg-background font-mono"
              />
            </PropertyField>
            
            <PropertyField label="Source Start">
              <input
                type="number"
                step={1/fps}
                min={0}
                value={clip.sourceStart}
                onChange={(e) => onUpdateClip(clip.id, { sourceStart: parseFloat(e.target.value) })}
                className="w-full px-2 py-1 text-sm border border-input rounded bg-background"
              />
            </PropertyField>
          </div>
        </PropertySection>

        {/* Transform Section */}
        <PropertySection title="Transform" expanded={expandedSections.transform} onToggle={() => toggleSection('transform')}>
          <div className="space-y-3">
            {(['x', 'y', 'scaleX', 'scaleY', 'rotation'] as const).map(prop => (
              <PropertyField key={prop} label={prop === 'x' ? 'Position X' : prop === 'y' ? 'Position Y' : prop === 'scaleX' ? 'Scale X' : prop === 'scaleY' ? 'Scale Y' : 'Rotation'}>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step={prop.includes('scale') ? '0.01' : '0.1'}
                    value={transformValue[prop]}
                    onChange={(e) => {
                      const newTransform = { ...transformValue, [prop]: parseFloat(e.target.value) }
                      onUpdateClip(clip.id, { transform: { keyframes: [{ time: 0, value: newTransform }] } })
                    }}
                    className="flex-1 px-2 py-1 text-sm border border-input rounded bg-background"
                  />
                  <button
                    className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-primary"
                    onClick={() => addKeyframeAtPlayhead('transform', { ...transformValue, [prop]: transformValue[prop] })}
                    title="Keyframe di playhead"
                  >
                    <Diamond className="h-3 w-3" />
                  </button>
                </div>
              </PropertyField>
            ))}
            
            <PropertyField label="Opacity (Transform)">
              <div className="flex items-center gap-2">
                <Slider
                  value={[transformValue.opacity]}
                  onValueChange={([v]) => {
                    const newTransform = { ...transformValue, opacity: v }
                    onUpdateClip(clip.id, { transform: { keyframes: [{ time: 0, value: newTransform }] } })
                  }}
                  min={0}
                  max={1}
                  step={0.01}
                  className="flex-1"
                />
                <button
                  className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-primary"
                  onClick={() => addKeyframeAtPlayhead('transform', { ...transformValue, opacity: transformValue.opacity })}
                  title="Keyframe di playhead"
                >
                  <Diamond className="h-3 w-3" />
                </button>
              </div>
            </PropertyField>
          </div>
        </PropertySection>

        {/* Opacity Section */}
        <PropertySection title="Opacity" expanded={expandedSections.opacity} onToggle={() => toggleSection('opacity')}>
          <div className="space-y-3">
            <PropertyField label="Opacity">
              <div className="flex items-center gap-2">
                <Slider
                  value={[opacityValue]}
                  onValueChange={([v]) => onUpdateClip(clip.id, { opacity: { keyframes: [{ time: 0, value: v }] } })}
                  min={0}
                  max={1}
                  step={0.01}
                  className="flex-1"
                />
                <span className="text-sm font-mono w-10 text-right">{Math.round(opacityValue * 100)}%</span>
                <button
                  className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-primary"
                  onClick={() => addKeyframeAtPlayhead('opacity', opacityValue)}
                  title="Keyframe di playhead"
                >
                  <Diamond className="h-3 w-3" />
                </button>
              </div>
            </PropertyField>
          </div>
        </PropertySection>

        {/* Volume Section */}
        <PropertySection title="Audio" expanded={expandedSections.volume} onToggle={() => toggleSection('volume')}>
          <div className="space-y-3">
            <PropertyField label="Volume">
              <div className="flex items-center gap-2">
                <Slider
                  value={[volumeValue]}
                  onValueChange={([v]) => onUpdateClip(clip.id, { volume: { keyframes: [{ time: 0, value: v }] } })}
                  min={0}
                  max={2}
                  step={0.01}
                  className="flex-1"
                />
                <span className="text-sm font-mono w-10 text-right">{Math.round(volumeValue * 100)}%</span>
                <button
                  className="p-1.5 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-primary"
                  onClick={() => addKeyframeAtPlayhead('volume', volumeValue)}
                  title="Keyframe di playhead"
                >
                  <Diamond className="h-3 w-3" />
                </button>
              </div>
            </PropertyField>
            
            <PropertyField label="Muted">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clip.muted}
                  onChange={(e) => onUpdateClip(clip.id, { muted: e.target.checked })}
                  className="w-4 h-4 rounded border-border"
                />
                <span className="text-sm">Mute</span>
              </label>
            </PropertyField>
          </div>
        </PropertySection>

        {/* Effects Section */}
        <PropertySection title="Effects" expanded={expandedSections.effects} onToggle={() => toggleSection('effects')}>
          <div className="space-y-2">
            {clip.effects.map((effect, index) => (
              <div key={effect.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                <input
                  type="checkbox"
                  checked={effect.enabled}
                  onChange={(e) => {
                    const newEffects = [...clip.effects]
                    newEffects[index] = { ...effect, enabled: e.target.checked }
                    onUpdateClip(clip.id, { effects: newEffects })
                  }}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium capitalize">{effect.type}</span>
                <span className="text-xs text-muted-foreground flex-1">{JSON.stringify(effect.params)}</span>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => {
                  const newEffects = clip.effects.filter((_, i) => i !== index)
                  onUpdateClip(clip.id, { effects: newEffects })
                }}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="w-full justify-start gap-1" onClick={() => {
              const newEffect = {
                id: `effect-${Date.now()}`,
                type: 'blur',
                params: { radius: 4 },
                enabled: true,
              }
              onUpdateClip(clip.id, { effects: [...clip.effects, newEffect] })
            }}>
              <Plus className="h-3 w-3" />
              Tambah Effect
            </Button>
          </div>
        </PropertySection>

        {/* Delete */}
        <div className="pt-4 border-t">
          <Button variant="destructive" className="w-full" onClick={() => onDeleteClip(selectedClipId!)}>
            <Trash2 className="h-4 w-4 mr-2" />
            Hapus Clip
          </Button>
        </div>
      </div>
    </div>
  )
}

function PropertySection({ title, expanded, onToggle, children }: { 
  title: string
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button 
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-accent/50 transition-colors"
        onClick={onToggle}
      >
        <span className="font-medium text-sm">{title}</span>
        <span className={cn('transition-transform', expanded && 'rotate-180')}>
          ▼
        </span>
      </button>
      {expanded && (
        <div className="p-3 border-t border-border">
          {children}
        </div>
      )}
    </div>
  )
}

function PropertyField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground font-medium">{label}</label>
      {children}
    </div>
  )
}