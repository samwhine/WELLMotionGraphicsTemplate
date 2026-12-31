import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assetStore } from "@/engine/assets";
import { withActiveFont, fontString } from "@/engine/draw";
import { renderFrame, renderStaticFrame } from "@/engine/engine";
import { FONT_CATEGORIES, FONT_OPTIONS, fontCssStack, fontOption, fontStackFor } from "@/engine/fonts";
import type { TemplateDef } from "@/engine/types";
import { getTemplate } from "@/templates/registry";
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

afterAll(() => {
  restoreDocument();
});

function fontAssignments(run: () => void): string[] {
  main.resetCalls();
  const created = recordingCanvases();
  for (const c of created) c.resetCalls();
  run();
  const out = [...main.calls];
  for (const c of created) out.push(...c.calls);
  return out.filter((line) => line.startsWith("font="));
}

describe("font picker registry", () => {
  it("menyediakan pilihan font lokal yang unik dan lengkap", () => {
    expect(FONT_OPTIONS.length).toBeGreaterThanOrEqual(18);
    const ids = FONT_OPTIONS.map((f) => f.id);
    const families = FONT_OPTIONS.map((f) => f.family);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(families).size).toBe(families.length);
    for (const option of FONT_OPTIONS) {
      expect(FONT_CATEGORIES).toContain(option.category);
      expect(option.label.length).toBeGreaterThan(0);
      expect(option.family.length).toBeGreaterThan(0);
    }
    for (const category of FONT_CATEGORIES) {
      expect(FONT_OPTIONS.some((f) => f.category === category)).toBe(true);
    }
  });

  it("mengembalikan null untuk mode ikuti template dan stack valid untuk font terpilih", () => {
    expect(fontOption("")).toBeUndefined();
    expect(fontOption("tidak-ada")).toBeUndefined();
    expect(fontStackFor("")).toBeNull();
    expect(fontStackFor(null)).toBeNull();
    expect(fontStackFor("tidak-ada")).toBeNull();
    expect(fontCssStack("")).toBeUndefined();

    const stack = fontStackFor("anton");
    expect(stack).toContain('"Anton"');
    expect(stack).not.toBeNull();
    // Emoji fallback stays after the chosen family, with the system emoji before Noto.
    const familyIdx = stack!.indexOf('"Anton"');
    const systemEmojiIdx = stack!.indexOf('"Segoe UI Emoji"');
    const notoIdx = stack!.indexOf('"Noto Color Emoji"');
    expect(familyIdx).toBeGreaterThanOrEqual(0);
    expect(systemEmojiIdx).toBeGreaterThan(familyIdx);
    expect(notoIdx).toBeGreaterThan(systemEmojiIdx);
    expect(fontCssStack("anton")).toContain('"Anton"');
  });

  it("withActiveFont menerapkan override dan memulihkan state sebelumnya", () => {
    const inner = withActiveFont(fontStackFor("lora"), () => fontString(20, 600));
    expect(inner).toContain('"Lora Variable"');
    const nested = withActiveFont(fontStackFor("anton"), () => {
      const child = withActiveFont(fontStackFor("lora"), () => fontString(20, 600));
      const outer = fontString(20, 600);
      return { child, outer };
    });
    expect(nested.child).toContain('"Lora Variable"');
    expect(nested.outer).toContain('"Anton"');
    const restored = fontString(20, 600);
    expect(restored).not.toContain('"Anton"');
    expect(restored).not.toContain('"Lora Variable"');
  });
});

describe("font global saat render", () => {
  const tpl = getTemplate("text-reveal") as TemplateDef;

  it("renderFrame memakai font default template tanpa override", () => {
    const params = { ...tpl.defaults };
    const assignments = fontAssignments(() => renderFrame(ctx, tpl, params, 1.5, W, H, assetStore));
    expect(assignments.length).toBeGreaterThan(0);
    expect(assignments.some((line) => line.includes("Anton"))).toBe(false);
  });

  it("renderFrame memakai font global untuk seluruh teks dan tidak bocor ke render berikutnya", () => {
    const params = { ...tpl.defaults };
    const withOverride = fontAssignments(() =>
      renderFrame(ctx, tpl, params, 1.5, W, H, assetStore, { fontId: "anton" }),
    );
    expect(withOverride.length).toBeGreaterThan(0);
    expect(withOverride.some((line) => line.includes('"Anton"'))).toBe(true);

    const after = fontAssignments(() => renderFrame(ctx, tpl, params, 1.5, W, H, assetStore));
    expect(after.length).toBeGreaterThan(0);
    expect(after.some((line) => line.includes("Anton"))).toBe(false);
  });

  it("renderStaticFrame juga menghormati font global (dipakai slide feed dan still export)", () => {
    const feed = getTemplate("carousel-feed") as TemplateDef;
    const params = { ...feed.defaults };
    const plain = fontAssignments(() => renderStaticFrame(ctx, feed, params, 0, W, H, assetStore));
    const overridden = fontAssignments(() =>
      renderStaticFrame(ctx, feed, params, 0, W, H, assetStore, { fontId: "lora" }),
    );
    expect(overridden.length).toBeGreaterThan(0);
    expect(overridden.some((line) => line.includes('"Lora Variable"'))).toBe(true);
    expect(plain.some((line) => line.includes('"Lora Variable"'))).toBe(false);
  });

  it("render dengan font global tetap deterministik", () => {
    const params = { ...tpl.defaults };
    const a = fontAssignments(() => renderFrame(ctx, tpl, params, 2, W, H, assetStore, { fontId: "caveat" }));
    const b = fontAssignments(() => renderFrame(ctx, tpl, params, 2, W, H, assetStore, { fontId: "caveat" }));
    expect(a).toEqual(b);
    expect(a.some((line) => line.includes('"Caveat Variable"'))).toBe(true);
  });
});
