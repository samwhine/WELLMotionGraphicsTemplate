import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Template, TemplateParams, TemplateAsset, StudioProject, StudioTrack, StudioClip, EngineState, EditorState } from '@/types/engine'

interface AppState extends EngineState, EditorState {
  setTemplate: (template: Template | null) => void
  setParams: (params: Partial<TemplateParams>) => void
  setParam: (key: string, value: unknown) => void
  setAssets: (assets: Map<string, TemplateAsset>) => void
  addAsset: (asset: TemplateAsset) => void
  removeAsset: (id: string) => void
  setPlaying: (playing: boolean) => void
  setCurrentTime: (time: number) => void
  setDuration: (duration: number) => void
  setSeed: (seed: number) => void
  setPresetName: (name: string) => void
  resetParams: () => void
  setMode: (mode: 'template' | 'studio') => void
  setStudioProject: (project: StudioProject | null) => void
  updateStudioProject: (updates: Partial<StudioProject>) => void
  addTrack: (track: StudioTrack) => void
  removeTrack: (trackId: string) => void
  updateTrack: (trackId: string, updates: Partial<StudioTrack>) => void
  reorderTracks: (fromIndex: number, toIndex: number) => void
  addClip: (trackId: string, clip: StudioClip) => void
  removeClip: (clipId: string) => void
  updateClip: (clipId: string, updates: Partial<StudioClip>) => void
  setSelectedClip: (clipId: string | null) => void
  setSelectedTrack: (trackId: string | null) => void
  setPlayhead: (time: number) => void
  setZoom: (zoom: number) => void
  toggleSafeArea: () => void
  toggleGrid: () => void
  pushHistory: (project: StudioProject) => void
  undo: () => StudioProject | null
  redo: () => StudioProject | null
  canUndo: () => boolean
  canRedo: () => boolean
}

const createDefaultParams = (): TemplateParams => ({
  ratio: '16:9',
  resolution: '1080p',
  fps: 30,
  duration: 10,
  background: { type: 'transparent' },
  seed: Date.now(),
})

