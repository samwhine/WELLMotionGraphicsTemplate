import type { ParamField, Params, PhotoRef, TemplateDef } from "./types";
import { RATIOS } from "./types";
import { EASING_OPTIONS, type EasingName } from "./easing";
import { SPRING_OPTIONS } from "./spring";

export const ENTER_EXIT = [
  { value: "none", label: "Tidak ada" },
  { value: "fade", label: "Fade" },
  { value: "slide-up", label: "Slide naik" },
  { value: "slide-down", label: "Slide turun" },
  { value: "slide-left", label: "Slide kiri" },
  { value: "slide-right", label: "Slide kanan" },
  { value: "scale", label: "Scale" },
  { value: "pop", label: "Pop" },
  { value: "blur", label: "Blur" },
  { value: "wipe", label: "Wipe" },
  { value: "mask-reveal", label: "Mask reveal" },
  { value: "flip-3d", label: "Flip 3D" },
];

export const TEXT_EFFECTS = [
  { value: "typewriter", label: "Typewriter" },
  { value: "stagger", label: "Stagger" },
  { value: "glitch", label: "Glitch" },
  { value: "gradient-sweep", label: "Gradient sweep" },
];

export const LOOK_EFFECTS = [
  { value: "glass", label: "Glass" },
  { value: "glow", label: "Glow" },
  { value: "shadow", label: "Shadow" },
  { value: "grain", label: "Grain" },
  { value: "vignette", label: "Vignette" },
  { value: "motion-blur", label: "Motion blur" },
];

export const OVERLAY_EFFECTS = [
  { value: "confetti", label: "Confetti" },
  { value: "light-sweep", label: "Light sweep" },
  { value: "sparkle", label: "Sparkle" },
];

export const PHOTO_TRANSITION_OPTIONS = [
  { value: "crossfade", label: "Crossfade" },
  { value: "zoom", label: "Zoom" },
  { value: "push", label: "Push" },
  { value: "page-curl", label: "Page curl" },
];

export const ALL_EFFECTS = [...TEXT_EFFECTS, ...LOOK_EFFECTS, ...OVERLAY_EFFECTS, ...PHOTO_TRANSITION_OPTIONS];

export const EFFECT_GROUPS: { label: string; items: { value: string; label: string }[] }[] = [
  { label: "Teks", items: TEXT_EFFECTS },
  { label: "Look", items: LOOK_EFFECTS },
  { label: "Overlay", items: OVERLAY_EFFECTS },
  { label: "Transisi foto", items: PHOTO_TRANSITION_OPTIONS },
];

export const DEFAULT_PHOTOS: PhotoRef[] = [
  { src: "sample:1", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:2", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:3", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:4", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:5", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:6", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:7", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:8", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:9", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:10", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:11", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:12", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:13", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:14", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:15", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:16", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:17", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:18", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:19", zoom: 1, panX: 0, panY: 0 },
  { src: "sample:20", zoom: 1, panX: 0, panY: 0 },
];

export const BASE_SCHEMA: ParamField[] = [
  {
    key: "style",
    label: "Preset gaya",
    type: "select",
    group: "Gaya",
    options: [
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
      { value: "glass", label: "Glass" },
    ],
  },
  { key: "accent", label: "Warna aksen", type: "color", group: "Gaya" },
  { key: "color", label: "Warna teks (kosong = tema)", type: "color", group: "Gaya" },
  {
    key: "fontSize",
    label: "Ukuran font",
    type: "slider",
    group: "Gaya",
    min: 60,
    max: 140,
    step: 1,
  },
  {
    key: "bg",
    label: "Background",
    type: "select",
    group: "Gaya",
    options: [
      { value: "preset", label: "Preset gaya" },
      { value: "solid", label: "Warna solid" },
      { value: "gradient", label: "Gradient" },
      { value: "transparent", label: "Transparan" },
    ],
  },
  { key: "bg1", label: "Warna background 1", type: "color", group: "Gaya", visibleWhen: { key: "bg", in: ["solid", "gradient"] } },
  { key: "bg2", label: "Warna background 2", type: "color", group: "Gaya", visibleWhen: { key: "bg", in: ["gradient"] } },
  { key: "enter", label: "Animasi masuk", type: "select", group: "Gerak", options: ENTER_EXIT },
  { key: "exit", label: "Animasi keluar", type: "select", group: "Gerak", options: ENTER_EXIT },
  {
    key: "enterDur",
    label: "Durasi masuk (dtk)",
    type: "slider",
    group: "Gerak",
    min: 0.1,
    max: 2,
    step: 0.05,
    visibleWhen: { key: "enter", in: ENTER_EXIT.map((o) => o.value).filter((v) => v !== "none") },
  },
  { key: "exitDur", label: "Durasi keluar (dtk)", type: "slider", group: "Gerak", min: 0.1, max: 2, step: 0.05 },
  { key: "delay", label: "Delay (dtk)", type: "slider", group: "Gerak", min: 0, max: 3, step: 0.05 },
  { key: "duration", label: "Durasi (dtk)", type: "slider", group: "Gerak", min: 0.5, max: 20, step: 0.1 },
  { key: "spring", label: "Preset spring", type: "select", group: "Gerak", options: SPRING_OPTIONS },
  {
    key: "easing",
    label: "Easing masuk/keluar",
    type: "select",
    group: "Gerak",
    options: [{ value: "spring", label: "Spring" }, ...EASING_OPTIONS],
  },
  { key: "effects", label: "Effect tambahan", type: "effects", group: "Gerak" },
  { key: "posX", label: "Posisi X", type: "slider", group: "Transform", min: -0.5, max: 0.5, step: 0.01 },
  { key: "posY", label: "Posisi Y", type: "slider", group: "Transform", min: -0.5, max: 0.5, step: 0.01 },
  { key: "scale", label: "Skala", type: "slider", group: "Transform", min: 0.3, max: 2, step: 0.01 },
  { key: "safeArea", label: "Safe area", type: "boolean", group: "Transform" },
  {
    key: "ratio",
    label: "Rasio",
    type: "select",
    group: "Format",
    options: Object.entries(RATIOS).map(([value, r]) => ({ value, label: r.label })),
  },
  {
    key: "fps",
    label: "FPS",
    type: "select",
    group: "Format",
    options: [
      { value: "30", label: "30 fps" },
      { value: "60", label: "60 fps" },
    ],
  },
];

