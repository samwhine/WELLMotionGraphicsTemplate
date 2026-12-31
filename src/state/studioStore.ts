import { create } from "zustand";
import { clamp, type EasingName } from "@/engine/easing";
import { releaseImportedAsset, type ImportedAsset } from "@/engine/media";
import { easingOf, fpsOf, ratioOf } from "@/engine/schema";
import { RATIOS, type Params, type TemplateDef } from "@/engine/types";
import { themeFor } from "@/engine/theme";
import {
  MAX_TIMELINE_DURATION,
  clipTransformAt,
  findClip,
  makeClip,
  makeProject,
  makeTrack,
  timelineDuration,
  type ClipTransform,
  type StudioClip,
  type StudioProject,
  type TrackKind,
} from "@/engine/timeline";
import { getTemplate } from "@/templates/registry";
import {
  addTrack as addTrackOp,
  deleteClip,
  duplicateClip,
  moveClip as moveClipOp,
  moveTrack as moveTrackOp,
  normalizeClip,
  resolveTargetTrack,
  splitClipAt,
  trimClipEnd,
  trimClipStart,
  newKeyframeId,
  MIN_CLIP_DURATION,
} from "./studioOps";

export type MediaAssetRecord = ImportedAsset;

const HISTORY_LIMIT = 60;
const COALESCE_MS = 900;

export function templateBackground(tpl: TemplateDef, params: Params): string {
  const bg = typeof params.bg === "string" ? params.bg : "preset";
  if (bg === "transparent") return "transparent";
  if (bg === "solid" || bg === "gradient") {
    return typeof params.bg1 === "string" && params.bg1.trim() ? params.bg1 : "#0b0d12";
  }
  const theme = themeFor({ ...tpl.defaults, ...params });
  return theme.bgPreset[1] || theme.bgPreset[0] || "#0b0d12";
}

function placeRange(requestedStart: number, duration: number): { start: number; duration: number } {
  const dur = clamp(duration, MIN_CLIP_DURATION, MAX_TIMELINE_DURATION);
  const start = clamp(requestedStart, 0, Math.max(0, MAX_TIMELINE_DURATION - dur));
  return { start, duration: dur };
}

function buildTemplateClip(
  tpl: TemplateDef,
  params: Params,
  requestedStart: number,
  durationOverride?: number,
): StudioClip {
  const dur = durationOverride ?? tpl.getDuration(params);
  const range = placeRange(requestedStart, dur);
  const clip = makeClip({
    kind: "template",
    name: tpl.name,
    start: range.start,
    duration: range.duration,
    templateId: tpl.id,
    params: { ...params },
  });
  clip.sourceDuration = range.duration;
  clip.trimStart = 0;
  // Template-level enter/exit moves to the Studio layer so both composites look the same.
  clip.enter = typeof params.enter === "string" ? params.enter : "fade";
  clip.exit = typeof params.exit === "string" ? params.exit : "fade";
  clip.enterDur = clamp(typeof params.enterDur === "number" ? params.enterDur : 0.55, 0.05, 5);
  clip.exitDur = clamp(typeof params.exitDur === "number" ? params.exitDur : 0.35, 0.05, 5);
  clip.easing = easingOf(params);
  clip.spring = typeof params.spring === "string" ? params.spring : "lembut";
  // Effects stay inside template params (they include text effects Studio layers cannot draw).
  clip.effects = [];
  return clip;
}

export interface AddTextOptions {
  text?: string;
  name?: string;
  duration?: number;
}

interface StudioState {
  project: StudioProject | null;
  assets: MediaAssetRecord[];
  selectedClipId: string | null;
  selectedTrackIndex: number | null;
  time: number;
  playing: boolean;
  pxPerSec: number;
  snap: boolean;
  past: StudioProject[];
  future: StudioProject[];
  editKey: string | null;
  editAt: number;
  importError: string | null;
  importing: boolean;

  newProject: (ratio?: string, fps?: number) => void;
  loadFromTemplate: (templateId: string, params: Params) => void;
  update: (recipe: (draft: StudioProject) => void, opts?: { key?: string; history?: boolean }) => void;
  undo: () => void;
  redo: () => void;
  selectClip: (clipId: string | null, trackIndex?: number | null) => void;
  setSelectedTrack: (index: number | null) => void;
  setTime: (t: number) => void;
  setPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  setPxPerSec: (v: number) => void;
  setSnap: (v: boolean) => void;
  setProjectName: (name: string) => void;
  setProjectRatio: (ratio: string) => void;
  setProjectFps: (fps: number) => void;
  setProjectBg: (bg: string) => void;

