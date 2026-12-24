'use client'

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { useAppStore } from '@/lib/store'
import { getAllTemplates, getCategories, registerAllTemplates } from '@/templates'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import { cn } from '@/lib/utils'
import { Search, ChevronRight, Play, Pause, Copy, Download, Edit, LayoutGrid, Filter, X } from 'lucide-react'
import type { Template, TemplatePreset, TemplateParams } from '@/types/engine'

// Category definitions with icons and display names
const CATEGORY_DEFINITIONS: Record<string, { label: string; icon: string; color: string }> = {
  'Chat': { label: 'Chat & Messaging', icon: '💬', color: '#007AFF' },
  'Social': { label: 'Social Media', icon: '📱', color: '#E1306C' },
  'Notification': { label: 'Notifications', icon: '🔔', color: '#FF3B30' },
  'Text': { label: 'Text & Typography', icon: '🔤', color: '#AF52DE' },
  'Collage': { label: 'Collage & Grid', icon: '📐', color: '#34C759' },
  'Carousel': { label: 'Carousel & Feed', icon: '🎠', color: '#FF9F0A' },
  'Chart': { label: 'Charts & Data', icon: '📊', color: '#5856D6' },
  'Device': { label: 'Device Mockups', icon: '📲', color: '#8E8E93' },
  'Background': { label: 'Backgrounds', icon: '🎨', color: '#FF2D92' },
  'Transition': { label: 'Transitions', icon: '✨', color: '#00C7BE' },
  'MicroTool': { label: 'Micro Tools', icon: '⚡', color: '#FF9500' },
  'Effect': { label: 'Effects', icon: '🌈', color: '#BF5AF2' },
  'Additional': { label: 'Additional', icon: '📦', color: '#8E8E93' },
}

// Main category tabs (top-level)
const MAIN_CATEGORIES = [
  'All',
  'Chat',
  'Social',
  'Notification',
  'Text',
  'Collage',
  'Carousel',
  'Chart',
  'Device',
  'Background',
  'Transition',
  'Effect',
]

