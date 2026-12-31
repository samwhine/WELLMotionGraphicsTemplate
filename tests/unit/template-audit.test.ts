import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assetStore } from "@/engine/assets";
import { renderFrame } from "@/engine/engine";
import { resolveParams } from "@/engine/preset";
import { num } from "@/engine/schema";
import { isFieldVisible, type ParamField, type Params, type TemplateDef } from "@/engine/types";
import { TEMPLATES, getTemplate } from "@/templates/registry";
import { RecordingCanvas, installMockDocument, recordingCanvases } from "./mockCanvas";

let restore: () => void;
let canvas: RecordingCanvas;
let ctx: CanvasRenderingContext2D;

beforeAll(() => {
  restore = installMockDocument();
  canvas = new RecordingCanvas(640, 360);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("mock ctx tidak tersedia");
  ctx = c;
});

afterAll(() => {
  restore();
});

/** Records one render across the timeline: main canvas plus all scratch/photo canvases. */
function sig(tpl: TemplateDef, params: Params, times: number[]): string {
  const all: string[] = [];
  for (const t of times) {
    canvas.resetCalls();
    const created = recordingCanvases();
    for (const c of created) c.resetCalls();
    renderFrame(ctx, tpl, { ...params }, t, 640, 360, assetStore);
    const calls: string[] = [];
    for (const s of canvas.calls) calls.push(`m|${s}`);
    created.forEach((c, i) => {
      for (const s of c.calls) calls.push(`c${i}|${s}`);
    });
    all.push(`@${t}|` + calls.join(";"));
  }
  return all.join("\n");
}

/** Times that hit enter, hold, exit, and edges of a template's timeline. */
function sampleTimes(tpl: TemplateDef, params: Params): number[] {
  const dur = tpl.getDuration(params);
  const delay = num(params, "delay", 0.15);
  const enterDur = Math.max(0.05, num(params, "enterDur", 0.55));
  const exitDur = Math.max(0.05, num(params, "exitDur", 0.35));
  const exitStart = Math.max(delay, dur - exitDur);
  return [
    0.04,
    Math.min(dur, delay + enterDur * 0.25),
    Math.min(dur, delay + enterDur * 0.6),
    Math.min(dur, delay + enterDur + 0.08),
    Math.min(Math.max(0.3, dur * 0.45), dur - 0.02),
    Math.min(dur, exitStart + exitDur * 0.35),
    Math.min(dur, exitStart + exitDur * 0.7),
    Math.max(0, dur - 0.02),
  ];
}

function checkField(tplId: string, f: ParamField, defaults: Params, errors: string[], warnings: string[]): void {
  if (!f.key) errors.push(`${tplId}: field tanpa key (${f.label})`);
  if (!f.label) errors.push(`${tplId}: field ${f.key} tanpa label`);
  if (f.type === "select") {
    const opts = f.options ?? [];
    if (opts.length === 0) errors.push(`${tplId}.${f.key}: select tanpa opsi`);
    if (opts.length === 1) warnings.push(`${tplId}.${f.key}: select cuma 1 opsi`);
    const vals = new Set<string>();
    const labels = new Set<string>();
    for (const o of opts) {
      if (!o.value && o.value !== "0") errors.push(`${tplId}.${f.key}: opsi value kosong`);
      if (vals.has(o.value)) errors.push(`${tplId}.${f.key}: value duplikat "${o.value}"`);
      if (labels.has(o.label)) errors.push(`${tplId}.${f.key}: label duplikat "${o.label}"`);
      vals.add(o.value);
      labels.add(o.label);
      if (!o.label || o.label === o.value) warnings.push(`${tplId}.${f.key}: label opsi "${o.value}" sama/kosong`);
    }
    const d = defaults[f.key];
    if (d !== undefined && !vals.has(String(d))) {
      errors.push(`${tplId}.${f.key}: default "${String(d)}" bukan opsi (${[...vals].join(",")})`);
    }
  }
  if (f.type === "slider" || f.type === "number") {
    if (f.min !== undefined && f.max !== undefined && f.min > f.max) errors.push(`${tplId}.${f.key}: min>max`);
    if (f.step !== undefined && f.step <= 0) errors.push(`${tplId}.${f.key}: step<=0`);
    const d = defaults[f.key];
    if (typeof d !== "number") warnings.push(`${tplId}.${f.key}: default bukan angka (${String(d)})`);
    else {
      if (f.min !== undefined && d < f.min) errors.push(`${tplId}.${f.key}: default ${d} < min ${f.min}`);
      if (f.max !== undefined && d > f.max) errors.push(`${tplId}.${f.key}: default ${d} > max ${f.max}`);
    }
  }
  if (f.type === "color") {
    const d = defaults[f.key];
    if (typeof d === "string" && d !== "" && !/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(d)) {
      errors.push(`${tplId}.${f.key}: default warna tidak valid "${d}"`);
    }
  }
  if (f.type === "list" && f.itemFields) {
    for (const sf of f.itemFields) checkField(`${tplId}.${f.key}[]`, sf, f.defaultItem ?? {}, errors, warnings);
  }
  if (f.visibleWhen) {
    if (!f.visibleWhen.key || f.visibleWhen.in.length === 0) errors.push(`${tplId}.${f.key}: visibleWhen tidak lengkap`);
    if (f.visibleWhen.in.some((v) => typeof v !== "string")) errors.push(`${tplId}.${f.key}: visibleWhen.in harus string`);
  }
}