  addTemplate: (templateId: string) => void;
  addTextClip: (opts?: AddTextOptions) => string | null;
  addMediaAsset: (record: MediaAssetRecord) => string | null;
  removeAsset: (assetId: string) => { ok: boolean; reason?: string };
  setImportState: (importing: boolean, error?: string | null) => void;

  moveClip: (clipId: string, start: number, key?: string) => void;
  trimClipStart: (clipId: string, start: number, key?: string) => void;
  trimClipEnd: (clipId: string, end: number, key?: string) => void;
  splitSelected: (at?: number) => void;
  splitAt: (clipId: string, at: number) => void;
  duplicateSelected: () => void;
  duplicateClip: (clipId: string) => void;
  deleteSelected: () => void;
  deleteClip: (clipId: string) => void;
  setClipTransform: (clipId: string, patch: Partial<ClipTransform>, key?: string) => void;
  setClipProps: (clipId: string, patch: Partial<StudioClip>, key?: string) => void;
  toggleClipEffect: (clipId: string, effect: string) => void;
  addKeyframe: (clipId: string) => void;
  removeKeyframe: (clipId: string, kfId: string) => void;
  setKeyframeEasing: (clipId: string, kfId: string, easing: EasingName) => void;
  clearKeyframes: (clipId: string) => void;
  toggleTrackFlag: (trackIndex: number, flag: "hidden" | "locked" | "muted") => void;
  moveTrackBy: (trackIndex: number, dir: -1 | 1) => void;
  addEmptyTrack: (kind: TrackKind) => void;
  removeEmptyTrack: (trackIndex: number) => void;
}

function freshProject(ratio: string, fps: number): StudioProject {
  const r = ratio in RATIOS ? ratio : "16:9";
  const dims = RATIOS[r];
  const project = makeProject(r, dims.w, dims.h, fps === 60 ? 60 : 30);
  const visual = makeTrack("visual", 1);
  visual.name = "Layer 1";
  const audio = makeTrack("audio", 1);
  audio.name = "Audio 1";
  project.tracks = [visual, audio];
  return project;
}

function releaseAll(assets: MediaAssetRecord[]): void {
  for (const a of assets) releaseImportedAsset(a);
}

