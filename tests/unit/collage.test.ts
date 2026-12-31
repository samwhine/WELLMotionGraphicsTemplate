import { describe, expect, it } from "vitest";
import {
  PHOTO_LIMITS,
  bentoLayout,
  gridLayout,
  polaroidFan,
  validatePhotoCount,
  type Rect,
} from "@/templates/_shared/collage-layout";
import { DEFAULT_PHOTOS, defaultPhotos, newPhoto, photosOf } from "@/engine/schema";
import { TEMPLATES, getTemplate } from "@/templates/registry";

const EPS = 0.01;

function inside(rects: Rect[], x: number, y: number, w: number, h: number): void {
  for (const r of rects) {
    expect(r.x).toBeGreaterThanOrEqual(x - EPS);
    expect(r.y).toBeGreaterThanOrEqual(y - EPS);
    expect(r.x + r.w).toBeLessThanOrEqual(x + w + EPS);
    expect(r.y + r.h).toBeLessThanOrEqual(y + h + EPS);
    expect(r.w).toBeGreaterThan(1);
    expect(r.h).toBeGreaterThan(1);
  }
}

function noOverlap(rects: Rect[]): void {
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      const overlaps = overlapX > EPS && overlapY > EPS;
      expect(overlaps, `foto ${i} dan ${j} tumpang tindih`).toBe(false);
    }
  }
}

describe("layout kolase: grid", () => {
  it("1-9 foto menghasilkan jumlah slot yang sama, di dalam area, tanpa tumpang tindih", () => {
    for (let n = 1; n <= 9; n++) {
      const rects = gridLayout(n, 40, 30, 1200, 700, 16);
      expect(rects, `n=${n}`).toHaveLength(n);
      inside(rects, 40, 30, 1200, 700);
      noOverlap(rects);
    }
  });

  it("jumlah di luar 1-9 tidak didukung (array kosong)", () => {
    expect(gridLayout(0, 0, 0, 100, 100, 8)).toEqual([]);
    expect(gridLayout(10, 0, 0, 100, 100, 8)).toEqual([]);
  });

  it("satu foto mengisi penuh area", () => {
    expect(gridLayout(1, 10, 20, 300, 200, 12)).toEqual([{ x: 10, y: 20, w: 300, h: 200 }]);
  });

  it("grid 4 foto simetris 2x2", () => {
    const rects = gridLayout(4, 0, 0, 200, 100, 10);
    expect(rects[0]).toEqual({ x: 0, y: 0, w: 95, h: 45 });
    expect(rects[3]).toEqual({ x: 105, y: 55, w: 95, h: 45 });
  });
});

describe("layout kolase: bento", () => {
  it("2-6 foto valid, di dalam area, tanpa tumpang tindih", () => {
    for (let n = 2; n <= 6; n++) {
      const rects = bentoLayout(n, 0, 0, 1280, 720, 14);
      expect(rects, `n=${n}`).toHaveLength(n);
      inside(rects, 0, 0, 1280, 720);
      noOverlap(rects);
    }
  });

  it("di luar 1-6 tidak didukung", () => {
    expect(bentoLayout(0, 0, 0, 100, 100, 8)).toEqual([]);
    expect(bentoLayout(7, 0, 0, 100, 100, 8)).toEqual([]);
  });
});

describe("layout kolase: polaroid fan", () => {
  it("setiap jumlah 1-8 menghasilkan penempatan unik yang terurut", () => {
    for (let n = 1; n <= 8; n++) {
      const fan = polaroidFan(n, 600, 900, 280);
      expect(fan).toHaveLength(n);
      expect(fan.map((f) => f.index)).toEqual(Array.from({ length: n }, (_, i) => i));
      const angles = fan.map((f) => f.angle);
      const sorted = [...angles].sort((a, b) => a - b);
      expect(angles).toEqual(sorted);
      for (const a of angles) expect(Math.abs(a)).toBeLessThanOrEqual(0.42 + 1e-9);
      for (const f of fan) {
        expect(Number.isFinite(f.bcx)).toBe(true);
        expect(Number.isFinite(f.bcy)).toBe(true);
      }
    }
  });

  it("satu kartu berada tepat di tengah tanpa sudut", () => {
    const fan = polaroidFan(1, 500, 800, 300);
    expect(fan).toHaveLength(1);
    expect(fan[0].angle).toBe(0);
    expect(fan[0].bcx).toBe(500);
  });

  it("tanpa foto menghasilkan array kosong", () => {
    expect(polaroidFan(0, 0, 0, 100)).toEqual([]);
  });
});

