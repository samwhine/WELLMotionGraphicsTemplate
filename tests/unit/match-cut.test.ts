import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assetStore } from "@/engine/assets";
import { renderFrame } from "@/engine/engine";
import { resolveParams } from "@/engine/preset";
import type { Params, TemplateDef } from "@/engine/types";
import {
  BOOK_PAGE_OPTIONS,
  MARKER_STYLE_OPTIONS,
  NEWS_PAGE_OPTIONS,
  bookPalette,
  drawColumnFlow,
  drawMarkerShape,
  flowPhraseColumns,
  layoutPhrase,
  newsPalette,
  type MarkerStyle,
} from "@/templates/_shared/match-cut";
import { getTemplate } from "@/templates/registry";
import { RecordingCanvas, installMockDocument, recordingCanvases } from "./mockCanvas";

let restore: () => void;
let canvas: RecordingCanvas;
let ctx: CanvasRenderingContext2D;

beforeAll(() => {
  restore = installMockDocument();
  canvas = new RecordingCanvas(960, 540);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("mock ctx tidak tersedia");
  ctx = c;
});

afterAll(() => {
  restore();
});

/** Records draw calls on the main context plus all off-screen layer/photo canvases for one render. */
function renderCalls(tpl: TemplateDef, params: Params, time: number): string[] {
  const created = recordingCanvases();
  const mainStart = canvas.calls.length;
  const createdStart = created.map((c) => c.calls.length);
  renderFrame(ctx, tpl, { ...params }, time, 960, 540, assetStore);
  const out: string[] = [];
  for (const s of canvas.calls.slice(mainStart)) out.push(`main|${s}`);
  created.forEach((c, i) => {
    const start = i < createdStart.length ? createdStart[i] : 0;
    for (const s of c.calls.slice(start)) out.push(`c${i}|${s}`);
  });
  return out;
}

function templateSig(tpl: TemplateDef, params: Params, times: number[]): string {
  return times.map((t) => renderCalls(tpl, params, t).join(";")).join("||");
}

