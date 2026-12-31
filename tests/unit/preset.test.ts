import { describe, expect, it } from "vitest";
import {
  PRESET_APP,
  PRESET_VERSION,
  isUploadedRef,
  parsePreset,
  presetFileName,
  resolveParams,
  sanitizeParamsForPreset,
  serializePreset,
} from "@/engine/preset";
import { defaultPhotos, photosOf } from "@/engine/schema";
import type { TemplateDef } from "@/engine/types";
import { getTemplate } from "@/templates/registry";

function must(id: string): TemplateDef {
  const t = getTemplate(id);
  if (!t) throw new Error(`Template ${id} tidak ada`);
  return t;
}

function presetJson(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app: PRESET_APP,
    version: PRESET_VERSION,
    templateId: "lower-third",
    name: "Preset uji",
    params: { name: "Halo dari preset" },
    ...overrides,
  });
}

describe("resolveParams", () => {
  it("mengisi default untuk input kosong dan mempertahankan key umum", () => {
    const tpl = must("lower-third");
    const out = resolveParams(tpl, undefined);
    expect(out).toEqual(tpl.defaults);
    expect(out).not.toBe(tpl.defaults);
  });

  it("membuang key yang tidak dikenal dan tipe yang salah", () => {
    const tpl = must("lower-third");
    const out = resolveParams(tpl, {
      namaLiaran: "buang aku",
      duration: "9999",
      posX: "bukan angka",
      style: "neon",
      bg: "gradient",
      effects: ["glow", "tidak-ada", "glow", 123, "vignette"],
      safeArea: "ya",
    } as Record<string, unknown>);
    expect(out).not.toHaveProperty("namaLiaran");
    // Angka string yang valid dikonversi lalu di-clamp ke batas field.
    expect(out.duration).toBe(20);
    // Angka tidak valid kembali ke default.
    expect(out.posX).toBe(tpl.defaults.posX);
    // Select tidak valid kembali ke default.
    expect(out.style).toBe(tpl.defaults.style);
    expect(out.bg).toBe("gradient");
    // Hanya effect terdaftar, tanpa duplikat.
    expect(out.effects).toEqual(["glow", "vignette"]);
    expect(out.safeArea).toBe(tpl.defaults.safeArea);
  });

  it("clamp angka sesuai min/max field dan fallback saat bukan angka", () => {
    const tpl = must("lower-third");
    const low = resolveParams(tpl, { duration: -5, fontSize: 1 });
    expect(low.duration).toBe(0.5);
    expect(low.fontSize).toBe(60);
    const high = resolveParams(tpl, { duration: 100, fontSize: 500, enterDur: 99 });
    expect(high.duration).toBe(20);
    expect(high.fontSize).toBe(140);
    expect(high.enterDur).toBe(2);
  });

  it("warna valid dipertahankan, warna berbahaya ditolak", () => {
    const tpl = must("lower-third");
    const ok = resolveParams(tpl, { accent: "#ff3366", bg1: "rgba(10, 20, 30, 0.5)" });
    expect(ok.accent).toBe("#ff3366");
    expect(ok.bg1).toBe("rgba(10, 20, 30, 0.5)");
    const bad = resolveParams(tpl, { accent: "url(javascript:alert(1))", bg1: "<script>" });
    expect(bad.accent).toBe(tpl.defaults.accent);
    expect(bad.bg1).toBe(tpl.defaults.bg1);
    const cleared = resolveParams(tpl, { color: "" });
    expect(cleared.color).toBe("");
  });

  it("list pesan divalidasi per item dan dibatasi maxItems", () => {
    const tpl = must("imessage-style");
    const messages = Array.from({ length: 40 }, (_, i) => ({ from: i % 2 ? "me" : "them", text: `Pesan ${i}` }));
    const out = resolveParams(tpl, { messages });
    const list = out.messages as Record<string, unknown>[];
    const field = tpl.schema.find((f) => f.key === "messages");
    expect(Array.isArray(list)).toBe(true);
    if (field?.maxItems) expect(list.length).toBeLessThanOrEqual(field.maxItems);
    // Minimal item diisi dari default.
    if (field?.minItems) expect(list.length).toBeGreaterThanOrEqual(field.minItems);
    // Item rusak dibuang / diganti.
    const messy = resolveParams(tpl, { messages: [{ from: "alien", text: 123 }, "bukan objek", null, { from: "me", text: "ok" }] });
    const messyList = messy.messages as Record<string, unknown>[];
    expect(messyList.length).toBeGreaterThanOrEqual(1);
    for (const m of messyList) {
      expect(typeof m.text).toBe("string");
      expect(["me", "them"]).toContain(m.from);
    }
  });
});