describe("audit schema semua template", () => {
  it("semua field punya key/label, opsi unik, default valid, dan rentang angka konsisten", () => {
    const errors: string[] = [];
    const warnings: string[] = [];
    for (const tpl of TEMPLATES) {
      const keys = new Set<string>();
      for (const f of tpl.schema) {
        if (keys.has(f.key)) errors.push(`${tpl.id}: key duplikat ${f.key}`);
        keys.add(f.key);
        checkField(tpl.id, f, tpl.defaults, errors, warnings);
      }
      // Field kondisional harus menunjuk field lain yang ada dan nilai pemicu yang valid.
      for (const f of tpl.schema) {
        const cond = f.visibleWhen;
        if (!cond) continue;
        const target = tpl.schema.find((x) => x.key === cond.key);
        if (!target) {
          errors.push(`${tpl.id}.${f.key}: visibleWhen menunjuk field tidak ada "${cond.key}"`);
          continue;
        }
        if (target.type === "select") {
          const vals = (target.options ?? []).map((o) => o.value);
          for (const v of cond.in) if (!vals.includes(v)) errors.push(`${tpl.id}.${f.key}: visibleWhen "${v}" bukan opsi ${cond.key}`);
        } else if (target.type === "boolean") {
          for (const v of cond.in) if (v !== "true" && v !== "false") errors.push(`${tpl.id}.${f.key}: visibleWhen boolean harus true/false`);
        } else if (target.type === "slider" || target.type === "number") {
          for (const v of cond.in) {
            const n = Number(v);
            if (!Number.isFinite(n) || (target.min !== undefined && n < target.min) || (target.max !== undefined && n > target.max)) {
              errors.push(`${tpl.id}.${f.key}: visibleWhen "${v}" di luar rentang ${cond.key}`);
            }
          }
        }
      }
    }
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it("tidak ada opsi select yang tidak mengubah hasil render (no-op) di 117 template", () => {
    const errors: string[] = [];
    const noops: string[] = [];
    for (const tpl of TEMPLATES) {
      const base = resolveParams(tpl, tpl.defaults);
      const times = sampleTimes(tpl, base);
      for (const f of tpl.schema) {
        if (f.type !== "select") continue;
        const opts = f.options ?? [];
        if (f.key === "ratio" || f.key === "fps") {
          // ratio/fps hanya mengubah ukuran/kecepatan bingkai, bukan pilihan visual di sini.
          for (const o of opts) {
            try {
              if (!sig(tpl, { ...base, [f.key]: o.value }, times).trim()) {
                errors.push(`${tpl.id}.${f.key}=${o.value}: render kosong`);
              }
            } catch (e) {
              errors.push(`${tpl.id}.${f.key}=${o.value}: ERROR ${String(e).slice(0, 160)}`);
            }
          }
          continue;
        }
        let baseSig: string | null = null;
        for (const o of opts) {
          try {
            const s = sig(tpl, { ...base, [f.key]: o.value }, times);
            if (!s.trim()) errors.push(`${tpl.id}.${f.key}=${o.value}: render kosong`);
            if (o.value === String(base[f.key])) baseSig = s;
          } catch (e) {
            errors.push(`${tpl.id}.${f.key}=${o.value}: ERROR ${String(e).slice(0, 160)}`);
          }
        }
        if (baseSig) {
          for (const o of opts) {
            if (o.value === String(base[f.key])) continue;
            try {
              if (sig(tpl, { ...base, [f.key]: o.value }, times) === baseSig) {
                noops.push(`${tpl.id}.${f.key}=${o.value}`);
              }
            } catch {
              // error already reported above
            }
          }
        }
      }
      try {
        const dur = num(base, "duration", 4);
        for (let i = 0; i <= 10; i++) {
          const t = (dur * i) / 10;
          canvas.resetCalls();
          const created = recordingCanvases();
          for (const c of created) c.resetCalls();
          renderFrame(ctx, tpl, { ...base }, t, 640, 360, assetStore);
          const drew = canvas.calls.length > 0 || created.some((c) => c.calls.length > 0);
          if (!drew) errors.push(`${tpl.id}: tidak menggambar di t=${t.toFixed(2)}`);
        }
      } catch (e) {
        errors.push(`${tpl.id}: render timeline ERROR ${String(e).slice(0, 160)}`);
      }
    }
    expect(errors).toEqual([]);
    expect(noops).toEqual([]);
  }, 180_000);
});

describe("regresi opsi yang pernah no-op", () => {
  it("green-counter & green-counter-pop tidak lagi menampilkan style dan bg hanya 2 pilihan bermakna", () => {
    for (const id of ["green-counter", "green-counter-pop"]) {
      const tpl = getTemplate(id);
      expect(tpl, id).toBeDefined();
      const keys = tpl!.schema.map((f) => f.key);
      expect(keys).not.toContain("style");
      const bg = tpl!.schema.find((f) => f.key === "bg");
      expect(bg?.type).toBe("select");
      if (bg?.type === "select") {
        expect((bg.options ?? []).map((o) => o.value)).toEqual(["solid", "transparent"]);
      }
    }
  });

  it("field background/enterDur/radius carousel-feed hanya tampil saat relevan", () => {
    const lower = getTemplate("lower-third")!;
    const base = resolveParams(lower, lower.defaults);
    const get = (key: string) => lower.schema.find((f) => f.key === key)!;
    expect(isFieldVisible(get("bg1"), base)).toBe(false);
    expect(isFieldVisible(get("bg2"), base)).toBe(false);
    expect(isFieldVisible(get("bg1"), { ...base, bg: "solid" })).toBe(true);
    expect(isFieldVisible(get("bg2"), { ...base, bg: "solid" })).toBe(false);
    expect(isFieldVisible(get("bg1"), { ...base, bg: "gradient" })).toBe(true);
    expect(isFieldVisible(get("bg2"), { ...base, bg: "gradient" })).toBe(true);
    expect(isFieldVisible(get("enterDur"), base)).toBe(true);
    expect(isFieldVisible(get("enterDur"), { ...base, enter: "none" })).toBe(false);
    expect(isFieldVisible(get("enterDur"), { ...base, enter: "fade" })).toBe(true);

    const feed = getTemplate("carousel-feed")!;
    const feedBase = resolveParams(feed, feed.defaults);
    const radius = feed.schema.find((f) => f.key === "radius")!;
    expect(radius).toBeDefined();
    expect(isFieldVisible(radius, feedBase)).toBe(false);
    expect(isFieldVisible(radius, { ...feedBase, bleed: false })).toBe(true);
  });

  it("field yang tidak dipakai template tidak ditampilkan (omitFields/photoFields)", () => {
    const omitted: Record<string, string[]> = {
      grid: ["color", "fontSize"],
      bento: ["color", "fontSize"],
      "loop-marquee": ["color", "fontSize", "kenBurns", "photoStagger"],
      polaroid: ["color", "fontSize", "gap", "radius", "photoStagger"],
      filmstrip: ["color", "fontSize", "radius", "photoStagger"],
      "carousel-3d": ["color", "kenBurns", "gap", "photoStagger"],
      "carousel-feed": ["color", "kenBurns", "gap", "photoStagger"],
      "photo-tunnel": ["color", "kenBurns", "gap", "photoStagger"],
      "card-stack": ["color", "gap", "photoStagger"],
      "flip-deck": ["color", "gap", "photoStagger"],
      "orbit-ring": ["color", "gap", "photoStagger"],
      "swipe-cards": ["color", "gap", "photoStagger"],
      "split-duo": ["color", "radius", "photoStagger"],
      triptych: ["color", "photoStagger"],
      scrapbook: ["color", "gap"],
      "slide-left": ["color", "photoStagger"],
      "slide-right": ["color", "photoStagger"],
      "slide-up": ["color", "photoStagger"],
      "slide-down": ["color", "photoStagger"],
      "green-counter": ["style", "color", "accent", "bg2"],
      "green-counter-pop": ["style", "color", "accent", "bg2"],
      "whatsapp-style": ["color"],
      "imessage-style": ["color"],
      "match-cut-news": ["color"],
      "match-cut-book": ["color"],
      "gradient-mesh": ["color", "fontSize"],
      "background-grid": ["color", "fontSize"],
      "year-change": ["fontSize"],
      "ig-story": ["color"],
    };
    for (const [id, keys] of Object.entries(omitted)) {
      const tpl = getTemplate(id);
      expect(tpl, id).toBeDefined();
      const schemaKeys = tpl!.schema.map((f) => f.key);
      for (const k of keys) expect(schemaKeys, `${id}.${k}`).not.toContain(k);
    }
  });

  it("template kolase tanpa efek transisi tidak menampilkan photoTransition", () => {
    const withoutTransition = [
      "triptych",
      "loop-marquee",
      "swipe-cards",
      "split-duo",
      "flip-deck",
      "filmstrip",
      "photo-tunnel",
      "carousel-feed",
      "card-stack",
      "editorial-collage",
      "carousel-3d",
      "scrapbook",
      "polaroid",
      "orbit-ring",
      "slide-left",
      "slide-right",
      "slide-up",
      "slide-down",
    ];
    for (const id of withoutTransition) {
      const tpl = getTemplate(id);
      expect(tpl, id).toBeDefined();
      expect(tpl!.schema.map((f) => f.key), id).not.toContain("photoTransition");
    }
  });
});