describe("match cut ZLabz", () => {
  it("layout frasa menandai kata yang di-highlight dan menemukannya di teks", () => {
    const lay = layoutPhrase(ctx, "Terobosan baru mengubah cara kita", "terobosan baru", 820, 64, 900);
    expect(lay.hlBox).not.toBeNull();
    expect(lay.markers.length).toBeGreaterThan(0);
    const none = layoutPhrase(ctx, "Terobosan baru mengubah cara kita", "tidak ada", 820, 64, 900);
    expect(none.hlBox).toBeNull();
    expect(none.markers).toEqual([]);
  });

  it("aliran kolom mengisi kolom berurutan dan marker ikut pindah kolom", () => {
    const filler = Array.from({ length: 80 }, (_, i) => `kata${i}`).join(" ");
    const text = `Pembuka singkat dengan kata kunci penting di awal. ${filler}`;
    const columns = [
      { x: 40, top: 100, bottom: 220 },
      { x: 340, top: 100, bottom: 220 },
    ];
    const flow = flowPhraseColumns(ctx, text, "kata kunci", 280, columns, 16, 500, 1.35);
    expect(flow.lines.length).toBeGreaterThan(0);
    expect(flow.markers.length).toBeGreaterThan(0);
    expect(flow.overflow).toBeGreaterThan(0);
    // Semua baris berada dalam batas kolomnya.
    for (const item of flow.lines) {
      const col = columns.find((c) => c.x === item.x);
      expect(col, "kolom baris valid").toBeDefined();
      expect(item.y).toBeGreaterThanOrEqual(col!.top);
      expect(item.y + flow.lineH).toBeLessThanOrEqual(col!.bottom + 0.01);
    }
    expect(flow.hlBox).not.toBeNull();
    // Marker berada di koordinat halaman (bukan lokal kolom) dan hanya keluar sedikit untuk padding.
    const pad = flow.size * 0.16 + 0.01;
    for (const m of flow.markers) {
      expect(m.x0).toBeGreaterThanOrEqual(40 - pad);
      expect(m.x1).toBeLessThanOrEqual(40 + 280 + pad);
    }
    // Menggambar aliran memakai marker dan teks.
    canvas.resetCalls();
    drawColumnFlow(ctx, flow, "#111111", { markerColor: "#ffe14d", markerStyle: "stabilo" });
    expect(canvas.calls.some((c) => c.includes("fillText") || c.includes('"kata0"'))).toBe(true);
    expect(canvas.calls.some((c) => c.includes("fill") || c.includes("roundRect"))).toBe(true);
  });

  it("tiga gaya marker menghasilkan gambar yang berbeda; progress 0 tidak menggambar", () => {
    const sigs = new Set<string>();
    for (const style of MARKER_STYLE_OPTIONS) {
      canvas.resetCalls();
      drawMarkerShape(ctx, 10, 20, 220, 40, style.value as MarkerStyle, "#ffe14d", { seed: 4 });
      expect(canvas.calls.length, style.value).toBeGreaterThan(0);
      sigs.add(canvas.calls.join(";"));
    }
    expect(sigs.size).toBe(MARKER_STYLE_OPTIONS.length);

    canvas.resetCalls();
    drawMarkerShape(ctx, 10, 20, 220, 40, "stabilo", "#ffe14d", { progress: 0 });
    expect(canvas.calls).toEqual([]);

    canvas.resetCalls();
    drawMarkerShape(ctx, 10, 20, 220, 40, "hand-drawn", "#ffd60a", { progress: 0.5 });
    expect(canvas.calls.some((c) => c.includes("clip") || c.includes("rect"))).toBe(true);
  });

  it("palet halaman koran dan buku berbeda untuk setiap gaya", () => {
    const news = NEWS_PAGE_OPTIONS.map((o) => JSON.stringify(newsPalette(o.value, "#c9242b")));
    expect(new Set(news).size).toBe(NEWS_PAGE_OPTIONS.length);
    const book = BOOK_PAGE_OPTIONS.map((o) => JSON.stringify(bookPalette(o.value, "#9a3412")));
    expect(new Set(book).size).toBe(BOOK_PAGE_OPTIONS.length);
  });

  it("match-cut-news: 6 gaya halaman dan 3 gaya marker mengubah hasil render", () => {
    const tpl = getTemplate("match-cut-news")!;
    const base = resolveParams(tpl, tpl.defaults);
    const pageSigs = new Set<string>();
    for (const opt of NEWS_PAGE_OPTIONS) {
      pageSigs.add(templateSig(tpl, { ...base, pageStyle: opt.value }, [0.8, 3.2]));
    }
    expect(pageSigs.size).toBe(NEWS_PAGE_OPTIONS.length);
    const markerSigs = new Set<string>();
    for (const opt of MARKER_STYLE_OPTIONS) {
      markerSigs.add(templateSig(tpl, { ...base, markerStyle: opt.value }, [0.8, 3.2]));
    }
    expect(markerSigs.size).toBe(MARKER_STYLE_OPTIONS.length);
  });

  it("match-cut-book: 4 gaya halaman dan 3 gaya marker mengubah hasil render", () => {
    const tpl = getTemplate("match-cut-book")!;
    const base = resolveParams(tpl, tpl.defaults);
    const pageSigs = new Set<string>();
    for (const opt of BOOK_PAGE_OPTIONS) {
      pageSigs.add(templateSig(tpl, { ...base, pageStyle: opt.value }, [0.8, 3.2]));
    }
    expect(pageSigs.size).toBe(BOOK_PAGE_OPTIONS.length);
    const markerSigs = new Set<string>();
    for (const opt of MARKER_STYLE_OPTIONS) {
      markerSigs.add(templateSig(tpl, { ...base, markerStyle: opt.value }, [0.8, 3.2]));
    }
    expect(markerSigs.size).toBe(MARKER_STYLE_OPTIONS.length);
  });

  it("hard cut: frame sebelum cut adalah halaman, frame sesudah cut adalah judul sinematik", () => {
    const tpl = getTemplate("match-cut-news")!;
    const base = resolveParams(tpl, tpl.defaults);
    // delay 0.1, durasi 5, exit 0.3 -> avail 4.6; cutAt = min(4.6/2, 2.1) = 2.1 dtk setelah delay.
    const before = renderCalls(tpl, base, 2.19).join(";"); // local 2.09 -> halaman (zoom)
    const after = renderCalls(tpl, base, 2.2).join(";"); // local 2.10 -> sudah di fase judul
    expect(before).not.toBe(after);
    // Fase halaman menggambar bingkai foto (strokeRect); fase judul tidak.
    expect(before).toContain("strokeRect");
    expect(after).not.toContain("strokeRect");
  });

  it("highlight di isi (bukan judul) tetap di-zoom dan di-highlight", () => {
    const tpl = getTemplate("match-cut-news")!;
    const base = resolveParams(tpl, tpl.defaults);
    const params = { ...base, headline: "Kabar pagi tanpa kata kunci", highlight: "potongan gambar" };
    const a = templateSig(tpl, params, [0.8, 1.5]);
    const b = templateSig(tpl, { ...params, highlight: "tidak ada di teks" }, [0.8, 1.5]);
    expect(a).not.toBe(b);
  });
});
