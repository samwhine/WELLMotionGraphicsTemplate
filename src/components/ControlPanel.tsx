'use client'

import { useMemo } from 'react'
import { useAppStore } from '@/lib/store'
import type { TemplateSchemaField, TemplateParams, Color } from '@/types/engine'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Slider } from './ui/slider'
import { Switch } from './ui/switch'
import { ColorPicker } from './ColorPicker'
import { Separator } from './ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { cn } from '@/lib/utils'

interface ControlPanelProps {
  className?: string
}

export function ControlPanel({ className = '' }: ControlPanelProps) {
  const { currentTemplate, params, setParam, setParams, resetParams, seed, setSeed } = useAppStore()
  
  const schema = useMemo(() => currentTemplate?.schema ?? {}, [currentTemplate])
  const groups = useMemo(() => {
    const groups: Record<string, TemplateSchemaField[]> = {}
    Object.values(schema).forEach(field => {
      const group = field.group || 'Umum'
      if (!groups[group]) groups[group] = []
      groups[group].push(field)
    })
    return groups
  }, [schema])
  
  if (!currentTemplate) {
    return (
      <div className={cn('p-4 text-center text-muted-foreground', className)}>
        <p>Pilih template untuk mengatur parameter</p>
      </div>
    )
  }
  
  const handleColorChange = (key: string, color: Color) => {
    setParam(key, color)
  }
  
  const handleNumberChange = (key: string, value: number) => {
    const field = schema[key]
    if (field?.min !== undefined && value < field.min) value = field.min
    if (field?.max !== undefined && value > field.max) value = field.max
    setParam(key, value)
  }
  
  const handleTextChange = (key: string, value: string) => {
    setParam(key, value)
  }
  
  const handleSelectChange = (key: string, value: string) => {
    setParam(key, value)
  }
  
  const handleBooleanChange = (key: string, value: boolean) => {
    setParam(key, value)
  }
  
  const handleArrayChange = (key: string, value: unknown[]) => {
    setParam(key, value)
  }
  
  const renderField = (field: TemplateSchemaField) => {
    const value = params[field.key]
    
    if (field.condition && !field.condition(value)) {
      return null
    }
    
    switch (field.type) {
      case 'color': {
        const color = value as Color || { r: 0, g: 0, b: 0, a: 1 }
        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>{field.label}</Label>
            <ColorPicker color={color} onChange={(c) => handleColorChange(field.key, c)} />
            {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
          </div>
        )
      }
      
      case 'number': {
        const numValue = typeof value === 'number' ? value : (field.default as number) || 0
        const min = field.min ?? 0
        const max = field.max ?? 100
        const step = field.step ?? 1
        return (
          <div key={field.key} className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={field.key}>{field.label}</Label>
              <span className="text-sm text-muted-foreground font-mono">{numValue}{field.step && field.step < 1 ? '' : ''}</span>
            </div>
            <Slider
              value={[numValue]}
              onValueChange={([v]: number[]) => handleNumberChange(field.key, v)}
              min={min}
              max={max}
              step={step}
              className="w-full"
            />
            <Input
              type="number"
              value={numValue}
              onChange={(e) => handleNumberChange(field.key, parseFloat(e.target.value) || 0)}
              min={min}
              max={max}
              step={step}
              className="w-24 text-center"
            />
            {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
          </div>
        )
      }
      
      case 'text': {
        const textValue = typeof value === 'string' ? value : (field.default as string) || ''
        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>{field.label}</Label>
            <Input
              id={field.key}
              value={textValue}
              onChange={(e) => handleTextChange(field.key, e.target.value)}
              placeholder={field.description}
            />
            {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
          </div>
        )
      }
      
      case 'select': {
        const selectValue = typeof value === 'string' ? value : (field.default as string) || ''
        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>{field.label}</Label>
            <Select value={selectValue} onValueChange={(v: string) => handleSelectChange(field.key, v)}>
              <SelectTrigger id={field.key}>
                <SelectValue placeholder="Pilih..." />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
          </div>
        )
      }
      
      case 'boolean': {
        const boolValue = typeof value === 'boolean' ? value : (field.default as boolean) || false
        return (
          <div key={field.key} className="flex items-center justify-between">
            <Label htmlFor={field.key} className="cursor-pointer">{field.label}</Label>
            <Switch
              id={field.key}
              checked={boolValue}
              onCheckedChange={(v: boolean) => handleBooleanChange(field.key, v)}
            />
          </div>
        )
      }
      
      case 'array': {
        return (
          <div key={field.key} className="space-y-2">
            <Label>{field.label}</Label>
            <div className="text-sm text-muted-foreground">
              Editor array akan ditambahkan di versi berikutnya
            </div>
          </div>
        )
      }
      
      case 'gradient': {
        return (
          <div key={field.key} className="space-y-2">
            <Label>{field.label}</Label>
            <div className="text-sm text-muted-foreground">
              Editor gradient akan ditambahkan di versi berikutnya
            </div>
          </div>
        )
      }
      
      case 'shadow': {
        return (
          <div key={field.key} className="space-y-2">
            <Label>{field.label}</Label>
            <div className="text-sm text-muted-foreground">
              Editor shadow akan ditambahkan di versi berikutnya
            </div>
          </div>
        )
      }
      
      case 'font': {
        return (
          <div key={field.key} className="space-y-2">
            <Label>{field.label}</Label>
            <div className="text-sm text-muted-foreground">
              Editor font akan ditambahkan di versi berikutnya
            </div>
          </div>
        )
      }
      
      case 'image': {
        return (
          <div key={field.key} className="space-y-2">
            <Label>{field.label}</Label>
            <input
              type="file"
              accept="image/*"
              className="text-sm"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  const url = URL.createObjectURL(file)
                  handleTextChange(field.key, url)
                }
              }}
            />
          </div>
        )
      }
      
      default:
        return null
    }
  }
  
  return (
    <div className={cn('space-y-6 p-4 max-h-[calc(100vh-200px)] overflow-y-auto', className)}>
      <div className="flex items-center justify-between border-b pb-4">
        <h2 className="text-lg font-semibold">{currentTemplate.name}</h2>
        <Button variant="ghost" size="sm" onClick={() => { resetParams(); setSeed(Date.now()) }}>
          Reset
        </Button>
      </div>
      
      {Object.entries(groups).map(([groupName, fields]) => (
        <Collapsible key={groupName} open={groupName === 'Konten' || groupName === 'Gaya'}>
          <CollapsibleTrigger className="font-medium text-foreground hover:text-primary">
            {groupName}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pt-2">
            {fields.map(field => renderField(field))}
          </CollapsibleContent>
        </Collapsible>
      ))}
      
      <Separator className="my-4" />
      
      <div className="space-y-2">
        <Label>Preset Gaya</Label>
        <Select
          value={useAppStore.getState().presetName}
          onValueChange={(v) => {
            useAppStore.getState().setPresetName(v)
            const preset = currentTemplate.presets?.find(p => p.id === v || p.name === v)
            if (preset) setParams(preset.params)
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih preset..." />
          </SelectTrigger>
          <SelectContent>
            {currentTemplate.presets?.map(preset => (
              <SelectItem key={preset.id} value={preset.id}>{preset.name}</SelectItem>
            ))}
            <SelectItem value="Default">Default</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="space-y-2">
        <Label>Seed (Deterministik)</Label>
        <div className="flex gap-2">
          <Input
            type="number"
            value={seed}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSeed(parseInt(e.target.value) || Date.now())}
            className="flex-1"
          />
          <Button variant="outline" size="sm" onClick={() => setSeed(Date.now())}>
            Random
          </Button>
        </div>
      </div>
    </div>
  )
}