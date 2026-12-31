import { create } from "zustand";
import { fontOption } from "@/engine/fonts";
import { resolveParams } from "@/engine/preset";
import { RATIOS, type Params } from "@/engine/types";
import { getTemplate } from "@/templates/registry";

const HISTORY_LIMIT = 60;
const COALESCE_MS = 650;

interface EditorState {
  templateId: string | null;
  params: Params;
  /** Global font override for preview and export; "" follows each template. */
  fontId: string;
  time: number;
  playing: boolean;
  past: Params[];
  future: Params[];
  editKey: string | null;
  editAt: number;
  open: (templateId: string, initial?: Params) => void;
  close: () => void;
  setFontId: (fontId: string) => void;
  setParam: (key: string, value: unknown) => void;
  patchParams: (patch: Params) => void;
  replaceParams: (params: Params) => void;
  reset: () => void;
  undo: () => void;
  redo: () => void;
  setTime: (t: number) => void;
  setPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
}

function fontOptionExists(fontId: string): boolean {
  return fontId === "" || fontOption(fontId) !== undefined;
}

function normalized(templateId: string, raw: unknown): Params {
  const tpl = getTemplate(templateId);
  if (!tpl) return {};
  const params = resolveParams(tpl, raw);
  if (tpl.ratios && tpl.ratios.length > 0 && !tpl.ratios.includes(String(params.ratio))) {
    params.ratio = tpl.ratios[0];
  }
  if (!(String(params.ratio) in RATIOS)) params.ratio = "16:9";
  return params;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  templateId: null,
  params: {},
  fontId: "",
  time: 0,
  playing: false,
  past: [],
  future: [],
  editKey: null,
  editAt: 0,

  open: (templateId, initial) => {
    const tpl = getTemplate(templateId);
    if (!tpl) return;
    set({
      templateId,
      params: normalized(templateId, initial ?? tpl.defaults),
      time: 0,
      playing: tpl.exportKind !== "feed",
      past: [],
      future: [],
      editKey: null,
      editAt: 0,
    });
  },

  close: () => set({ templateId: null, params: {}, time: 0, playing: false, past: [], future: [], editKey: null }),

  setFontId: (fontId) => set({ fontId: fontOptionExists(fontId) ? fontId : "" }),

  setParam: (key, value) => {
    const { templateId, params, past, editKey, editAt } = get();
    if (!templateId) return;
    const tpl = getTemplate(templateId);
    if (!tpl) return;
    const now = Date.now();
    const coalesce = editKey === key && now - editAt < COALESCE_MS;
    const next: Params = { ...params, [key]: value };
    if (key === "ratio" && tpl.ratios && tpl.ratios.length > 0 && !tpl.ratios.includes(String(value))) {
      next.ratio = tpl.ratios[0];
    }
    const nextPast = coalesce ? past : [...past.slice(-(HISTORY_LIMIT - 1)), params];
    set({ params: next, past: nextPast, future: [], editKey: key, editAt: now });
  },

  patchParams: (patch) => {
    const { templateId, params, past } = get();
    if (!templateId) return;
    set({
      params: { ...params, ...patch },
      past: [...past.slice(-(HISTORY_LIMIT - 1)), params],
      future: [],
      editKey: null,
      editAt: 0,
    });
  },

  replaceParams: (params) => {
    const { templateId, params: current, past } = get();
    if (!templateId) return;
    set({
      params: normalized(templateId, params),
      past: [...past.slice(-(HISTORY_LIMIT - 1)), current],
      future: [],
      editKey: null,
      editAt: 0,
    });
  },

  reset: () => {
    const { templateId, params, past } = get();
    if (!templateId) return;
    const tpl = getTemplate(templateId);
    if (!tpl) return;
    set({
      params: normalized(templateId, tpl.defaults),
      time: 0,
      playing: false,
      past: [...past.slice(-(HISTORY_LIMIT - 1)), params],
      future: [],
      editKey: null,
      editAt: 0,
    });
  },

  undo: () => {
    const { past, params, future } = get();
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    set({
      params: prev,
      past: past.slice(0, -1),
      future: [params, ...future].slice(0, HISTORY_LIMIT),
      editKey: null,
      editAt: 0,
    });
  },

  redo: () => {
    const { past, params, future } = get();
    if (future.length === 0) return;
    const next = future[0];
    set({
      params: next,
      past: [...past, params].slice(-HISTORY_LIMIT),
      future: future.slice(1),
      editKey: null,
      editAt: 0,
    });
  },

  setTime: (t) => set({ time: Math.max(0, t) }),
  setPlaying: (playing) => set({ playing }),
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
}));