const createDefaultStudioProject = (): StudioProject => ({
  version: 1,
  name: 'Untitled Project',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  duration: 30,
  fps: 30,
  ratio: '16:9',
  resolution: '1080p',
  background: { type: 'transparent' },
  tracks: [],
  seed: Date.now(),
})

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentTemplate: null,
      params: createDefaultParams(),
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
      
      setTemplate: (template) => {
        const params = template ? createDefaultParams() : get().params
        if (template) {
          const defaults = template.defaults as Record<string, unknown>
          Object.assign(params, defaults)
          params.duration = template.getDuration(params)
        }
        set({ currentTemplate: template, params, duration: params.duration, seed: Date.now() })
      },
      
      setParams: (newParams) => {
        const current = get().params
        const merged = { ...current, ...newParams }
        if (get().currentTemplate) {
          merged.duration = get().currentTemplate!.getDuration(merged)
        }
        set({ params: merged, duration: merged.duration })
      },
      
      setParam: (key, value) => {
        const current = get().params
        const template = get().currentTemplate
        let clampedValue = value
        
        if (template && typeof value === 'number') {
          const field = template.schema[key]
          if (field && field.type === 'number') {
            if (field.min !== undefined && value < field.min) clampedValue = field.min
            if (field.max !== undefined && value > field.max) clampedValue = field.max
          }
        }
        
        const merged = { ...current, [key]: clampedValue }
        if (template) {
          merged.duration = template.getDuration(merged)
        }
        set({ params: merged, duration: merged.duration })
      },
      
      setAssets: (assets) => set({ assets }),
      
      addAsset: (asset) => {
        const assets = new Map(get().assets)
        assets.set(asset.id, asset)
        set({ assets })
      },
      
      removeAsset: (id) => {
        const assets = new Map(get().assets)
        assets.delete(id)
        set({ assets })
      },
      
      setPlaying: (playing) => set({ isPlaying: playing }),
      
      setCurrentTime: (time) => set({ currentTime: time }),
      
      setDuration: (duration) => set({ duration }),
      
      setSeed: (seed) => set({ seed }),
      
      setPresetName: (name) => set({ presetName: name }),
      
      resetParams: () => {
        const template = get().currentTemplate
        if (template) {
          const params = createDefaultParams()
          Object.assign(params, template.defaults)
          params.duration = template.getDuration(params)
          set({ params, duration: params.duration, seed: Date.now() })
        }
      },
      
      setMode: (mode) => set({ mode }),
      
      setStudioProject: (project) => {
        if (project) {
          const history = [project]
          set({ studioProject: project, history, historyIndex: 0, mode: 'studio' })
        } else {
          set({ studioProject: null, history: [], historyIndex: -1 })
        }
      },
      
      updateStudioProject: (updates) => {
        const project = get().studioProject
        if (project) {
          const updated = { ...project, ...updates, updatedAt: Date.now() }
          set({ studioProject: updated })
        }
      },
      
      addTrack: (track) => {
        const project = get().studioProject
        if (project) {
          const updated = { ...project, tracks: [...project.tracks, track], updatedAt: Date.now() }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      removeTrack: (trackId) => {
        const project = get().studioProject
        if (project) {
          const updated = { ...project, tracks: project.tracks.filter(t => t.id !== trackId), updatedAt: Date.now() }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      updateTrack: (trackId, updates) => {
        const project = get().studioProject
        if (project) {
          const updated = {
            ...project,
            tracks: project.tracks.map(t => t.id === trackId ? { ...t, ...updates } : t),
            updatedAt: Date.now()
          }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      reorderTracks: (fromIndex, toIndex) => {
        const project = get().studioProject
        if (project && fromIndex !== toIndex) {
          const newTracks = [...project.tracks]
          const [removed] = newTracks.splice(fromIndex, 1)
          newTracks.splice(toIndex, 0, removed)
          const updated = {
            ...project,
            tracks: newTracks,
            updatedAt: Date.now()
          }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      addClip: (trackId, clip) => {
        const project = get().studioProject
        if (project) {
          const updated = {
            ...project,
            tracks: project.tracks.map(t => 
              t.id === trackId ? { ...t, clips: [...t.clips, clip] } : t
            ),
            updatedAt: Date.now()
          }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      removeClip: (clipId) => {
        const project = get().studioProject
        if (project) {
          const updated = {
            ...project,
            tracks: project.tracks.map(t => ({
              ...t,
              clips: t.clips.filter(c => c.id !== clipId)
            })),
            updatedAt: Date.now()
          }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      updateClip: (clipId, updates) => {
        const project = get().studioProject
        if (project) {
          const updated = {
            ...project,
            tracks: project.tracks.map(t => ({
              ...t,
              clips: t.clips.map(c => c.id === clipId ? { ...c, ...updates } : c)
            })),
            updatedAt: Date.now()
          }
          get().pushHistory(updated)
          set({ studioProject: updated })
        }
      },
      
      setSelectedClip: (clipId) => set({ selectedClipId: clipId }),
      
      setSelectedTrack: (trackId) => set({ selectedTrackId: trackId }),
      
      setPlayhead: (time) => set({ playhead: time }),
      
      setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(10, zoom)) }),
      
      toggleSafeArea: () => set((state) => ({ showSafeArea: !state.showSafeArea })),
      
      toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
      
      pushHistory: (project) => {
        const { history, historyIndex } = get()
        const newHistory = history.slice(0, historyIndex + 1)
        newHistory.push(project)
        if (newHistory.length > 50) newHistory.shift()
        set({ history: newHistory, historyIndex: newHistory.length - 1 })
      },
      
      undo: () => {
        const { history, historyIndex } = get()
        if (historyIndex > 0) {
          const newIndex = historyIndex - 1
          const project = history[newIndex]
          set({ studioProject: project, historyIndex: newIndex })
          return project
        }
        return null
      },
      
      redo: () => {
        const { history, historyIndex } = get()
        if (historyIndex < history.length - 1) {
          const newIndex = historyIndex + 1
          const project = history[newIndex]
          set({ studioProject: project, historyIndex: newIndex })
          return project
        }
        return null
      },
      
      canUndo: () => get().historyIndex > 0,
      
      canRedo: () => get().historyIndex < get().history.length - 1,
    }),
    {
      name: 'well-motion-editor',
      partialize: (state) => ({
        mode: state.mode,
        showSafeArea: state.showSafeArea,
        showGrid: state.showGrid,
      }),
    }
  )
)