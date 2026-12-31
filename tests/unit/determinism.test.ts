import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { assetStore } from "@/engine/assets";
import { renderFrame, renderStaticFrame } from "@/engine/engine";
import type { Params, TemplateDef } from "@/engine/types";
import { TEMPLATES, getTemplate } from "@/templates/registry";
import { RecordingCanvas, installMockDocument, recordingCanvases } from "./mockCanvas";

const W = 1280;
const H = 720;

let restoreDocument: () => void;
let main: RecordingCanvas;
let ctx: CanvasRenderingContext2D;

beforeAll(() => {
  restoreDocument = installMockDocument();
  main = new RecordingCanvas(W, H);
  const c = main.getContext("2d");
  if (!c) throw new Error("mock ctx tidak tersedia");
  ctx = c;
});

beforeEach(() => {
  main.resetCalls();
});

afterAll(() => {
  restoreDocument();
});

function rawRender(template: TemplateDef, params: Params, t: number, opts: { forceTransparent?: boolean } = {}): void {
  renderFrame(ctx, template, { ...params }, t, W, H, assetStore, opts);
}

/**
 * Records every draw call made during one render: the main context plus every
 * scratch/photo canvas created through `document` (content is drawn off-screen first).
 */
function measure(template: TemplateDef, params: Params, t: number, opts: { forceTransparent?: boolean } = {}): string[] {
  const created = recordingCanvases();
  const mainStart = main.calls.length;
  const createdStart = created.map((c) => c.calls.length);
  rawRender(template, params, t, opts);
  const out: string[] = [];
  for (const s of main.calls.slice(mainStart)) out.push(`main|${s}`);
  created.forEach((canvas, i) => {
    const start = i < createdStart.length ? createdStart[i] : 0;
    for (const s of canvas.calls.slice(start)) out.push(`c${i}|${s}`);
  });
  return out;
}

/** Warms module-level caches (scratch layers, procedural photo samples), then measures two consecutive renders. */
function measureTwice(template: TemplateDef, params: Params, t: number): [string[], string[]] {
  rawRender(template, params, t);
  return [measure(template, params, t), measure(template, params, t)];
}

function rawStatic(template: TemplateDef, params: Params): void {
  renderStaticFrame(ctx, template, { ...params }, 0, W, H, assetStore);
}

function measureStatic(template: TemplateDef, params: Params): string[] {
  const created = recordingCanvases();
  const mainStart = main.calls.length;
  const createdStart = created.map((c) => c.calls.length);
  rawStatic(template, params);
  const out: string[] = [];
  for (const s of main.calls.slice(mainStart)) out.push(`main|${s}`);
  created.forEach((canvas, i) => {
    const start = i < createdStart.length ? createdStart[i] : 0;
    for (const s of canvas.calls.slice(start)) out.push(`c${i}|${s}`);
  });
  return out;
}

function required(id: string): TemplateDef {
  const t = getTemplate(id);
  if (!t) throw new Error(`Template ${id} tidak ada`);
  return t;
}