export const BASE_DEFAULTS: Params = {
  style: "light",
  accent: "#0a84ff",
  color: "",
  fontSize: 100,
  bg: "preset",
  bg1: "#f2f2f7",
  bg2: "#e5e5ea",
  enter: "slide-up",
  exit: "fade",
  enterDur: 0.55,
  exitDur: 0.35,
  delay: 0.15,
  duration: 4,
  spring: "lembut",
  easing: "spring",
  effects: [],
  posX: 0,
  posY: 0,
  scale: 1,
  safeArea: false,
  ratio: "16:9",
  fps: "30",
};

export function defineTemplate<T extends TemplateDef>(def: Omit<T, "schema" | "defaults"> & { schema: ParamField[]; defaults: Params }): TemplateDef {
  const baseKeys = new Set(BASE_SCHEMA.map((f) => f.key));
  const extra = def.schema.filter((f) => !baseKeys.has(f.key));
  // Template feed hanya mendukung rasio tertentu; batasi opsi select rasio umum ke daftar itu.
  const schema = [...BASE_SCHEMA, ...extra]
    .filter((f) => !def.omitFields?.includes(f.key))
    .map((f) => {
      let next = f;
      if (f.key === "ratio" && def.ratios) {
        next = { ...next, options: (next.options ?? []).filter((o) => def.ratios?.includes(o.value)) };
      }
      const override = def.fieldOverrides?.[f.key];
      return override ? { ...next, ...override } : next;
    });
  return {
    ...def,
    schema,
    defaults: { ...BASE_DEFAULTS, ...def.defaults },
  };
}

export function num(p: Params, key: string, fallback: number): number {
  const v = p[key];
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return fallback;
}

export function str(p: Params, key: string, fallback = ""): string {
  const v = p[key];
  return typeof v === "string" ? v : fallback;
}

export function bool(p: Params, key: string, fallback = false): boolean {
  const v = p[key];
  return typeof v === "boolean" ? v : fallback;
}

export function strList(p: Params, key: string): string[] {
  const v = p[key];
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string");
}

export function recordList(p: Params, key: string): Params[] {
  const v = p[key];
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is Params => typeof x === "object" && x !== null && !Array.isArray(x));
}

export function photosOf(p: Params, key = "photos"): PhotoRef[] {
  const out: PhotoRef[] = [];
  for (const item of recordList(p, key)) {
    const src = item.src;
    if (typeof src !== "string" || !src) continue;
    out.push({
      src,
      zoom: num(item, "zoom", 1),
      panX: num(item, "panX", 0),
      panY: num(item, "panY", 0),
    });
  }
  return out;
}

export function fontScale(p: Params): number {
  return num(p, "fontSize", 100) / 100;
}

export function ratioOf(p: Params): string {
  const r = str(p, "ratio", "16:9");
  return r in RATIOS ? r : "16:9";
}

export function fpsOf(p: Params): number {
  return str(p, "fps", "30") === "60" ? 60 : 30;
}

export function easingOf(p: Params): EasingName {
  const e = str(p, "easing", "spring");
  return (["linear", "ease-in", "ease-out", "ease-in-out", "expo-out", "back-out", "spring"] as string[]).includes(e)
    ? (e as EasingName)
    : "spring";
}

export function hasEffect(p: Params, name: string): boolean {
  return strList(p, "effects").includes(name);
}

export function newPhoto(src: string): PhotoRef {
  return { src, zoom: 1, panX: 0, panY: 0 };
}

export function defaultPhotos(n: number): PhotoRef[] {
  return DEFAULT_PHOTOS.slice(0, n).map((p) => ({ ...p }));
}

export function simpleDuration(p: Params): number {
  return Math.max(0.5, num(p, "duration", 4));
}