describe("sanitize preset & foto", () => {
  it("isUploadedRef mendeteksi referensi file memori", () => {
    expect(isUploadedRef("asset:3")).toBe(true);
    expect(isUploadedRef("blob:http://localhost/abc")).toBe(true);
    expect(isUploadedRef("sample:4")).toBe(false);
    expect(isUploadedRef("data:image/png;base64,...")).toBe(false);
  });

  it("foto unggahan diganti placeholder sampel saat preset disimpan", () => {
    const tpl = must("grid");
    const params = {
      ...tpl.defaults,
      photos: [
        { src: "asset:1", zoom: 1.4, panX: 0.2, panY: -0.3 },
        { src: "blob:xyz", zoom: 1, panX: 0, panY: 0 },
        { src: "sample:9", zoom: 2, panX: 0, panY: 0 },
      ],
    };
    const clean = sanitizeParamsForPreset(tpl, params);
    const photos = photosOf(clean);
    expect(photos.map((p) => p.src)).toEqual(["sample:1", "sample:2", "sample:9"]);
    // Zoom/pan tetap terbawa.
    expect(photos[0]).toEqual({ src: "sample:1", zoom: 1.4, panX: 0.2, panY: -0.3 });
    // Params asli tidak ikut berubah.
    expect(photosOf(params)[0].src).toBe("asset:1");
  });

  it("foto berlebih dipotong ke batas maksimal template", () => {
    const tpl = must("bento");
    const many = Array.from({ length: 20 }, (_, i) => ({ src: `sample:${i + 1}`, zoom: 1, panX: 0, panY: 0 }));
    const clean = sanitizeParamsForPreset(tpl, { ...tpl.defaults, photos: many });
    expect(photosOf(clean)).toHaveLength(6);
  });

  it("field image unggahan dikosongkan saat preset disimpan", () => {
    const tpl = must("incoming-call");
    const avatarField = tpl.schema.find((f) => f.key === "avatar");
    expect(avatarField?.type).toBe("image");
    const clean = sanitizeParamsForPreset(tpl, { ...tpl.defaults, avatar: "asset:7" });
    expect(clean.avatar).toBe("");
    const kept = sanitizeParamsForPreset(tpl, { ...tpl.defaults, avatar: "sample:2" });
    expect(kept.avatar).toBe("sample:2");
  });

  it("template tanpa foto tetap menyimpan foto default saat daftar kosong", () => {
    const tpl = must("polaroid");
    const clean = sanitizeParamsForPreset(tpl, { ...tpl.defaults, photos: [] });
    expect(photosOf(clean).length).toBeGreaterThanOrEqual(2);
  });

  it("output sanitize selalu berupa params lengkap yang valid untuk template", () => {
    const tpl = must("grid");
    const clean = sanitizeParamsForPreset(tpl, { ...tpl.defaults, duration: 500, style: "aneh", photos: defaultPhotos(3) });
    expect(clean.duration).toBe(20);
    expect(clean.style).toBe(tpl.defaults.style);
    expect(resolveParams(tpl, clean)).toEqual(clean);
  });
});

