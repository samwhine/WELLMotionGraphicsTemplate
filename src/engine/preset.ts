import { clamp } from "./easing";
import { ALL_EFFECTS, num } from "./schema";
import type { ParamField, Params, PhotoRef, TemplateDef } from "./types";

export const PRESET_APP = "WELLMotionGraphicsTemplate";
export const PRESET_VERSION = 1;

export interface PresetFile {
  app: string;
  version: number;
  templateId: string;
  name: string;
  params: Params;
}

export interface ParsedPreset {
  template: TemplateDef;
  name: string;
  params: Params;
}

const EFFECT_VALUES = new Set(ALL_EFFECTS.map((e) => e.value));
const COLOR_RE = /^[#a-zA-Z0-9(),.%\s-]+$/;

function isRecord(v: unknown): v is Params {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** True for references to user-uploaded files held only in memory. */
export function isUploadedRef(src: string): boolean {
  return src.startsWith("asset:") || src.startsWith("blob:");
}

function coerceNumber(field: ParamField, raw: unknown, fallback: number): number {
  let n = fallback;
  if (typeof raw === "number" && Number.isFinite(raw)) n = raw;
  else if (typeof raw === "string" && raw.trim() !== "" && Number.isFinite(Number(raw))) n = Number(raw);
  if (typeof field.min === "number") n = Math.max(field.min, n);
  if (typeof field.max === "number") n = Math.min(field.max, n);
  return n;
}

function sanitizeColor(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const v = raw.trim();
  if (v === "") return "";
  if (v.length > 64 || !COLOR_RE.test(v)) return fallback;
  return v;
}

function sanitizePhoto(raw: unknown, index: number, forExport: boolean): PhotoRef | null {
  if (!isRecord(raw)) return null;
  let src = typeof raw.src === "string" ? raw.src.trim() : "";
  if (forExport && isUploadedRef(src)) src = `sample:${(index % 20) + 1}`;
  if (!src) return null;
  return {
    src,
    zoom: clamp(num(raw, "zoom", 1), 0.5, 5),
    panX: clamp(num(raw, "panX", 0), -2, 2),
    panY: clamp(num(raw, "panY", 0), -2, 2),
  };
}

function sanitizePhotoList(field: ParamField, raw: unknown, fallback: unknown, forExport: boolean): PhotoRef[] {
  const max = typeof field.maxPhotos === "number" ? field.maxPhotos : 20;
  const min = typeof field.minPhotos === "number" ? field.minPhotos : 0;
  const out: PhotoRef[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (out.length >= max) break;
      const p = sanitizePhoto(item, out.length, forExport);
      if (p) out.push(p);
    }
  }
  if (out.length < min && Array.isArray(fallback)) {
    for (const item of fallback) {
      if (out.length >= min) break;
      const p = sanitizePhoto(item, out.length, forExport);
      if (p) out.push(p);
    }
  }
  return out;
}

function fallbackItemFor(field: ParamField, fallbackList: Params[], index: number): Params {
  const fb = fallbackList[index] ?? fallbackList[fallbackList.length - 1] ?? field.defaultItem ?? {};
  return isRecord(fb) ? fb : {};
}

function sanitizeField(
  field: ParamField,
  raw: unknown,
  fallback: unknown,
  forExport: boolean,
): unknown {
  switch (field.type) {
    case "text":
    case "textarea":
      if (typeof raw === "string") return raw;
      return typeof fallback === "string" ? fallback : "";
    case "number":
    case "slider": {
      const fb = typeof fallback === "number" ? fallback : field.min ?? 0;
      return coerceNumber(field, raw, fb);
    }
    case "boolean":
      return typeof raw === "boolean" ? raw : typeof fallback === "boolean" ? fallback : false;
    case "color": {
      const fb = typeof fallback === "string" ? fallback : "";
      return sanitizeColor(raw, fb);
    }
    case "select": {
      const allowed = (field.options ?? []).map((o) => o.value);
      if (typeof raw === "string" && allowed.includes(raw)) return raw;
      if (typeof fallback === "string" && allowed.includes(fallback)) return fallback;
      return allowed[0] ?? "";
    }
    case "effects": {
      const src = Array.isArray(raw) ? raw : Array.isArray(fallback) ? fallback : [];
      const out: string[] = [];
      for (const item of src) {
        if (typeof item === "string" && EFFECT_VALUES.has(item) && !out.includes(item)) out.push(item);
      }
      return out;
    }
    case "image": {
      if (typeof raw !== "string") return typeof fallback === "string" ? fallback : "";
      if (forExport && isUploadedRef(raw)) return "";
      return raw;
    }
    case "photos": {
      const explicit = Array.isArray(raw);
      const fbArr: unknown[] = Array.isArray(fallback) ? fallback : [];
      const out = sanitizePhotoList(field, explicit ? raw : fbArr, fbArr, forExport);
      if (explicit && Array.isArray(raw) && raw.length === 0 && field.allowEmpty !== true) {
        // Saving a preset never leaves a photo template blank: restore neutral sample photos.
        if (forExport) {
          const n = Math.max(field.minPhotos ?? 0, typeof field.minPhotos === "number" ? field.minPhotos : 0);
          if (n > 0) return sanitizePhotoList(field, fbArr, fbArr, forExport);
        }
      }
      return out;
    }
    case "list": {
      const itemFields = field.itemFields ?? [];
      const fbList = (Array.isArray(fallback) ? fallback : []).filter(isRecord);
      const srcList = Array.isArray(raw) ? raw : fbList;
      const max = typeof field.maxItems === "number" ? field.maxItems : 20;
      const min = typeof field.minItems === "number" ? field.minItems : 0;
      const out: Params[] = [];
      for (const rawItem of srcList) {
        if (out.length >= max) break;
        if (!isRecord(rawItem)) continue;
        const fbItem = fallbackItemFor(field, fbList, out.length);
        const item: Params = {};
        for (const sub of itemFields) {
          const rawVal = rawItem[sub.key];
          const fbVal = fbItem[sub.key] ?? sub.defaultItem?.[sub.key] ?? sub.defaultItem ?? undefined;
          item[sub.key] = sanitizeField(sub, rawVal, fbVal, forExport);
        }
        out.push(item);
      }
      while (out.length < min) {
        const fbItem = fallbackItemFor(field, fbList, out.length);
        const item: Params = {};
        for (const sub of itemFields) {
          item[sub.key] = sanitizeField(sub, fbItem[sub.key], fbItem[sub.key], forExport);
        }
        out.push(item);
      }
      return out;
    }
    default:
      return fallback;
  }
}

function isPhotoField(field: ParamField): boolean {
  return field.type === "list" && (field.itemFields ?? []).some((f) => f.type === "photos" || f.type === "image");
}

/**
 * Produces a complete, type-safe params object for a template.
 * Unknown keys are dropped; missing/invalid values fall back to defaults.
 */
export function resolveParams(template: TemplateDef, raw: unknown): Params {
  const input = isRecord(raw) ? raw : {};
  const defaults = template.defaults;
  const out: Params = { ...defaults };
  for (const field of template.schema) {
    const has = Object.prototype.hasOwnProperty.call(input, field.key);
    const fallback = defaults[field.key];
    out[field.key] = sanitizeField(field, has ? input[field.key] : undefined, fallback, false);
  }
  // Always keep base defaults for keys that are not part of the visible schema.
  for (const key of Object.keys(defaults)) {
    if (!(key in out)) out[key] = defaults[key];
  }
  return out;
}

/**
 * Params safe to write into a portable preset JSON: uploaded photos and image
 * references are removed (photos become neutral sample slots, single images empty).
 */
export function sanitizeParamsForPreset(template: TemplateDef, params: Params): Params {
  const resolved = resolveParams(template, params);
  const out: Params = { ...resolved };
  for (const field of template.schema) {
    if (field.type === "image" || field.type === "photos" || isPhotoField(field)) {
      out[field.key] = sanitizeField(field, resolved[field.key], template.defaults[field.key], true);
    } else if (field.type === "list") {
      out[field.key] = sanitizeField(field, resolved[field.key], template.defaults[field.key], true);
    }
  }
  return out;
}

export function serializePreset(template: TemplateDef, params: Params, name: string): string {
  const data: PresetFile = {
    app: PRESET_APP,
    version: PRESET_VERSION,
    templateId: template.id,
    name: name.trim() || template.name,
    params: sanitizeParamsForPreset(template, params),
  };
  return JSON.stringify(data, null, 2);
}

/** Validates and parses preset JSON. Throws Error with an Indonesian reason. */
export function parsePreset(text: string, lookup: (id: string) => TemplateDef | undefined): ParsedPreset {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The preset file is not valid JSON.");
  }
  if (!isRecord(data) || data.app !== PRESET_APP) {
    throw new Error("This file is not a WELLMotionGraphicsTemplate preset.");
  }
  if (data.version !== PRESET_VERSION) {
    throw new Error(`Unsupported preset version (version ${String(data.version)}).`);
  }
  const templateId = data.templateId;
  if (typeof templateId !== "string" || !templateId) {
    throw new Error("The preset does not name a source template.");
  }
  const template = lookup(templateId);
  if (!template) {
    throw new Error(`Template "${templateId}" was not found in this gallery.`);
  }
  const name = typeof data.name === "string" && data.name.trim() ? data.name.trim() : template.name;
  const params = resolveParams(template, data.params);
  return { template, name, params };
}

export function presetFileName(templateId: string, name: string): string {
  const base = (name.trim() || templateId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || templateId}.wellpreset.json`;
}