export const useStudioStore = create<StudioState>((set, get) => ({
  project: null,
  assets: [],
  selectedClipId: null,
  selectedTrackIndex: null,
  time: 0,
  playing: false,
  pxPerSec: 64,
  snap: true,
  past: [],
  future: [],
  editKey: null,
  editAt: 0,
  importError: null,
  importing: false,

  newProject: (ratio = "16:9", fps = 30) => {
    releaseAll(get().assets);
    set({
      project: freshProject(ratio, fps),
      assets: [],
      selectedClipId: null,
      selectedTrackIndex: 0,
      time: 0,
      playing: false,
      past: [],
      future: [],
      editKey: null,
      editAt: 0,
      importError: null,
      importing: false,
    });
  },

  loadFromTemplate: (templateId, params) => {
    const tpl = getTemplate(templateId);
    if (!tpl) return;
    releaseAll(get().assets);
    const ratio = tpl.ratios && tpl.ratios.length > 0 && !tpl.ratios.includes(ratioOf(params)) ? tpl.ratios[0] : ratioOf(params);
    const dims = RATIOS[ratio] ?? RATIOS["16:9"];
    const fps = fpsOf(params);
    const project = makeProject(ratio, dims.w, dims.h, fps);
    project.name = tpl.name;
    project.bg = templateBackground(tpl, params);
    const clip = buildTemplateClip(tpl, params, 0);
    const top = makeTrack("visual", 2);
    top.name = "Layer 2";
    const base = makeTrack("visual", 1);
    base.name = "Template";
    base.clips.push(clip);
    const audio = makeTrack("audio", 1);
    audio.name = "Audio 1";
    project.tracks = [top, base, audio];
    set({
      project,
      assets: [],
      selectedClipId: clip.id,
      selectedTrackIndex: 1,
      time: 0,
      playing: false,
      past: [],
      future: [],
      editKey: null,
      editAt: 0,
      importError: null,
      importing: false,
    });
  },

  update: (recipe, opts = {}) => {
    const state = get();
    if (!state.project) return;
    const draft = structuredClone(state.project);
    recipe(draft);
    const history = opts.history !== false;
    const key = opts.key ?? null;
    const now = Date.now();
    let past = state.past;
    let editKey = state.editKey;
    let editAt = state.editAt;
    if (history) {
      const coalesce = key != null && state.editKey === key && now - state.editAt < COALESCE_MS;
      if (!coalesce) past = [...past.slice(-(HISTORY_LIMIT - 1)), state.project];
      editKey = key;
      editAt = now;
    }
    set({ project: draft, past, future: [], editKey, editAt });
  },

  undo: () => {
    const { past, project, future, selectedClipId } = get();
    if (!project || past.length === 0) return;
    const prev = past[past.length - 1];
    set({
      project: prev,
      past: past.slice(0, -1),
      future: [project, ...future].slice(0, HISTORY_LIMIT),
      playing: false,
      editKey: null,
      editAt: 0,
      selectedClipId: selectedClipId && findClip(prev, selectedClipId) ? selectedClipId : null,
    });
  },

  redo: () => {
    const { past, project, future, selectedClipId } = get();
    if (!project || future.length === 0) return;
    const next = future[0];
    set({
      project: next,
      past: [...past, project].slice(-HISTORY_LIMIT),
      future: future.slice(1),
      playing: false,
      editKey: null,
      editAt: 0,
      selectedClipId: selectedClipId && findClip(next, selectedClipId) ? selectedClipId : null,
    });
  },

  selectClip: (clipId, trackIndex) => {
    const state = get();
    if (clipId && state.project) {
      const loc = findClip(state.project, clipId);
      set({ selectedClipId: clipId, selectedTrackIndex: trackIndex ?? loc?.trackIndex ?? state.selectedTrackIndex });
    } else {
      set({ selectedClipId: null });
    }
  },

  setSelectedTrack: (index) => set({ selectedTrackIndex: index }),

  setTime: (t) => {
    const { project } = get();
    const dur = project ? timelineDuration(project) : 0;
    set({ time: clamp(t, 0, Math.max(0, dur)) });
  },

  setPlaying: (playing) => set({ playing }),
  togglePlaying: () => {
    const { project } = get();
    if (!project || timelineDuration(project) <= 0) return;
    set((s) => ({ playing: !s.playing }));
  },
  setPxPerSec: (v) => set({ pxPerSec: clamp(v, 12, 320) }),
  setSnap: (v) => set({ snap: v }),

  setProjectName: (name) => {
    const state = get();
    if (!state.project) return;
    set({ project: { ...state.project, name } });
  },

  setProjectRatio: (ratio) => {
    if (!(ratio in RATIOS)) return;
    const dims = RATIOS[ratio];
    get().update((draft) => {
      draft.ratio = ratio;
      draft.width = dims.w;
      draft.height = dims.h;
    });
  },

  setProjectFps: (fps) => {
    get().update((draft) => {
      draft.fps = fps === 60 ? 60 : 30;
    });
  },

  setProjectBg: (bg) => {
    get().update((draft) => {
      draft.bg = bg;
    }, { key: "project:bg" });
  },

  addTemplate: (templateId) => {
    const tpl = getTemplate(templateId);
    const state = get();
    if (!tpl || !state.project) return;
    const params: Params = {
      ...tpl.defaults,
      ratio: state.project.ratio,
      fps: String(state.project.fps),
    };
    const clip = buildTemplateClip(tpl, params, state.time);
    get().update((draft) => {
      const target = resolveTargetTrack(draft, "visual", state.selectedTrackIndex);
      target.track.clips.push(clip);
    });
    const loc = findClip(get().project!, clip.id);
    set({ selectedClipId: clip.id, selectedTrackIndex: loc?.trackIndex ?? state.selectedTrackIndex });
    get().setTime(clip.start);
  },

  addTextClip: (opts = {}) => {
    const state = get();
    if (!state.project) return null;
    const range = placeRange(state.time, opts.duration ?? 3);
    const clip = makeClip({
      kind: "text",
      name: opts.name ?? "Teks",
      start: range.start,
      duration: range.duration,
      text: opts.text ?? "Teks baru",
    });
    clip.enter = "fade";
    clip.exit = "fade";
    clip.enterDur = 0.3;
    clip.exitDur = 0.3;
    let id: string | null = null;
    get().update((draft) => {
      const target = resolveTargetTrack(draft, "visual", state.selectedTrackIndex);
      target.track.clips.push(clip);
      id = clip.id;
    });
    if (id) {
      const loc = findClip(get().project!, id);
      set({ selectedClipId: id, selectedTrackIndex: loc?.trackIndex ?? state.selectedTrackIndex });
      get().setTime(clip.start);
    }
    return id;
  },

  addMediaAsset: (record) => {
    const state = get();
    if (!state.project) return null;
    const withAsset = [...state.assets.filter((a) => a.id !== record.id), record];
    if (record.kind === "audio") {
      const sourceDur = record.duration > 0 ? record.duration : 5;
      const range = placeRange(state.time, sourceDur);
      const clip = makeClip({
        kind: "audio",
        name: record.name,
        start: range.start,
        duration: range.duration,
        assetId: record.id,
        sourceDuration: record.duration > 0 ? record.duration : undefined,
      });
      clip.enter = "none";
      clip.exit = "none";
      let id: string | null = null;
      set({ assets: withAsset });
      get().update((draft) => {
        const target = resolveTargetTrack(draft, "audio", state.selectedTrackIndex);
        target.track.clips.push(clip);
        id = clip.id;
      });
      if (id) {
        const loc = findClip(get().project!, id);
        set({ selectedClipId: id, selectedTrackIndex: loc?.trackIndex ?? state.selectedTrackIndex });
      }
      return id;
    }

    if (record.kind === "video") {
      const sourceDur = record.duration > 0 ? record.duration : 5;
      const range = placeRange(state.time, sourceDur);
      const clip = makeClip({
        kind: "video",
        name: record.name,
        start: range.start,
        duration: range.duration,
        assetId: record.id,
      });
      clip.sourceDuration = record.duration > 0 ? record.duration : undefined;
      clip.enter = "none";
      clip.exit = "none";
      let id: string | null = null;
      set({ assets: withAsset });
      get().update((draft) => {
        const target = resolveTargetTrack(draft, "visual", state.selectedTrackIndex);
        target.track.clips.push(clip);
        id = clip.id;
      });
      if (id) {
        const loc = findClip(get().project!, id);
        set({ selectedClipId: id, selectedTrackIndex: loc?.trackIndex ?? state.selectedTrackIndex });
        get().setTime(clip.start);
      }
      return id;
    }

    // Still image.
    const range = placeRange(state.time, 4);
    const clip = makeClip({
      kind: "image",
      name: record.name,
      start: range.start,
      duration: range.duration,
      assetId: record.id,
      fit: "cover",
    });
    clip.enter = "fade";
    clip.exit = "fade";
    clip.enterDur = 0.3;
    clip.exitDur = 0.3;
    let id: string | null = null;
    set({ assets: withAsset });
    get().update((draft) => {
      const target = resolveTargetTrack(draft, "visual", state.selectedTrackIndex);
      target.track.clips.push(clip);
      id = clip.id;
    });
    if (id) {
      const loc = findClip(get().project!, id);
      set({ selectedClipId: id, selectedTrackIndex: loc?.trackIndex ?? state.selectedTrackIndex });
      get().setTime(clip.start);
    }
    return id;
  },

  removeAsset: (assetId) => {
    const state = get();
    if (!state.project) return { ok: false, reason: "No project yet." };
    for (const track of state.project.tracks) {
      for (const clip of track.clips) {
        if (clip.assetId === assetId) {
          return { ok: false, reason: "The media is still used by clips on the timeline. Delete those clips first." };
        }
      }
    }
    const asset = state.assets.find((a) => a.id === assetId);
    if (asset) releaseImportedAsset(asset);
    set({ assets: state.assets.filter((a) => a.id !== assetId) });
    return { ok: true };
  },

  setImportState: (importing, error = null) => set({ importing, importError: error }),

  moveClip: (clipId, start, key) => {
    get().update((draft) => {
      moveClipOp(draft, clipId, start);
    }, { key });
  },

  trimClipStart: (clipId, start, key) => {
    get().update((draft) => {
      trimClipStart(draft, clipId, start);
    }, { key });
  },

  trimClipEnd: (clipId, end, key) => {
    get().update((draft) => {
      trimClipEnd(draft, clipId, end);
    }, { key });
  },

  splitSelected: (at) => {
    const { selectedClipId, time } = get();
    if (!selectedClipId) return;
    get().splitAt(selectedClipId, at ?? time);
  },

  splitAt: (clipId, at) => {
    const state = get();
    if (!state.project) return;
    let newId: string | null = null;
    get().update((draft) => {
      newId = splitClipAt(draft, clipId, at);
    });
    if (newId) {
      const loc = findClip(get().project!, newId);
      set({ selectedClipId: newId, selectedTrackIndex: loc?.trackIndex ?? state.selectedTrackIndex });
    }
  },

  duplicateSelected: () => {
    const { selectedClipId } = get();
    if (selectedClipId) get().duplicateClip(selectedClipId);
  },

  duplicateClip: (clipId) => {
    let newId: string | null = null;
    get().update((draft) => {
      newId = duplicateClip(draft, clipId);
    });
    if (newId) {
      const loc = findClip(get().project!, newId);
      set({ selectedClipId: newId, selectedTrackIndex: loc?.trackIndex ?? get().selectedTrackIndex });
    }
  },

  deleteSelected: () => {
    const { selectedClipId } = get();
    if (selectedClipId) get().deleteClip(selectedClipId);
  },

  deleteClip: (clipId) => {
    const state = get();
    if (!state.project) return;
    get().update((draft) => {
      deleteClip(draft, clipId);
    });
    if (state.selectedClipId === clipId) set({ selectedClipId: null });
  },

  setClipTransform: (clipId, patch, key) => {
    const { time } = get();
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      const clip = loc.clip;
      if (clip.keyframes.length === 0) {
        Object.assign(clip, patch);
        return;
      }
      const local = clamp(time - clip.start, 0, clip.duration);
      const existing = clip.keyframes.find((k) => Math.abs(k.time - local) < 0.02);
      if (existing) {
        Object.assign(existing, patch);
        return;
      }
      const cur = clipTransformAt(clip, local);
      clip.keyframes.push({
        id: newKeyframeId(),
        time: local,
        ...cur,
        ...patch,
        easing: "ease-in-out",
      });
      clip.keyframes.sort((a, b) => a.time - b.time);
    }, { key: key ?? `transform:${clipId}:${Object.keys(patch).join(",")}` });
  },

  setClipProps: (clipId, patch, key) => {
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      Object.assign(loc.clip, patch);
      normalizeClip(loc.clip);
    }, { key: key ?? `props:${clipId}:${Object.keys(patch).join(",")}` });
  },

  toggleClipEffect: (clipId, effect) => {
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      const clip = loc.clip;
      const list = Array.isArray(clip.effects) ? [...clip.effects] : [];
      const i = list.indexOf(effect);
      if (i >= 0) list.splice(i, 1);
      else list.push(effect);
      clip.effects = list;
    });
  },

  addKeyframe: (clipId) => {
    const { time } = get();
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      const clip = loc.clip;
      const local = clamp(time - clip.start, 0, clip.duration);
      if (clip.keyframes.some((k) => Math.abs(k.time - local) < 0.02)) return;
      const cur = clipTransformAt(clip, local);
      clip.keyframes.push({
        id: newKeyframeId(),
        time: local,
        x: cur.x,
        y: cur.y,
        scale: cur.scale,
        rotation: cur.rotation,
        opacity: cur.opacity,
        easing: "ease-in-out",
      });
      clip.keyframes.sort((a, b) => a.time - b.time);
    });
  },

  removeKeyframe: (clipId, kfId) => {
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      loc.clip.keyframes = loc.clip.keyframes.filter((k) => k.id !== kfId);
    });
  },

  setKeyframeEasing: (clipId, kfId, easing) => {
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      const kf = loc.clip.keyframes.find((k) => k.id === kfId);
      if (kf) kf.easing = easing;
    });
  },

  clearKeyframes: (clipId) => {
    get().update((draft) => {
      const loc = findClip(draft, clipId);
      if (!loc || loc.track.locked) return;
      loc.clip.keyframes = [];
    });
  },

  toggleTrackFlag: (trackIndex, flag) => {
    get().update((draft) => {
      const t = draft.tracks[trackIndex];
      if (!t) return;
      t[flag] = !t[flag];
    });
  },

  moveTrackBy: (trackIndex, dir) => {
    let nextIndex = trackIndex;
    let moved = false;
    get().update((draft) => {
      const idx = moveTrackOp(draft, trackIndex, dir);
      if (idx !== trackIndex) {
        nextIndex = idx;
        moved = true;
      }
    });
    if (moved) {
      set((s) => ({ selectedTrackIndex: s.selectedTrackIndex === trackIndex ? nextIndex : s.selectedTrackIndex }));
    }
  },

  addEmptyTrack: (kind) => {
    let index = 0;
    get().update((draft) => {
      const res = addTrackOp(draft, kind);
      index = res.index;
    });
    set({ selectedTrackIndex: index });
  },

  removeEmptyTrack: (trackIndex) => {
    const state = get();
    if (!state.project) return;
    const t = state.project.tracks[trackIndex];
    if (!t || t.clips.length > 0) return;
    const sameKind = state.project.tracks.filter((tr) => tr.kind === t.kind);
    if (sameKind.length <= 1) return;
    get().update((draft) => {
      draft.tracks.splice(trackIndex, 1);
    });
    set((s) => ({
      selectedTrackIndex: s.selectedTrackIndex === trackIndex ? null : s.selectedTrackIndex != null && s.selectedTrackIndex > trackIndex ? s.selectedTrackIndex - 1 : s.selectedTrackIndex,
    }));
  },
}));
