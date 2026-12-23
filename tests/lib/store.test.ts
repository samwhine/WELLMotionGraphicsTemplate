import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useAppStore } from '@/lib/store'
import type { Template, TemplateParams } from '@/types/engine'

// Mock template for testing
const mockTemplate: Template = {
  id: 'test-template',
  name: 'Test Template',
  category: 'Test',
  description: 'A test template',
  schema: {
    text: { key: 'text', label: 'Text', type: 'text', default: 'Hello', group: 'Content' },
    fontSize: { key: 'fontSize', label: 'Font Size', type: 'number', default: 16, min: 12, max: 48, step: 1, group: 'Style' },
  },
  defaults: {
    text: 'Hello',
    fontSize: 16,
  },
  getDuration: (params: TemplateParams) => 5,
  render: vi.fn(),
}

describe('useAppStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useAppStore.setState({
      currentTemplate: null,
      params: {
        ratio: '16:9',
        resolution: '1080p',
        fps: 30,
        duration: 10,
        background: { type: 'transparent' },
        seed: Date.now(),
      },
      assets: new Map(),
      isPlaying: false,
      currentTime: 0,
      duration: 10,
      fps: 30,
      ratio: '16:9',
      resolution: '1080p',
      background: { type: 'transparent' },
      seed: Date.now(),
      presetName: 'Default',
      mode: 'template',
      studioProject: null,
      selectedClipId: null,
      selectedTrackId: null,
      playhead: 0,
      zoom: 1,
      showSafeArea: true,
      showGrid: false,
      history: [],
      historyIndex: -1,
    })
  })

  describe('template management', () => {
    it('should set template and update params', () => {
      useAppStore.getState().setTemplate(mockTemplate)
      
      const state = useAppStore.getState()
      expect(state.currentTemplate).toBe(mockTemplate)
      expect(state.params.text).toBe('Hello')
      expect(state.params.fontSize).toBe(16)
      expect(state.duration).toBe(5)
    })

    it('should clear template', () => {
      useAppStore.getState().setTemplate(mockTemplate)
      useAppStore.getState().setTemplate(null)
      
      const state = useAppStore.getState()
      expect(state.currentTemplate).toBeNull()
    })

    it('should reset params to defaults', () => {
      useAppStore.getState().setTemplate(mockTemplate)
      useAppStore.getState().setParam('text', 'Changed')
      useAppStore.getState().resetParams()
      
      const state = useAppStore.getState()
      expect(state.params.text).toBe('Hello')
    })
  })

  describe('parameter management', () => {
    beforeEach(() => {
      useAppStore.getState().setTemplate(mockTemplate)
    })

    it('should update single param', () => {
      useAppStore.getState().setParam('text', 'New Text')
      expect(useAppStore.getState().params.text).toBe('New Text')
    })

    it('should update multiple params', () => {
      useAppStore.getState().setParams({ text: 'New', fontSize: 24 })
      expect(useAppStore.getState().params.text).toBe('New')
      expect(useAppStore.getState().params.fontSize).toBe(24)
    })

    it('should clamp number values to min/max', () => {
      useAppStore.getState().setParam('fontSize', 100) // above max
      expect(useAppStore.getState().params.fontSize).toBe(48)
      
      useAppStore.getState().setParam('fontSize', 5) // below min
      expect(useAppStore.getState().params.fontSize).toBe(12)
    })

    it('should update duration when params change', () => {
      const initialDuration = useAppStore.getState().duration
      useAppStore.getState().setParam('fontSize', 32)
      expect(useAppStore.getState().duration).toBe(5) // template.getDuration returns 5
    })
  })

  describe('playback control', () => {
    it('should toggle playing state', () => {
      expect(useAppStore.getState().isPlaying).toBe(false)
      useAppStore.getState().setPlaying(true)
      expect(useAppStore.getState().isPlaying).toBe(true)
      useAppStore.getState().setPlaying(false)
      expect(useAppStore.getState().isPlaying).toBe(false)
    })

    it('should set current time', () => {
      useAppStore.getState().setCurrentTime(2.5)
      expect(useAppStore.getState().currentTime).toBe(2.5)
    })

    it('should set seed', () => {
      const newSeed = 12345
      useAppStore.getState().setSeed(newSeed)
      expect(useAppStore.getState().seed).toBe(newSeed)
    })
  })

  describe('mode switching', () => {
    it('should switch to studio mode', () => {
      useAppStore.getState().setMode('studio')
      expect(useAppStore.getState().mode).toBe('studio')
    })

    it('should switch to template mode', () => {
      useAppStore.getState().setMode('studio')
      useAppStore.getState().setMode('template')
      expect(useAppStore.getState().mode).toBe('template')
    })
  })

  describe('studio project history', () => {
    it('should push to history and allow undo/redo', () => {
      const project1 = { version: 1, name: 'Project 1', createdAt: 1, updatedAt: 1, duration: 10, fps: 30, ratio: '16:9' as const, resolution: '1080p' as const, background: { type: 'transparent' as const }, tracks: [], seed: 1 }
      const project2 = { ...project1, name: 'Project 2', seed: 2 }
      
      useAppStore.getState().pushHistory(project1)
      useAppStore.getState().pushHistory(project2)
      
      expect(useAppStore.getState().canUndo()).toBe(true)
      expect(useAppStore.getState().canRedo()).toBe(false)
      
      const undone = useAppStore.getState().undo()
      expect(undone?.name).toBe('Project 1')
      expect(useAppStore.getState().canRedo()).toBe(true)
      
      const redone = useAppStore.getState().redo()
      expect(redone?.name).toBe('Project 2')
      expect(useAppStore.getState().canUndo()).toBe(true)
    })
  })

  describe('asset management', () => {
    it('should add and remove assets', () => {
      const asset = { id: 'asset-1', type: 'image' as const, url: 'blob:test', name: 'test.png' }
      
      useAppStore.getState().addAsset(asset)
      expect(useAppStore.getState().assets.has('asset-1')).toBe(true)
      
      useAppStore.getState().removeAsset('asset-1')
      expect(useAppStore.getState().assets.has('asset-1')).toBe(false)
    })
  })

  describe('zoom and playhead', () => {
    it('should clamp zoom', () => {
      useAppStore.getState().setZoom(20)
      expect(useAppStore.getState().zoom).toBe(10)
      
      useAppStore.getState().setZoom(0.01)
      expect(useAppStore.getState().zoom).toBe(0.1)
    })

    it('should set playhead', () => {
      useAppStore.getState().setPlayhead(5)
      expect(useAppStore.getState().playhead).toBe(5)
    })
  })
})