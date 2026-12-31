export type Params = Record<string, unknown>;

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "slider"
  | "color"
  | "select"
  | "boolean"
  | "effects"
  | "photos"
  | "list"
  | "image";

export interface ParamField {
  key: string;
  label: string;
  type: FieldType;
  group?: string;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  help?: string;
  itemFields?: ParamField[];
  maxItems?: number;
  minItems?: number;
  maxPhotos?: number;
  minPhotos?: number;
  itemLabelKey?: string;
  defaultItem?: Record<string, unknown>;
  allowEmpty?: boolean;
  /** Field hanya ditampilkan bila nilai field lain (params/default) ada di daftar `in`. */
  visibleWhen?: { key: string; in: string[] };
}

/** True when a field should be visible for the current control values. */
export function isFieldVisible(field: ParamField, values: Record<string, unknown>): boolean {
  const cond = field.visibleWhen;
  if (!cond) return true;
  return cond.in.includes(String(values[cond.key] ?? ""));
}

export interface PhotoRef {
  src: string;
  zoom?: number;
  panX?: number;
  panY?: number;
}

export interface RenderAssets {
  getImage(id: string | null | undefined): CanvasImageSource | null;
  /** Optional natural aspect (w/h) for an asset; used for cover-fit. */
  getAspect?(id: string | null | undefined): number;
}

export type StyleMode = "light" | "dark" | "glass";

export interface Theme {
  mode: StyleMode;
  bgPreset: [string, string];
  surface: string;
  surface2: string;
  surfaceSolid: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  isGlass: boolean;
  dark: boolean;
}

export interface SafeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  /** Seconds from clip start. */
  t: number;
  /** Clip duration in seconds. */
  duration: number;
  width: number;
  height: number;
  params: Params;
  assets: RenderAssets;
  theme: Theme;
  /** Safe content rect (respects the safe area toggle). */
  safe: SafeRect;
  /** Scale unit: min(width, height) / 1080. Handy for responsive text. */
  u: number;
}

export interface TemplateDef {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  description: string;
  schema: ParamField[];
  defaults: Params;
  getDuration(params: Params): number;
  render(c: RenderContext): void;
  /** "feed" exports as a ZIP of per-slide PNG/JPG images instead of video. */
  exportKind?: "video" | "feed";
  minPhotos?: number;
  maxPhotos?: number;
  /** Allowed aspect ratios; undefined means all. */
  ratios?: string[];
  /** Base schema keys hidden for this template (option has no effect here). */
  omitFields?: string[];
  /** Per-field overrides merged after base schema is built (e.g. trimmed option list). */
  fieldOverrides?: Record<string, Partial<ParamField>>;
}

export const RATIOS: Record<string, { w: number; h: number; label: string }> = {
  "16:9": { w: 1920, h: 1080, label: "16:9 (1920×1080)" },
  "9:16": { w: 1080, h: 1920, label: "9:16 (1080×1920)" },
  "1:1": { w: 1080, h: 1080, label: "1:1 (1080×1080)" },
  "4:5": { w: 1080, h: 1350, label: "4:5 (1080×1350)" },
};

export function dimensionsFor(ratio: string): { w: number; h: number } {
  const r = RATIOS[ratio] ?? RATIOS["16:9"];
  return { w: r.w, h: r.h };
}