describe("serializePreset & parsePreset", () => {
  it("round-trip menyimpan nama, template, dan params", () => {
    const tpl = must("lower-third");
    const params = resolveParams(tpl, { ...tpl.defaults, name: "Halo Dunia", accent: "#ff8800", effects: ["glow", "sparkle"] });
    const text = serializePreset(tpl, params, "  Judul saya  ");
    const raw = JSON.parse(text) as Record<string, unknown>;
    expect(raw.app).toBe(PRESET_APP);
    expect(raw.version).toBe(PRESET_VERSION);
    expect(raw.templateId).toBe("lower-third");
    expect(raw.name).toBe("Judul saya");
    expect(raw).not.toHaveProperty("photos");

    const parsed = parsePreset(text, getTemplate);
    expect(parsed.template.id).toBe("lower-third");
    expect(parsed.name).toBe("Judul saya");
    expect(parsed.params.name).toBe("Halo Dunia");
    expect(parsed.params.accent).toBe("#ff8800");
    expect(parsed.params.effects).toEqual(["glow", "sparkle"]);
  });

  it("nama kosong memakai nama template", () => {
    const tpl = must("quote-card");
    const parsed = parsePreset(serializePreset(tpl, tpl.defaults, "   "), getTemplate);
    expect(parsed.name).toBe(tpl.name);
  });

  it("file yang disimpan tidak memuat path unggahan", () => {
    const tpl = must("grid");
    const text = serializePreset(tpl, tpl.defaults, "Dengan unggahan");
    expect(text).not.toContain("asset:");
    expect(text).not.toContain("blob:");
    expect(text).not.toContain("data:image");
  });

  it("menolak JSON rusak", () => {
    expect(() => parsePreset("{bukan json", getTemplate)).toThrow("The preset file is not valid JSON.");
    expect(() => parsePreset("", getTemplate)).toThrow("The preset file is not valid JSON.");
    expect(() => parsePreset("[]", getTemplate)).toThrow("This file is not a WELLMotionGraphicsTemplate preset.");
    expect(() => parsePreset("null", getTemplate)).toThrow("This file is not a WELLMotionGraphicsTemplate preset.");
    expect(() => parsePreset('"teks"', getTemplate)).toThrow("This file is not a WELLMotionGraphicsTemplate preset.");
  });

  it("menolak file dengan app atau versi yang salah", () => {
    expect(() => parsePreset(JSON.stringify({ app: "aplikasi-lain", version: 1 }), getTemplate)).toThrow(
      "This file is not a WELLMotionGraphicsTemplate preset.",
    );
    expect(() => parsePreset(JSON.stringify({ app: PRESET_APP, version: 99 }), getTemplate)).toThrow("Unsupported preset version");
    expect(() => parsePreset(JSON.stringify({ app: PRESET_APP, version: "1" }), getTemplate)).toThrow("Unsupported preset version");
  });

  it("menolak templateId yang hilang atau tidak dikenal", () => {
    expect(() => parsePreset(presetJson({ templateId: "" }), getTemplate)).toThrow("does not name a source template");
    expect(() => parsePreset(presetJson({ templateId: 42 }), getTemplate)).toThrow("does not name a source template");
    expect(() => parsePreset(presetJson({ templateId: "template-hantu" }), getTemplate)).toThrow('Template "template-hantu" was not found');
  });

  it("params yang hilang/rusak di file tetap menghasilkan params lengkap dan aman", () => {
    const broken = presetJson({
      name: 123,
      params: { duration: "4", style: "dark", accent: "javascript:alert(1)", jumlahAneh: true, name: 7 },
    });
    const parsed = parsePreset(broken, getTemplate);
    const tpl = must("lower-third");
    // Nama non-string kembali ke nama template.
    expect(parsed.name).toBe(tpl.name);
    expect(parsed.params.duration).toBe(4);
    expect(parsed.params.style).toBe("dark");
    expect(parsed.params.accent).toBe(tpl.defaults.accent);
    expect(parsed.params.name).toBe(tpl.defaults.name);
    expect(parsed.params).not.toHaveProperty("jumlahAneh");
    expect(Object.keys(parsed.params).sort()).toEqual(Object.keys(resolveParams(tpl, parsed.params)).sort());
  });

  it("preset dengan templateId 'grid' membuka template kolase, bukan background", () => {
    const parsed = parsePreset(presetJson({ templateId: "grid", params: {} }), getTemplate);
    expect(parsed.template.category).toBe("collage");
    expect(parsed.template.id).toBe("grid");
  });
});

describe("presetFileName", () => {
  it("membuat nama file aman dengan ekstensi .wellpreset.json", () => {
    expect(presetFileName("lower-third", "Judul Keren! 2026")).toBe("judul-keren-2026.wellpreset.json");
    expect(presetFileName("lower-third", "   ")).toBe("lower-third.wellpreset.json");
    expect(presetFileName("lower-third", "ñ ñ ñ")).toBe("lower-third.wellpreset.json");
    expect(presetFileName("grid", "a".repeat(200)).length).toBeLessThanOrEqual("a".repeat(48).length + ".wellpreset.json".length);
    expect(presetFileName("grid", "a".repeat(200)).endsWith(".wellpreset.json")).toBe(true);
  });
});