export function TemplateGallery() {
  const { currentTemplate, setTemplate, setMode } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('All')
  const [showFilters, setShowFilters] = useState(false)
  const [hoveredTemplateId, setHoveredTemplateId] = useState<string | null>(null)
  const [previewProgress, setPreviewProgress] = useState(0)
  const previewIntervalRef = useRef<number | null>(null)
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map())

  registerAllTemplates()
  const templates = getAllTemplates()
  const allCategories = getCategories()

  // Get subcategories for selected main category
  const subCategories = useMemo(() => {
    if (selectedCategory === 'All') return ['All']
    return ['All', ...new Set(
      templates
        .filter(t => t.category === selectedCategory)
        .map(t => t.category) // In future, could use subCategory field
    )]
  }, [templates, selectedCategory])

  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           t.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesMainCat = selectedCategory === 'All' || t.category === selectedCategory
      const matchesSubCat = selectedSubCategory === 'All' || t.category === selectedSubCategory
      return matchesSearch && matchesMainCat && matchesSubCat
    })
  }, [templates, searchQuery, selectedCategory, selectedSubCategory])

  const handleSelectTemplate = useCallback((template: Template) => {
    setTemplate(template)
    setMode('template')
  }, [setTemplate, setMode])

  const handleEditInStudio = useCallback((template: Template, e: React.MouseEvent) => {
    e.stopPropagation()
    setTemplate(template)
    setMode('studio')
  }, [setTemplate, setMode])

  const handleExportTemplate = useCallback(async (template: Template, e: React.MouseEvent) => {
    e.stopPropagation()
    // Trigger export panel with this template
    setTemplate(template)
    setMode('template')
    // Export panel will open automatically when in template mode
    // Could add a store action to open export panel directly
  }, [setTemplate, setMode])

  const handleDuplicateTemplate = useCallback((template: Template, e: React.MouseEvent) => {
    e.stopPropagation()
    // Create a copy with modified ID
    const { setParams } = useAppStore.getState()
    setTemplate(template)
    // In a real implementation, would duplicate with new ID
  }, [setTemplate])

  // Preview animation loop
  useEffect(() => {
    if (hoveredTemplateId) {
      previewIntervalRef.current = window.setInterval(() => {
        setPreviewProgress(prev => (prev + 0.02) % 1)
      }, 50)
    } else {
      setPreviewProgress(0)
    }
    return () => {
      if (previewIntervalRef.current) {
        clearInterval(previewIntervalRef.current)
      }
    }
  }, [hoveredTemplateId])

  // Render preview on hover
  useEffect(() => {
    if (!hoveredTemplateId) return
    
    const template = templates.find(t => t.id === hoveredTemplateId)
    if (!template || !template.thumbnail) return

    const canvas = canvasRefs.current.get(hoveredTemplateId)
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const baseParams = useAppStore.getState().params
    const params = { ...baseParams, ...template.defaults } as TemplateParams
    const duration = template.getDuration(params)
    const fps = 30
    const frame = Math.floor(previewProgress * duration * fps)

    const renderCtx = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height,
      ratio: params.ratio,
      fps: params.fps,
      duration,
      background: params.background,
      assets: new Map(),
      time: previewProgress * duration,
      progress: previewProgress,
      frame,
      totalFrames: Math.ceil(duration * fps),
      isExport: false,
      seed: params.seed,
    }

    try {
      template.thumbnail(renderCtx, params, new Map())
    } catch (e) {
      console.error('Preview render error:', e)
    }
  }, [hoveredTemplateId, previewProgress, templates])

  const getCategoryDef = (cat: string) => CATEGORY_DEFINITIONS[cat] || { label: cat, icon: '📦', color: '#8E8E93' }

  return (
    <div className="flex flex-col h-full bg-card border-r border-border">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Template</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowFilters(!showFilters)}
            className={cn(showFilters && 'bg-primary/10')}
          >
            <Filter className="h-4 w-4" />
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari template..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Main Category Tabs */}
        <ScrollArea className="h-14" type="always">
          <div className="flex gap-1 pb-2">
            {MAIN_CATEGORIES.map(cat => {
              const def = getCategoryDef(cat)
              return (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setSelectedCategory(cat)
                    setSelectedSubCategory('All')
                  }}
                  className="whitespace-nowrap gap-1"
                  style={{ borderColor: selectedCategory === cat ? def.color : undefined }}
                >
                  <span>{def.icon}</span>
                  <span className="hidden sm:inline">{def.label}</span>
                </Button>
              )
            })}
          </div>
        </ScrollArea>

        {/* Sub Category Tabs */}
        {subCategories.length > 1 && (
          <ScrollArea className="h-10 mt-2" type="always">
            <div className="flex gap-1 pb-2">
              {subCategories.map(cat => (
                <Button
                  key={cat}
                  variant={selectedSubCategory === cat ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedSubCategory(cat)}
                  className="whitespace-nowrap text-xs"
                >
                  {cat === 'All' ? 'Semua' : cat}
                </Button>
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Filter Chips */}
        {showFilters && (
          <div className="mt-3 flex flex-wrap gap-2">
            <FilterChips />
          </div>
        )}
      </div>

      {/* Template Grid */}
      <ScrollArea className="flex-1 p-4">
        {filteredTemplates.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <LayoutGrid className="h-16 w-16 mb-4 opacity-50" />
            <p className="text-center">Tidak ada template yang cocok</p>
            <p className="text-sm mt-1">Coba ubah pencarian atau kategori</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredTemplates.map(template => (
              <TemplateCard
                key={template.id}
                template={template}
                isSelected={currentTemplate?.id === template.id}
                onSelect={handleSelectTemplate}
                onEditInStudio={handleEditInStudio}
                onExport={handleExportTemplate}
                onDuplicate={handleDuplicateTemplate}
                onHover={setHoveredTemplateId}
                canvasRef={(el) => {
                  if (el) canvasRefs.current.set(template.id, el)
                  else canvasRefs.current.delete(template.id)
                }}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

// Filter Chips Component
function FilterChips() {
  const { params, setParams } = useAppStore()
  
  const ratios = ['16:9', '9:16', '1:1', '4:5']
  const resolutions = ['1080p', '2K', '4K']
  const durations = ['< 5s', '5-15s', '15-30s', '> 30s']
  const formats = ['MP4', 'WebM α', 'PNG Seq', 'GIF']

  return (
    <div className="space-y-3">
      <FilterChipGroup label="Rasio" options={ratios} value={params.ratio} onChange={v => setParams({ ratio: v as any })} />
      <FilterChipGroup label="Resolusi" options={resolutions} value={params.resolution} onChange={v => setParams({ resolution: v as any })} />
      <FilterChipGroup label="Durasi" options={durations} value={undefined} onChange={() => {}} />
      <FilterChipGroup label="Export" options={formats} value={undefined} onChange={() => {}} />
    </div>
  )
}

function FilterChipGroup({ label, options, value, onChange }: { label: string; options: string[]; value?: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-muted-foreground px-2">{label}:</span>
      {options.map(opt => (
        <Button
          key={opt}
          variant={value === opt ? 'default' : 'outline'}
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onChange(opt)}
        >
          {opt}
        </Button>
      ))}
    </div>
  )
}

// Template Card Component
interface TemplateCardProps {
  template: Template
  isSelected: boolean
  onSelect: (template: Template) => void
  onEditInStudio: (template: Template, e: React.MouseEvent) => void
  onExport: (template: Template, e: React.MouseEvent) => void
  onDuplicate: (template: Template, e: React.MouseEvent) => void
  onHover: (id: string | null) => void
  canvasRef: (el: HTMLCanvasElement | null) => void
}

function TemplateCard({ template, isSelected, onSelect, onEditInStudio, onExport, onDuplicate, onHover, canvasRef }: TemplateCardProps) {
  const catDef = CATEGORY_DEFINITIONS[template.category] || { label: template.category, icon: '📦', color: '#8E8E93' }
  const [showPresets, setShowPresets] = useState(false)
  const [previewPlaying, setPreviewPlaying] = useState(false)

  const handleMouseEnter = () => onHover(template.id)
  const handleMouseLeave = () => onHover(null)

  const presets = template.presets || []
  const hasThumbnail = !!template.thumbnail

  return (
    <div
      className={cn(
        'group relative bg-card border rounded-xl overflow-hidden transition-all',
        isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-background border-primary',
        'hover:shadow-lg hover:border-primary/50'
      )}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Preview Area */}
      <div className="relative aspect-video overflow-hidden bg-muted">
        {hasThumbnail && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover"
            width={320}
            height={180}
          />
        )}
        {!hasThumbnail && (
          <div className="flex items-center justify-center h-full w-full">
            <LayoutGrid className="h-12 w-12 text-muted-foreground/50" />
          </div>
        )}

        {/* Play/Pause Overlay on Hover */}
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="default"
            size="lg"
            className="scale-95 group-hover:scale-100 transition-transform"
            onClick={(e) => {
              e.stopPropagation()
              setPreviewPlaying(!previewPlaying)
            }}
          >
            {previewPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </Button>
        </div>

        {/* Category Badge */}
        <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white bg-black/70 backdrop-blur">
          <span>{catDef.icon}</span>
          <span className="hidden sm:inline">{catDef.label}</span>
        </div>

        {/* Quick Actions on Hover */}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => onEditInStudio(template, e)} title="Edit di Studio">
            <Edit className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => onExport(template, e)} title="Export Langsung">
            <Download className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => onDuplicate(template, e)} title="Duplikasi">
            <Copy className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium truncate">{template.name}</h3>
            <p className="text-sm text-muted-foreground truncate mt-1">{template.description}</p>
            
            {/* Tags */}
            <div className="flex flex-wrap gap-1 mt-2">
              <span className="text-xs px-2 py-0.5 bg-secondary rounded-full">{catDef.label}</span>
              <span className="text-xs px-2 py-0.5 bg-secondary rounded-full">
                {template.getDuration({ ...useAppStore.getState().params, ...template.defaults } as TemplateParams)}s
              </span>
            </div>

            {/* Presets */}
            {presets.length > 0 && (
              <div className="mt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start gap-1 px-2 py-1 text-xs"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowPresets(!showPresets)
                  }}
                >
                  <LayoutGrid className="h-3 w-3" />
                  Preset: {presets[0].name}
                  <ChevronRight className={cn('h-3 w-3 transition-transform', showPresets && 'rotate-90')} />
                </Button>
                
                {showPresets && (
                  <div className="mt-2 grid grid-cols-2 gap-1 animate-in slide-in-from-top-2 duration-150">
                    {presets.map(preset => (
                      <Button
                        key={preset.id}
                        variant={template.defaults === preset.params ? 'default' : 'outline'}
                        size="sm"
                        className="h-7 px-2 text-xs justify-start"
                        onClick={(e) => {
                          e.stopPropagation()
                          // Apply preset would need store integration
                        }}
                      >
                        {preset.name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}