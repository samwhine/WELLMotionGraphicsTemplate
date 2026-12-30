"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, RotateCcw, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { assetStore, loadImageFile, newAssetId } from "@/engine/assets";
import { EFFECT_GROUPS } from "@/engine/schema";
import type { ParamField, Params, PhotoRef } from "@/engine/types";
import { cn, parseNumberInput } from "@/lib/utils";
import { PhotoThumb } from "./Thumbs";

export interface FieldControlProps {
  field: ParamField;
  value: unknown;
  onChange: (value: unknown) => void;
  testId: string;
  /** Template default for this field (used to reset image fields). */
  defaultValue?: unknown;
  onError?: (message: string) => void;
  hideLabel?: boolean;
  optionsOverride?: { value: string; label: string }[];
  disabled?: boolean;
}

function isRecord(v: unknown): v is Params {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isPhoto(v: unknown): v is PhotoRef {
  return isRecord(v) && typeof v.src === "string";
}

function fmt(v: number, step = 1): string {
  const decimals = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step) - 1e-9));
  return v.toFixed(decimals);
}

/* ------------------------------- number input ------------------------------- */

interface NumberInputProps {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  testId?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

export function NumberInput({ value, onCommit, min, max, step, testId, ariaLabel, className, disabled }: NumberInputProps) {
  const [draft, setDraft] = useState(String(value));
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    // External value changed (undo, preset, reset): sync the text draft without an effect.
    setSynced(value);
    setDraft(String(value));
  }

  const clampValue = (n: number) => {
    let v = n;
    if (typeof min === "number") v = Math.max(min, v);
    if (typeof max === "number") v = Math.min(max, v);
    return v;
  };

  return (
    <input
      type="number"
      inputMode="decimal"
      className={cn("input", className)}
      value={draft}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      aria-label={ariaLabel}
      data-testid={testId}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const n = parseNumberInput(raw);
        if (n != null) {
          const next = clampValue(n);
          if (next !== value) onCommit(next);
        }
      }}
      onBlur={() => {
        const n = parseNumberInput(draft);
        if (n == null) {
          setDraft(String(value));
          return;
        }
        const next = clampValue(n);
        if (next !== value) onCommit(next);
        setDraft(String(next));
      }}
    />
  );
}

/* --------------------------------- color ----------------------------------- */

function hex6(input: string, fallback: string): string {
  const v = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
  }
  return fallback;
}

function ColorField({
  value,
  onChange,
  testId,
  fallback,
  allowClear,
  clearLabel,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  testId: string;
  fallback: string;
  allowClear?: boolean;
  clearLabel?: string;
  disabled?: boolean;
}) {
  const resolved = hex6(value, fallback);
  const [draft, setDraft] = useState(value || "");
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value || "");
  }
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        className="swatch"
        value={resolved}
        disabled={disabled}
        aria-label="Pilih warna"
        data-testid={`${testId}-picker`}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="text"
        className="input input-sm min-w-0 flex-1 font-mono text-xs"
        value={draft}
        spellCheck={false}
        disabled={disabled}
        placeholder={allowClear ? "Otomatis (tema)" : "#rrggbb"}
        data-testid={testId}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          if (allowClear && raw.trim() === "") {
            onChange("");
            return;
          }
          const v = raw.trim();
          if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v.toLowerCase());
          else if (/^#[0-9a-fA-F]{3}$/.test(v)) onChange(hex6(v, resolved));
        }}
        onBlur={() => setDraft(value || "")}
      />
      {allowClear && value ? (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange("")}
          disabled={disabled}
          title={clearLabel ?? "Pakai warna tema"}
          data-testid={`${testId}-clear`}
        >
          Auto
        </button>
      ) : null}
    </div>
  );
}

/* ------------------------------- switch row -------------------------------- */

export function SwitchButton({
  checked,
  onChange,
  testId,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  testId?: string;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      disabled={disabled}
      data-testid={testId}
      onClick={() => onChange(!checked)}
    />
  );
}

/* ------------------------------- effects ----------------------------------- */