describe("batas foto", () => {
  const expected: Record<string, [number, number]> = {
    grid: [1, 9],
    bento: [2, 6],
    polaroid: [2, 8],
    filmstrip: [3, 12],
    "carousel-3d": [2, 10],
    "swipe-cards": [2, 10],
    "loop-marquee": [1, 20],
    "carousel-feed": [1, 10],
    "slide-left": [2, 10],
    "slide-right": [2, 10],
    "slide-up": [2, 10],
    "slide-down": [2, 10],
    "card-stack": [2, 10],
    "flip-deck": [2, 10],
    "photo-tunnel": [2, 10],
    "split-duo": [2, 10],
    triptych: [3, 10],
    "orbit-ring": [2, 10],
    "editorial-collage": [3, 5],
    scrapbook: [2, 6],
  };

  it("PHOTO_LIMITS sesuai TEMPLATES.md dan PRD", () => {
    expect(Object.keys(PHOTO_LIMITS).sort()).toEqual(Object.keys(expected).sort());
    for (const [id, [min, max]] of Object.entries(expected)) {
      expect(PHOTO_LIMITS[id].min, `${id} min`).toBe(min);
      expect(PHOTO_LIMITS[id].max, `${id} max`).toBe(max);
    }
  });

  it("template kolase di registry memakai batas yang sama di schema dan def", () => {
    for (const [id, [min, max]] of Object.entries(expected)) {
      const tpl = getTemplate(id);
      expect(tpl, `template ${id} ada`).toBeDefined();
      if (!tpl) continue;
      expect(tpl.minPhotos, `${id} minPhotos`).toBe(min);
      expect(tpl.maxPhotos, `${id} maxPhotos`).toBe(max);
      const field = tpl.schema.find((f) => f.key === "photos");
      expect(field, `${id} punya field photos`).toBeDefined();
      expect(field?.type).toBe("photos");
      expect(field?.maxPhotos, `${id} maxPhotos schema`).toBe(max);
      expect(field?.minPhotos, `${id} minPhotos schema`).toBe(min);
    }
  });

  it("foto melebihi batas ditolak dengan pesan jelas", () => {
    const over = validatePhotoCount("grid", 12);
    expect(over.ok).toBe(false);
    expect(over.message).toContain("allows up to 9");
    expect(over.message).toContain("12");

    const overBento = validatePhotoCount("bento", 7);
    expect(overBento.ok).toBe(false);
    expect(overBento.message).toContain("Bento");
    expect(overBento.message).toContain("allows up to 6");

    const overMarquee = validatePhotoCount("loop-marquee", 21);
    expect(overMarquee.ok).toBe(false);
    expect(overMarquee.message).toContain("allows up to 20");
  });

  it("foto kurang dari minimal ditolak", () => {
    const under = validatePhotoCount("filmstrip", 2);
    expect(under.ok).toBe(false);
    expect(under.message).toContain("at least 3");

    const underCarousel = validatePhotoCount("carousel-3d", 1);
    expect(underCarousel.ok).toBe(false);
    expect(underCarousel.message).toContain("at least 2");
  });

  it("jumlah dalam rentang diterima dan template tak dikenal selalu ok", () => {
    expect(validatePhotoCount("grid", 1).ok).toBe(true);
    expect(validatePhotoCount("grid", 9).ok).toBe(true);
    expect(validatePhotoCount("bento", 4).ok).toBe(true);
    expect(validatePhotoCount("tidak-ada", 999).ok).toBe(true);
  });

  it("default setiap template kolase berada dalam batas foto", () => {
    for (const [id] of Object.entries(expected)) {
      const tpl = getTemplate(id);
      if (!tpl) continue;
      const count = photosOf(tpl.defaults).length;
      expect(validatePhotoCount(id, count).ok, `${id} default ${count} foto`).toBe(true);
    }
  });
});

describe("photo refs", () => {
  it("DEFAULT_PHOTOS berisi 20 sampel unik", () => {
    expect(DEFAULT_PHOTOS).toHaveLength(20);
    expect(new Set(DEFAULT_PHOTOS.map((p) => p.src)).size).toBe(20);
  });

  it("defaultPhotos mengembalikan salinan baru dengan jumlah sesuai", () => {
    const five = defaultPhotos(5);
    expect(five.map((p) => p.src)).toEqual(["sample:1", "sample:2", "sample:3", "sample:4", "sample:5"]);
    five[0].zoom = 2;
    expect(DEFAULT_PHOTOS[0].zoom).toBe(1);
  });

  it("photosOf membuang entri rusak dan menormalkan field", () => {
    const list = photosOf({
      photos: [
        { src: "sample:1" },
        { src: "" },
        { zoom: 2 },
        "bukan objek",
        null,
        { src: "asset:9", zoom: 1.5, panX: -0.4, panY: 0.3 },
      ],
    });
    expect(list).toEqual([
      { src: "sample:1", zoom: 1, panX: 0, panY: 0 },
      { src: "asset:9", zoom: 1.5, panX: -0.4, panY: 0.3 },
    ]);
  });

  it("newPhoto membuat ref netral", () => {
    expect(newPhoto("sample:3")).toEqual({ src: "sample:3", zoom: 1, panX: 0, panY: 0 });
  });

  it("semua template kolase memiliki field photos di schema", () => {
    const collage = TEMPLATES.filter((t) => t.category === "collage");
    expect(collage).toHaveLength(25);
    for (const t of collage) expect(t.schema.some((f) => f.key === "photos")).toBe(true);
  });
});