describe("determinisme render", () => {
  it("semua 117 template menghasilkan panggilan render yang identik untuk input yang sama", () => {
    for (const template of TEMPLATES) {
      const params = template.defaults;
      const dur = template.getDuration(params);
      // Titik tengah setelah delay + enter, sebelum exit.
      const t = Math.min(Math.max(0.65, dur * 0.45), Math.max(0.62, dur - 0.5));
      const [a, b] = measureTwice(template, params, t);
      expect(a.length, `${template.category}/${template.id} menggambar sesuatu`).toBeGreaterThan(20);
      expect(a, `${template.category}/${template.id} deterministik`).toEqual(b);
    }
  });

  it("semua 117 template identik saat dirender ulang pada titik waktu berbeda", () => {
    for (const template of TEMPLATES) {
      const dur = template.getDuration(template.defaults);
      const t = Math.min(Math.max(1.4, dur * 0.6), Math.max(1.3, dur - 0.45));
      const [a, b] = measureTwice(template, template.defaults, t);
      expect(a.length, `${template.category}/${template.id} menggambar sesuatu`).toBeGreaterThan(20);
      expect(a, `${template.category}/${template.id} deterministik di t=${t}`).toEqual(b);
    }
  });

  it("urutan render antar template tidak saling mempengaruhi (tidak ada state bocor)", () => {
    const first = required("kinetic-typography");
    const other = required("bar-chart");
    rawRender(first, first.defaults, 1);
    const solo = measure(first, first.defaults, 1);
    rawRender(other, other.defaults, 0.9);
    const afterOther = measure(first, first.defaults, 1);
    expect(afterOther).toEqual(solo);
  });

  it("perubahan parameter mengubah hasil render", () => {
    const tpl = required("kinetic-typography");
    rawRender(tpl, tpl.defaults, 1);
    const base = measure(tpl, tpl.defaults, 1);
    const accent = measure(tpl, { ...tpl.defaults, accent: "#ff2d55" }, 1);
    const fx = measure(tpl, { ...tpl.defaults, effects: ["glow", "sparkle"] }, 1);
    const text = measure(tpl, { ...tpl.defaults, text: "Halo Dunia" }, 1);
    const subtext = measure(tpl, { ...tpl.defaults, subtext: "Subteks baru" }, 1);
    expect(accent).not.toEqual(base);
    expect(fx).not.toEqual(base);
    expect(text).not.toEqual(base);
    expect(subtext).not.toEqual(base);
  });

  it("forceTransparent sama dengan background transparan, dan lebih sedikit dari background solid", () => {
    const tpl = required("lower-third");
    rawRender(tpl, tpl.defaults, 0.8);
    const solid = measure(tpl, { ...tpl.defaults, bg: "gradient", bg1: "#112233", bg2: "#445566" }, 0.8);
    const transparent = measure(tpl, { ...tpl.defaults, bg: "transparent" }, 0.8);
    const forced = measure(tpl, { ...tpl.defaults, bg: "gradient", bg1: "#112233", bg2: "#445566" }, 0.8, { forceTransparent: true });
    expect(forced).toEqual(transparent);
    expect(forced.length).toBeLessThan(solid.length);
    // Tanpa background, konteks utama tidak pernah membuat gradien latar proyek.
    expect(solid.join("|")).toContain("createLinearGradient(0,0,1280,720)");
    expect(transparent.filter((l) => l.startsWith("main|createLinearGradient(0,0,1280,720)")).join("|")).toBe("");
  });

  it("render statis (slide feed) deterministik dan berubah saat slide aktif diganti", () => {
    const feed = required("carousel-feed");
    rawStatic(feed, { ...feed.defaults, activeSlide: 0 });
    const a = measureStatic(feed, { ...feed.defaults, activeSlide: 0 });
    const b = measureStatic(feed, { ...feed.defaults, activeSlide: 0 });
    expect(a.length).toBeGreaterThan(20);
    expect(a).toEqual(b);
    const other = measureStatic(feed, { ...feed.defaults, activeSlide: 1 });
    expect(other).not.toEqual(a);
  });

  it("style Light, Dark, Glass menghasilkan tema berbeda", () => {
    const tpl = required("lower-third");
    rawRender(tpl, tpl.defaults, 1);
    const light = measure(tpl, { ...tpl.defaults, style: "light" }, 1);
    const dark = measure(tpl, { ...tpl.defaults, style: "dark" }, 1);
    const glass = measure(tpl, { ...tpl.defaults, style: "glass" }, 1);
    expect(light).not.toEqual(dark);
    expect(glass).not.toEqual(dark);
    expect(light).not.toEqual(glass);
  });

  it("semua animasi masuk dan keluar menghasilkan render tanpa error", () => {
    const enters = ["none", "fade", "slide-up", "slide-down", "slide-left", "slide-right", "scale", "pop", "blur", "wipe", "mask-reveal", "flip-3d"];
    const tpl = required("quote-card");
    rawRender(tpl, tpl.defaults, 0.3);
    for (const enter of enters) {
      for (const exit of ["fade", "wipe", "mask-reveal", "flip-3d"]) {
        for (const easing of ["spring", "ease-out", "linear"]) {
          const params: Params = { ...tpl.defaults, enter, exit, easing };
          const a = measure(tpl, params, 1.5);
          const b = measure(tpl, params, 1.5);
          expect(a).toEqual(b);
          expect(measure(tpl, params, 0.25).length).toBeGreaterThan(5);
          expect(measure(tpl, params, tpl.getDuration(params) - 0.08).length).toBeGreaterThan(5);
        }
      }
    }
  });

  it("semua effect tambahan bisa dipasang di template mana pun tanpa error", () => {
    const tpl = required("lower-third");
    const effects = ["typewriter", "stagger", "glitch", "gradient-sweep", "glass", "glow", "shadow", "grain", "vignette", "motion-blur", "confetti", "light-sweep", "sparkle"];
    rawRender(tpl, { ...tpl.defaults, effects }, 0.9);
    const a = measure(tpl, { ...tpl.defaults, effects }, 0.9);
    const b = measure(tpl, { ...tpl.defaults, effects }, 0.9);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(50);
    // Transisi foto (bukan layer effect) tetap aman bila dikirim lewat daftar effects.
    const harmless = measure(tpl, { ...tpl.defaults, effects: ["crossfade", "zoom", "push", "page-curl"] }, 0.9);
    expect(harmless.length).toBeGreaterThan(5);
  });

  it("background preset, solid, gradient, dan transparan menghasilkan render berbeda", () => {
    const tpl = required("quote-card");
    rawRender(tpl, tpl.defaults, 1);
    const preset = measure(tpl, { ...tpl.defaults, bg: "preset" }, 1);
    const solid = measure(tpl, { ...tpl.defaults, bg: "solid", bg1: "#331122" }, 1);
    const gradient = measure(tpl, { ...tpl.defaults, bg: "gradient", bg1: "#112233", bg2: "#445566" }, 1);
    const transparent = measure(tpl, { ...tpl.defaults, bg: "transparent" }, 1);
    const unique = new Set([preset.join("\n"), solid.join("\n"), gradient.join("\n"), transparent.join("\n")]);
    expect(unique.size).toBe(4);
  });
});