function EffectsField({
  value,
  onChange,
  disabled,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
}) {
  const list = Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
  const toggle = (v: string) => {
    const i = list.indexOf(v);
    const next = i >= 0 ? list.filter((x) => x !== v) : [...list, v];
    onChange(next);
  };
  return (
    <div className="space-y-2.5">
      {EFFECT_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/35">{group.label}</div>
          <div className="flex flex-wrap gap-1.5">
            {group.items.map((item) => (
              <button
                key={item.value}
                type="button"
                className="chip"
                aria-pressed={list.includes(item.value)}
                disabled={disabled}
                data-testid={`effect-chip-${item.value}`}
                onClick={() => toggle(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------- image ------------------------------------ */

function ImageField({
  field,
  value,
  onChange,
  testId,
  defaultValue,
  onError,
  disabled,
}: {
  field: ParamField;
  value: unknown;
  onChange: (value: unknown) => void;
  testId: string;
  defaultValue?: unknown;
  onError?: (message: string) => void;
  disabled?: boolean;
}) {
  const src = typeof value === "string" ? value : "";
  const def = typeof defaultValue === "string" ? defaultValue : "";
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const loaded = await loadImageFile(file);
      const id = newAssetId();
      assetStore.putImage(id, loaded.image, loaded.url);
      onChange(id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Gagal mengunggah "${file.name}".`;
      setError(msg);
      onError?.(msg);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const showPreview = field.key === "avatar" || field.key === "cover" || field.key === "photo" || field.key === "logo";
  return (
    <div className="space-y-2">
      {showPreview ? (
        <div className="h-24 w-full overflow-hidden rounded-xl border border-white/8 bg-black/30">
          <PhotoThumb src={src} width={320} height={128} className="h-full w-full" />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
          className="sr-only"
          data-testid={`${testId}-file`}
          onChange={(e) => void upload(e.target.files?.[0])}
        />
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
          data-testid={`${testId}-upload`}
        >
          <Upload className="h-3.5 w-3.5" />
          {busy ? "Memuat…" : src ? "Ganti gambar" : "Unggah gambar"}
        </button>
        {src ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={disabled}
            onClick={() => onChange(def)}
            data-testid={`${testId}-clear`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {def ? "Pakai default" : "Hapus"}
          </button>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-[11px] text-white/40" data-testid={`${testId}-value`}>
          {src ? (src.startsWith("sample:") ? `Sampel #${src.slice(7)}` : "Gambar unggahan (memori)") : "Belum ada gambar"}
        </span>
      </div>
      {error ? (
        <div className="text-xs text-red-300" role="alert" data-testid={`${testId}-error`}>
          {error}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------- photos ----------------------------------- */

function nextSample(existing: PhotoRef[]): string {
  const used = new Set<number>();
  for (const p of existing) {
    if (p.src.startsWith("sample:")) {
      const n = Number(p.src.slice(7));
      if (Number.isFinite(n)) used.add(n);
    }
  }
  for (let n = 1; n <= 20; n++) if (!used.has(n)) return `sample:${n}`;
  return `sample:${(existing.length % 20) + 1}`;
}

function PhotosField({
  field,
  value,
  onChange,
  testId,
  onError,
  disabled,
}: {
  field: ParamField;
  value: unknown;
  onChange: (value: unknown) => void;
  testId: string;
  onError?: (message: string) => void;
  disabled?: boolean;
}) {
  const maxPhotos = field.maxPhotos ?? 20;
  const minPhotos = field.minPhotos ?? 0;
  const photos: PhotoRef[] = Array.isArray(value) ? value.filter(isPhoto) : [];
  const [openTune, setOpenTune] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const addInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const atMax = photos.length >= maxPhotos;
  const atMin = photos.length <= minPhotos;

  const fail = (msg: string) => onError?.(msg);

  const updatePhoto = (index: number, patch: Partial<PhotoRef>) => {
    onChange(photos.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const addFiles = async (files: File[], replaceAt: number | null = null) => {
    if (files.length === 0) return;
    setBusy(true);
    let next = [...photos];
    try {
      for (const file of files) {
        if (replaceAt == null && next.length >= maxPhotos) {
          fail(`Batas maksimal ${maxPhotos} foto untuk template ini. Foto "${file.name}" ditolak.`);
          break;
        }
        try {
          const loaded = await loadImageFile(file);
          const id = newAssetId();
          assetStore.putImage(id, loaded.image, loaded.url);
          const ref: PhotoRef = { src: id, zoom: 1, panX: 0, panY: 0 };
          if (replaceAt != null) {
            next = next.map((p, i) => (i === replaceAt ? ref : p));
            break;
          }
          next.push(ref);
        } catch (err) {
          fail(err instanceof Error ? err.message : `Gagal membaca gambar "${file.name}".`);
        }
      }
    } finally {
      onChange(next);
      setBusy(false);
      setReplaceIndex(null);
      if (addInputRef.current) addInputRef.current.value = "";
      if (replaceInputRef.current) replaceInputRef.current.value = "";
    }
  };

  const addSample = () => {
    if (photos.length >= maxPhotos) {
      fail(`Batas maksimal ${maxPhotos} foto untuk template ini. Hapus salah satu foto dulu.`);
      return;
    }
    onChange([...photos, { src: nextSample(photos), zoom: 1, panX: 0, panY: 0 }]);
  };

  const remove = (index: number) => {
    if (photos.length <= minPhotos) {
      fail(`Minimal ${minPhotos} foto untuk template ini.`);
      return;
    }
    onChange(photos.filter((_, i) => i !== index));
    setOpenTune(null);
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const tmp = next[target];
    next[target] = next[index];
    next[index] = tmp;
    onChange(next);
    setOpenTune(null);
  };

  return (
    <div
      className={cn(
        "space-y-2 rounded-2xl transition",
        dragOver && "ring-2 ring-sky-400/70 ring-offset-2 ring-offset-[#12141a]",
      )}
      data-testid={`${testId}-drop`}
      onDragOver={(e) => {
        if (disabled) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        void addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="space-y-2">
        {photos.map((photo, i) => {
          const open = openTune === i;
          return (
            <div key={`${photo.src}-${i}`} className="panel-soft p-2.5" data-testid={`photo-item-${i}`}>
              <div className="flex items-start gap-3">
                <div className="h-[60px] w-[88px] flex-none overflow-hidden rounded-lg border border-white/10 bg-black/30">
                  <PhotoThumb src={photo.src} width={176} height={120} className="h-full w-full" rounded={false} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white/85">Foto {i + 1}</span>
                    <span className="truncate text-[10px] text-white/40">
                      {photo.src.startsWith("sample:") ? `Sampel #${photo.src.slice(7)}` : "Unggahan"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      className="chip"
                      disabled={disabled || busy}
                      onClick={() => {
                        setReplaceIndex(i);
                        replaceInputRef.current?.click();
                      }}
                      data-testid={`photo-upload-${i}`}
                    >
                      <Upload className="h-3 w-3" />
                      Ganti
                    </button>
                    <button
                      type="button"
                      className="chip"
                      aria-pressed={open}
                      onClick={() => setOpenTune(open ? null : i)}
                      data-testid={`photo-tune-${i}`}
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                      Crop
                    </button>
                    <button
                      type="button"
                      className="chip px-1.5"
                      aria-label={`Naikkan foto ${i + 1}`}
                      disabled={disabled || i === 0}
                      onClick={() => move(i, -1)}
                      data-testid={`photo-up-${i}`}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      className="chip px-1.5"
                      aria-label={`Turunkan foto ${i + 1}`}
                      disabled={disabled || i === photos.length - 1}
                      onClick={() => move(i, 1)}
                      data-testid={`photo-down-${i}`}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      className="chip px-1.5 text-red-200 hover:border-red-400/50 hover:text-red-100"
                      aria-label={`Hapus foto ${i + 1}`}
                      disabled={disabled || atMin}
                      title={atMin ? `Minimal ${minPhotos} foto` : "Hapus foto"}
                      onClick={() => remove(i)}
                      data-testid={`photo-remove-${i}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
              {open ? (
                <div className="mt-2.5 grid gap-2 border-t border-white/8 pt-2.5">
                  <label className="block">
                    <span className="mb-1 flex justify-between text-[11px] font-medium text-white/55">
                      <span>Zoom / crop</span>
                      <span className="font-mono text-white/70">{(photo.zoom ?? 1).toFixed(2)}×</span>
                    </span>
                    <input
                      type="range"
                      className="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={photo.zoom ?? 1}
                      disabled={disabled}
                      aria-label={`Zoom foto ${i + 1}`}
                      data-testid={`photo-zoom-${i}`}
                      onChange={(e) => updatePhoto(i, { zoom: Number(e.target.value) })}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[11px] font-medium text-white/55">
                        <span>Geser X</span>
                        <span className="font-mono text-white/70">{(photo.panX ?? 0).toFixed(2)}</span>
                      </span>
                      <input
                        type="range"
                        className="range"
                        min={-1}
                        max={1}
                        step={0.05}
                        value={photo.panX ?? 0}
                        disabled={disabled}
                        aria-label={`Geser X foto ${i + 1}`}
                        data-testid={`photo-panx-${i}`}
                        onChange={(e) => updatePhoto(i, { panX: Number(e.target.value) })}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 flex justify-between text-[11px] font-medium text-white/55">
                        <span>Geser Y</span>
                        <span className="font-mono text-white/70">{(photo.panY ?? 0).toFixed(2)}</span>
                      </span>
                      <input
                        type="range"
                        className="range"
                        min={-1}
                        max={1}
                        step={0.05}
                        value={photo.panY ?? 0}
                        disabled={disabled}
                        aria-label={`Geser Y foto ${i + 1}`}
                        data-testid={`photo-pany-${i}`}
                        onChange={(e) => updatePhoto(i, { panY: Number(e.target.value) })}
                      />
                    </label>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <input
        ref={addInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
        multiple
        className="sr-only"
        data-testid={`${testId}-add-file`}
        onChange={(e) => void addFiles(Array.from(e.target.files ?? []))}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif"
        className="sr-only"
        data-testid={`${testId}-replace-file`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && replaceIndex != null) void addFiles([file], replaceIndex);
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={disabled || busy || atMax}
          onClick={() => addInputRef.current?.click()}
          data-testid={`${testId}-upload`}
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {busy ? "Memuat…" : "Unggah foto"}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={disabled || atMax}
          onClick={addSample}
          data-testid={`${testId}-add`}
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah sampel
        </button>
        <span className="ml-auto font-mono text-[11px] text-white/45" data-testid={`${testId}-count`}>
          {photos.length}/{maxPhotos}
        </span>
      </div>
      <div className="text-[11px] leading-relaxed text-white/40">
        {atMax ? (
          <span className="font-medium text-amber-200/90" data-testid="photo-limit" role="status">
            Batas maksimal {maxPhotos} foto tercapai. Hapus foto untuk menambah yang lain.
          </span>
        ) : (
          <span>
            Seret &amp; lepas file gambar ke sini atau tekan Unggah. Minimal {minPhotos}, maksimal {maxPhotos} foto.
          </span>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- list ------------------------------------ */

function defaultForField(field: ParamField): unknown {
  switch (field.type) {
    case "number":
    case "slider":
      return field.min ?? 0;
    case "boolean":
      return false;
    case "select":
      return field.options?.[0]?.value ?? "";
    case "color":
      return field.key === "color" ? "" : "#0a84ff";
    case "list":
      return [];
    case "photos":
      return [];
    case "effects":
      return [];
    default:
      return "";
  }
}

function ListField({
  field,
  value,
  onChange,
  testId,
  onError,
  disabled,
}: {
  field: ParamField;
  value: unknown;
  onChange: (value: unknown) => void;
  testId: string;
  onError?: (message: string) => void;
  disabled?: boolean;
}) {
  const items: Params[] = Array.isArray(value) ? value.filter(isRecord) : [];
  const subFields = field.itemFields ?? [];
  const minItems = field.minItems ?? 0;
  const maxItems = field.maxItems ?? 50;
  const atMax = items.length >= maxItems;
  const atMin = items.length <= minItems;

  const makeItem = (): Params => {
    const base: Params = field.defaultItem ? { ...field.defaultItem } : {};
    for (const sub of subFields) {
      if (!(sub.key in base)) base[sub.key] = defaultForField(sub);
    }
    return base;
  };
  const add = () => {
    if (atMax) {
      onError?.(`Maksimal ${maxItems} item untuk "${field.label}".`);
      return;
    }
    onChange([...items, makeItem()]);
  };
  const remove = (i: number) => {
    if (atMin) {
      onError?.(`Minimal ${minItems} item untuk "${field.label}".`);
      return;
    }
    onChange(items.filter((_, idx) => idx !== i));
  };
  const move = (i: number, dir: -1 | 1) => {
    const t = i + dir;
    if (t < 0 || t >= items.length) return;
    const next = [...items];
    const tmp = next[t];
    next[t] = next[i];
    next[i] = tmp;
    onChange(next);
  };
  const patch = (i: number, key: string, v: unknown) => {
    onChange(items.map((it, idx) => (idx === i ? { ...it, [key]: v } : it)));
  };

  return (
    <div className="space-y-2">
      {items.map((item, i) => {
        const headingRaw = field.itemLabelKey ? item[field.itemLabelKey] : undefined;
        const heading = typeof headingRaw === "string" && headingRaw.trim() ? headingRaw.trim() : `Item ${i + 1}`;
        return (
          <div key={i} className="panel-soft p-3" data-testid={`${testId}-item-${i}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-semibold text-white/85" title={heading}>
                {i + 1}. {heading}
              </span>
              <div className="flex flex-none gap-1">
                <button
                  type="button"
                  className="chip px-1.5"
                  aria-label={`Naikkan item ${i + 1}`}
                  disabled={disabled || i === 0}
                  onClick={() => move(i, -1)}
                  data-testid={`${testId}-up-${i}`}
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  className="chip px-1.5"
                  aria-label={`Turunkan item ${i + 1}`}
                  disabled={disabled || i === items.length - 1}
                  onClick={() => move(i, 1)}
                  data-testid={`${testId}-down-${i}`}
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  className="chip px-1.5 text-red-200 hover:border-red-400/50 hover:text-red-100"
                  aria-label={`Hapus item ${i + 1}`}
                  disabled={disabled || atMin}
                  title={atMin ? `Minimal ${minItems} item` : "Hapus item"}
                  onClick={() => remove(i)}
                  data-testid={`${testId}-remove-${i}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="grid gap-2">
              {subFields.map((sub) => (
                <FieldControl
                  key={sub.key}
                  field={sub}
                  value={item[sub.key] ?? defaultForField(sub)}
                  defaultValue={defaultForField(sub)}
                  onChange={(v) => patch(i, sub.key, v)}
                  testId={`${testId}-${i}-${sub.key}`}
                  onError={onError}
                  disabled={disabled}
                />
              ))}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="btn btn-ghost btn-sm w-full"
        disabled={disabled || atMax}
        onClick={add}
        data-testid={`${testId}-add`}
      >
        <Plus className="h-3.5 w-3.5" />
        Tambah {field.label.toLowerCase()}
      </button>
      {atMax ? (
        <div className="text-[11px] text-amber-200/85" data-testid={`${testId}-limit`}>
          Batas maksimal {maxItems} item tercapai.
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------ main control ------------------------------- */

export function FieldControl({
  field,
  value,
  onChange,
  testId,
  defaultValue,
  onError,
  hideLabel,
  optionsOverride,
  disabled,
}: FieldControlProps) {
  const label = field.label;
  const help = field.help ? <div className="mt-1 text-[11px] leading-relaxed text-white/40">{field.help}</div> : null;

  if (field.type === "boolean") {
    const on = value === true;
    return (
      <div className="flex items-center justify-between gap-3 py-0.5">
        <div className="min-w-0">
          {hideLabel ? null : <div className="text-[13px] font-medium text-white/80">{label}</div>}
          {help}
        </div>
        <SwitchButton checked={on} onChange={onChange} testId={testId} disabled={disabled} label={label} />
      </div>
    );
  }

  if (field.type === "effects") {
    return (
      <div>
        {hideLabel ? null : <div className="field-label">{label}</div>}
        <EffectsField value={value} onChange={onChange} disabled={disabled} />
        {help}
      </div>
    );
  }

  const labelBlock = hideLabel ? null : (
    <div className="field-label">
      <span>{label}</span>
    </div>
  );

  if (field.type === "photos") {
    return (
      <div>
        {hideLabel ? null : (
          <div className="field-label">
            <span>{label}</span>
            <span className="font-mono text-[10px] font-normal text-white/35">
              {field.minPhotos ?? 0}–{field.maxPhotos ?? 20} foto
            </span>
          </div>
        )}
        <PhotosField
          field={field}
          value={value}
          onChange={onChange}
          testId={testId}
          onError={onError}
          disabled={disabled}
        />
        {help}
      </div>
    );
  }

  if (field.type === "list") {
    return (
      <div>
        {hideLabel ? null : (
          <div className="field-label">
            <span>{label}</span>
            <span className="font-mono text-[10px] font-normal text-white/35">
              {Array.isArray(value) ? value.length : 0} item
            </span>
          </div>
        )}
        <ListField
          field={field}
          value={value}
          onChange={onChange}
          testId={testId}
          onError={onError}
          disabled={disabled}
        />
        {help}
      </div>
    );
  }

  if (field.type === "image") {
    return (
      <div>
        {labelBlock}
        <ImageField
          field={field}
          value={value}
          onChange={onChange}
          testId={testId}
          defaultValue={defaultValue}
          onError={onError}
          disabled={disabled}
        />
        {help}
      </div>
    );
  }

  if (field.type === "color") {
    const str = typeof value === "string" ? value : "";
    return (
      <div>
        {labelBlock}
        <ColorField
          value={str}
          onChange={onChange}
          testId={testId}
          fallback={field.key === "accent" ? "#0a84ff" : "#0b0d12"}
          allowClear={field.key === "color"}
          clearLabel="Pakai warna teks tema"
          disabled={disabled}
        />
        {help}
      </div>
    );
  }

  if (field.type === "select") {
    const options = optionsOverride ?? field.options ?? [];
    const current = typeof value === "string" ? value : String(value ?? "");
    const known = options.some((o) => o.value === current);
    const shown = known ? current : (options[0]?.value ?? "");
    return (
      <div>
        {labelBlock}
        <select
          className="input"
          value={shown}
          disabled={disabled}
          data-testid={testId}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {help}
      </div>
    );
  }

  if (field.type === "slider") {
    const min = field.min ?? 0;
    const max = field.max ?? 1;
    const step = field.step ?? 0.01;
    const raw = typeof value === "number" && Number.isFinite(value) ? value : min;
    const v = Math.min(max, Math.max(min, raw));
    return (
      <div>
        <div className="field-label">
          <span>{label}</span>
          <span className="font-mono text-[11px] font-medium text-sky-200/90" data-testid={`${testId}-value`}>
            {fmt(v, step)}
            {field.key === "fontSize" || field.key === "fontScale" ? "%" : ""}
          </span>
        </div>
        <input
          type="range"
          className="range"
          min={min}
          max={max}
          step={step}
          value={v}
          disabled={disabled}
          aria-label={label}
          data-testid={testId}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {help}
      </div>
    );
  }

  if (field.type === "number") {
    const raw = typeof value === "number" && Number.isFinite(value) ? value : (field.min ?? 0);
    return (
      <div>
        {labelBlock}
        <NumberInput
          value={raw}
          onCommit={onChange}
          min={field.min}
          max={field.max}
          step={field.step}
          testId={testId}
          ariaLabel={label}
          disabled={disabled}
        />
        {help}
      </div>
    );
  }

  if (field.type === "textarea") {
    const str = typeof value === "string" ? value : "";
    return (
      <div>
        {labelBlock}
        <textarea
          className="input"
          rows={4}
          value={str}
          placeholder={field.placeholder}
          disabled={disabled}
          data-testid={testId}
          onChange={(e) => onChange(e.target.value)}
        />
        {help}
      </div>
    );
  }

  // text
  const str = typeof value === "string" ? value : "";
  return (
    <div>
      {labelBlock}
      <input
        type="text"
        className="input"
        value={str}
        placeholder={field.placeholder}
        disabled={disabled}
        data-testid={testId}
        onChange={(e) => onChange(e.target.value)}
      />
      {help}
    </div>
  );
}
