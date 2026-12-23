'use client'

import { useState, useMemo } from 'react'
import { useAppStore } from '@/lib/store'
import { getAllTemplates, getCategories, registerAllTemplates } from '@/templates'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { ScrollArea } from './ui/scroll-area'
import { cn } from '@/lib/utils'
import { Search, ChevronRight, LayoutGrid } from 'lucide-react'

export function TemplateGallery() {
  const { currentTemplate, setTemplate, setMode } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  
  registerAllTemplates()
  const templates = getAllTemplates()
  const categories = ['All', ...getCategories()]
  
  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           t.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [templates, searchQuery, selectedCategory])
  
  const handleSelectTemplate = (template: typeof templates[0]) => {
    setTemplate(template)
    setMode('template')
  }
  
  return (
    <div className="flex flex-col h-full bg-card border-r border-border">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold mb-4">Template</h2>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari template..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <ScrollArea className="h-16" type="always">
          <div className="flex gap-2 pb-2">
            {categories.map(cat => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat)}
                className="whitespace-nowrap"
              >
                {cat}
              </Button>
            ))}
          </div>
        </ScrollArea>
      </div>
      
      <ScrollArea className="flex-1 p-4">
        <div className="grid grid-cols-1 gap-4">
          {filteredTemplates.map(template => (
            <Button
              key={template.id}
              variant={currentTemplate?.id === template.id ? 'default' : 'outline'}
              className={cn(
                'w-full p-4 text-left gap-4 h-auto justify-start',
                currentTemplate?.id === template.id && 'bg-primary/10 border-primary'
              )}
              onClick={() => handleSelectTemplate(template)}
            >
              <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                <LayoutGrid className="h-10 w-10 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate">{template.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{template.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs px-2 py-0.5 bg-secondary rounded-full">{template.category}</span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            </Button>
          ))}
          
          {filteredTemplates.length === 0 && (
            <div className="col-span-1 text-center py-12 text-muted-foreground">
              <LayoutGrid className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Tidak ada template yang cocok</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}