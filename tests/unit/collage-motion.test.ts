import { describe, expect, it } from "vitest";
import {
  duoState,
  editorialLayout,
  flipAngle,
  flipScaleX,
  loopStep,
  orbitPlacements,
  scrapbookMetrics,
  scrapbookPlacements,
  slideOffset,
  splitDuoGeometry,
  trackStep,
  tunnelAlpha,
  tunnelItems,
  tunnelScale,
  wrapIndex,
  type Point,
} from "@/templates/_shared/collage-motion";

const EPS = 1e-6;

describe("collage-motion: wrapIndex", () => {
  it("membungkus indeks positif dan negatif", () => {
    expect(wrapIndex(0, 5)).toBe(0);
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(-1, 5)).toBe(4);
    expect(wrapIndex(-6, 5)).toBe(4);
    expect(wrapIndex(3, 0)).toBe(0);
  });
});

describe("collage-motion: trackStep", () => {
  it("menahan foto pertama lalu bertransisi ke berikutnya", () => {
    expect(trackStep(0, 4, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
    expect(trackStep(0.999, 4, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
    const mid = trackStep(1.25, 4, 1, 0.5);
    expect(mid.from).toBe(0);
    expect(mid.to).toBe(1);
    expect(mid.p).toBeCloseTo(0.5, 6);
  });

  it("progres transisi naik monoton dari 0 ke 1", () => {
    let last = 0;
    for (const t of [1.01, 1.1, 1.25, 1.4]) {
      const s = trackStep(t, 4, 1, 0.5);
      expect(s.from).toBe(0);
      expect(s.to).toBe(1);
      expect(s.p).toBeGreaterThanOrEqual(last);
      last = s.p;
    }
    expect(last).toBeCloseTo(0.8, 6);
    expect(trackStep(1.5, 4, 1, 0.5)).toEqual({ from: 1, to: 1, p: 1 });
  });

  it("berhenti di foto terakhir setelah semua siklus selesai", () => {
    expect(trackStep(100, 4, 1, 0.5)).toEqual({ from: 3, to: 3, p: 1 });
    expect(trackStep(4.0, 4, 1, 0.5)).toEqual({ from: 2, to: 2, p: 1 });
    const last = trackStep(4.25, 4, 1, 0.5);
    expect(last.from).toBe(2);
    expect(last.to).toBe(3);
    expect(last.p).toBeCloseTo(0.5, 6);
    expect(trackStep(4.5, 4, 1, 0.5)).toEqual({ from: 3, to: 3, p: 1 });
  });

  it("satu foto atau waktu negatif tetap aman", () => {
    expect(trackStep(5, 1, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
    expect(trackStep(-3, 4, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
    expect(trackStep(0, 0, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
  });
});

describe("collage-motion: loopStep", () => {
  it("menahan jendela awal lalu maju satu langkah", () => {
    expect(loopStep(0, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
    expect(loopStep(0.5, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
    const mid = loopStep(1.25, 1, 0.5);
    expect(mid.from).toBe(0);
    expect(mid.to).toBe(1);
    expect(mid.p).toBeCloseTo(0.5, 6);
    expect(loopStep(1.5, 1, 0.5)).toEqual({ from: 1, to: 1, p: 1 });
  });

  it("indeks jendela terus naik tanpa batas atas", () => {
    expect(loopStep(100 * 1.5, 1, 0.5)).toEqual({ from: 100, to: 100, p: 1 });
  });

  it("waktu negatif diperlakukan sebagai 0", () => {
    expect(loopStep(-5, 1, 0.5)).toEqual({ from: 0, to: 0, p: 1 });
  });
});

describe("collage-motion: slideOffset", () => {
  it("kiri: foto keluar bergeser ke kiri, foto masuk dari kanan", () => {
    const o = slideOffset("left", 0.5, 1000, 600);
    expect(o.outX).toBeCloseTo(-500, 6);
    expect(o.outY).toBe(0);
    expect(o.inX).toBeCloseTo(500, 6);
    expect(o.inY).toBe(0);
  });

  it("kanan: kebalikan dari kiri", () => {
    const o = slideOffset("right", 0.5, 1000, 600);
    expect(o.outX).toBeCloseTo(500, 6);
    expect(o.inX).toBeCloseTo(-500, 6);
  });

  it("atas: keluar naik, masuk dari bawah", () => {
    const o = slideOffset("up", 0.5, 1000, 600);
    expect(o.outY).toBeCloseTo(-300, 6);
    expect(o.inY).toBeCloseTo(300, 6);
    expect(o.outX).toBe(0);
  });

  it("bawah: keluar turun, masuk dari atas", () => {
    const o = slideOffset("down", 0.5, 1000, 600);
    expect(o.outY).toBeCloseTo(300, 6);
    expect(o.inY).toBeCloseTo(-300, 6);
  });

  it("p=0: foto lama di tempat, foto baru di luar; p=1: sebaliknya", () => {
    const start = slideOffset("left", 0, 800, 600);
    expect(start.outX).toBe(0);
    expect(start.inX).toBe(800);
    const end = slideOffset("left", 1, 800, 600);
    expect(end.outX).toBe(-800);
    expect(end.inY).toBe(0);
    expect(end.inX).toBe(0);
  });

  it("progres di luar 0..1 dijepit", () => {
    expect(slideOffset("left", -2, 800, 600)).toEqual(slideOffset("left", 0, 800, 600));
    expect(slideOffset("left", 3, 800, 600)).toEqual(slideOffset("left", 1, 800, 600));
  });
});

describe("collage-motion: flip", () => {
  it("sudut flip dari 0 ke pi", () => {
    expect(flipAngle(0)).toBe(0);
    expect(flipAngle(0.5)).toBeCloseTo(Math.PI / 2, 6);
    expect(flipAngle(1)).toBeCloseTo(Math.PI, 6);
    expect(flipAngle(2)).toBeCloseTo(Math.PI, 6);
  });

  it("skala X menyusut di tengah putaran lalu kembali penuh, tidak pernah nol", () => {
    expect(flipScaleX(0)).toBeCloseTo(1, 6);
    expect(flipScaleX(Math.PI / 2)).toBeGreaterThan(0);
    expect(flipScaleX(Math.PI / 2)).toBeLessThan(0.03);
    expect(flipScaleX(Math.PI)).toBeCloseTo(1, 6);
  });
});

describe("collage-motion: tunnel", () => {
  it("skala membesar eksponensial dari jauh ke dekat", () => {
    expect(tunnelScale(0)).toBeCloseTo(0.16, 6);
    expect(tunnelScale(1)).toBeCloseTo(2.56, 6);
    let prev = 0;
    for (let i = 0; i <= 10; i++) {
      const s = tunnelScale(i / 10);
      expect(s).toBeGreaterThan(prev);
      prev = s;
    }
    expect(tunnelScale(5)).toBeCloseTo(tunnelScale(1), 6);
  });

  it("alpha memudar di awal dan akhir tapi penuh di tengah", () => {
    expect(tunnelAlpha(0)).toBe(0);
    expect(tunnelAlpha(0.5)).toBe(1);
    expect(tunnelAlpha(1)).toBe(0);
    expect(tunnelAlpha(0.05)).toBeGreaterThan(0);
    expect(tunnelAlpha(0.05)).toBeLessThan(1);
  });

  it("tunnelItems: lane lebih lama punya progres lebih besar dan urut dari jauh ke dekat", () => {
    const items = tunnelItems(2.7, 0.85, 5, 3, 3.1);
    expect(items.length).toBeGreaterThanOrEqual(2);
    expect(items.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < items.length; i++) {
      expect(items[i].p).toBeGreaterThan(items[i - 1].p);
      expect(items[i].lane).toBeGreaterThan(items[i - 1].lane);
    }
    for (const it of items) {
      expect(it.p).toBeGreaterThanOrEqual(0);
      expect(it.p).toBeLessThan(1);
      expect(it.index).toBeGreaterThanOrEqual(0);
      expect(it.index).toBeLessThan(5);
    }
    // Selalu ada minimal satu foto di perjalanan pada waktu mana pun.
    for (const t of [0, 0.2, 0.85, 1.7, 3.14159, 9.9]) {
      expect(tunnelItems(t, 0.85, 5).length).toBeGreaterThanOrEqual(1);
    }
  });

  it("tunnelItems menggulung indeks foto sesuai jumlah foto", () => {
    const items = tunnelItems(10 * 0.85, 0.85, 3, 3, 3.1);
    expect(items.map((i) => i.index).every((x) => x >= 0 && x < 3)).toBe(true);
    expect(tunnelItems(0, 0.85, 1)[0].index).toBe(0);
  });
});

function insidePolygon(points: Point[], x: number, y: number, w: number, h: number): void {
  for (const p of points) {
    expect(p.x).toBeGreaterThanOrEqual(x - 0.01);
    expect(p.x).toBeLessThanOrEqual(x + w + 0.01);
    expect(p.y).toBeGreaterThanOrEqual(y - 0.01);
    expect(p.y).toBeLessThanOrEqual(y + h + 0.01);
  }
}

function polygonArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

function corners(rect: { x: number; y: number; w: number; h: number }, angle: number): Point[] {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const lx = (sx * rect.w) / 2;
    const ly = (sy * rect.h) / 2;
    return { x: cx + lx * c - ly * s, y: cy + lx * s + ly * c };
  });
}

describe("collage-motion: splitDuoGeometry", () => {
  it("divider lurus membagi dua area dengan celah gap", () => {
    const g = splitDuoGeometry(0, 0, 1000, 600, 0, 20);
    expect(g.topX).toBeCloseTo(500, 6);
    expect(g.bottomX).toBeCloseTo(500, 6);
    expect(g.left[1].x).toBeCloseTo(490, 6);
    expect(g.right[0].x).toBeCloseTo(510, 6);
    expect(polygonArea(g.left)).toBeCloseTo(490 * 600, 3);
    expect(polygonArea(g.right)).toBeCloseTo(490 * 600, 3);
  });

  it("divider miring tetap berada di dalam area dan kedua panel valid", () => {
    for (const slant of [-30, -12, 0, 12, 30, -60, 60]) {
      for (const gap of [0, 14, 40]) {
        const g = splitDuoGeometry(40, 30, 1200, 700, slant, gap);
        insidePolygon(g.left, 40, 30, 1200, 700);
        insidePolygon(g.right, 40, 30, 1200, 700);
        expect(polygonArea(g.left)).toBeGreaterThan(1000);
        expect(polygonArea(g.right)).toBeGreaterThan(1000);
        expect(g.topX).toBeGreaterThanOrEqual(40 + 1200 * 0.16 - EPS);
        expect(g.topX).toBeLessThanOrEqual(40 + 1200 * 0.84 + EPS);
      }
    }
  });

  it("miring positif: divider turun ke kanan; negatif: turun ke kiri", () => {
    const pos = splitDuoGeometry(0, 0, 1000, 500, 20, 10);
    expect(pos.bottomX).toBeGreaterThan(pos.topX);
    const neg = splitDuoGeometry(0, 0, 1000, 500, -20, 10);
    expect(neg.bottomX).toBeLessThan(neg.topX);
  });
});

describe("collage-motion: duoState", () => {
  it("mulai tenang di foto pertama kedua panel", () => {
    const s = duoState(0, 1, 0.5, 2, 2);
    expect(s.left).toEqual({ from: 0, to: 0, p: 1 });
    expect(s.right).toEqual({ from: 0, to: 0, p: 1 });
    expect(s.step).toBe(0);
    expect(s.side).toBe("left");
  });

  it("langkah genap mengganti panel kiri, langkah ganjil mengganti panel kanan", () => {
    const switchingLeft = duoState(1.25, 1, 0.5, 2, 2);
    expect(switchingLeft.side).toBe("left");
    expect(switchingLeft.left.from).toBe(0);
    expect(switchingLeft.left.to).toBe(1);
    expect(switchingLeft.left.p).toBeCloseTo(0.5, 6);
    expect(switchingLeft.right).toEqual({ from: 0, to: 0, p: 1 });

    const holdBeforeRight = duoState(1.6, 1, 0.5, 2, 2);
    expect(holdBeforeRight.left).toEqual({ from: 1, to: 1, p: 1 });
    expect(holdBeforeRight.right).toEqual({ from: 0, to: 0, p: 1 });

    const switchingRight = duoState(2.75, 1, 0.5, 2, 2);
    expect(switchingRight.side).toBe("right");
    expect(switchingRight.left).toEqual({ from: 1, to: 1, p: 1 });
    expect(switchingRight.right.from).toBe(0);
    expect(switchingRight.right.to).toBe(1);
    expect(switchingRight.right.p).toBeCloseTo(0.5, 6);
  });

  it("menggulung indeks setelah semua foto panel terpakai", () => {
    const wrapLeft = duoState(10 * 1.5 + 1.25, 1, 0.5, 2, 2);
    expect(wrapLeft.side).toBe("left");
    expect(wrapLeft.left.from).toBe(1);
    expect(wrapLeft.left.to).toBe(0);
  });

  it("panel dengan satu foto tetap tenang", () => {
    const s = duoState(2.75, 1, 0.5, 2, 1);
    expect(s.right).toEqual({ from: 0, to: 0, p: 1 });
  });
});

describe("collage-motion: orbitPlacements", () => {
  it("menghasilkan n item berurut dari belakang ke depan", () => {
    const items = orbitPlacements(5, 0.4, 600, 400, 300, 120);
    expect(items).toHaveLength(5);
    for (let i = 1; i < items.length; i++) {
      expect(items[i].depth).toBeGreaterThanOrEqual(items[i - 1].depth);
      expect(items[i].scale).toBeGreaterThanOrEqual(items[i - 1].scale);
    }
    for (const it of items) {
      expect(it.depth).toBeGreaterThanOrEqual(0);
      expect(it.depth).toBeLessThanOrEqual(1);
      expect(it.alpha).toBeGreaterThanOrEqual(0.6);
      expect(it.alpha).toBeLessThanOrEqual(1);
      // Berada di elips orbit.
      const ex = (it.x - 600) / 300;
      const ey = (it.y - 400) / 120;
      expect(ex * ex + ey * ey).toBeCloseTo(1, 6);
    }
  });

  it("foto di depan (bawah) lebih besar daripada foto di belakang (atas)", () => {
    // phase 0: foto 0 di depan (cos=1), foto 2 di belakang (cos=-1) untuk n=4.
    const items = orbitPlacements(4, 0, 500, 300, 200, 100);
    const front = items.find((i) => i.index === 0);
    const back = items.find((i) => i.index === 2);
    expect(front).toBeDefined();
    expect(back).toBeDefined();
    expect(front!.y).toBeCloseTo(400, 6);
    expect(back!.y).toBeCloseTo(200, 6);
    expect(front!.scale).toBeGreaterThan(back!.scale);
    expect(front!.alpha).toBeGreaterThan(back!.alpha);
    expect(items[items.length - 1].index).toBe(0);
  });

  it("tanpa foto menghasilkan array kosong dan fase tidak mengubah jumlah", () => {
    expect(orbitPlacements(0, 0, 0, 0, 100, 50)).toEqual([]);
    expect(orbitPlacements(6, 1.23, 0, 0, 100, 50)).toHaveLength(6);
  });
});

describe("collage-motion: editorialLayout", () => {
  it("lanskap: 1 besar + 2-4 kecil, semuanya di dalam area", () => {
    for (const count of [3, 4, 5]) {
      const lay = editorialLayout(count, 50, 40, 1600, 800, 4, 16);
      expect(lay.small).toHaveLength(count - 1);
      const all = [lay.big, ...lay.small];
      for (const item of all) {
        expect(item.rect.w).toBeGreaterThan(10);
        expect(item.rect.h).toBeGreaterThan(10);
        for (const c of corners(item.rect, item.angle)) {
          expect(c.x).toBeGreaterThanOrEqual(50 - 0.01);
          expect(c.x).toBeLessThanOrEqual(1650 + 0.01);
          expect(c.y).toBeGreaterThanOrEqual(40 - 0.01);
          expect(c.y).toBeLessThanOrEqual(840 + 0.01);
        }
      }
      // Foto besar di kiri, yang kecil di kanan.
      expect(lay.big.rect.x).toBeLessThan(50 + 1600 * 0.5);
      for (const s of lay.small) expect(s.rect.x).toBeGreaterThan(lay.big.rect.x + lay.big.rect.w);
    }
  });

  it("potret: foto besar di atas, foto kecil di bawah", () => {
    for (const count of [3, 4, 5]) {
      const lay = editorialLayout(count, 30, 120, 900, 1500, 5, 14);
      expect(lay.small).toHaveLength(count - 1);
      for (const s of lay.small) expect(s.rect.y).toBeGreaterThan(lay.big.rect.y + lay.big.rect.h);
      for (const item of [lay.big, ...lay.small]) {
        for (const c of corners(item.rect, item.angle)) {
          expect(c.x).toBeGreaterThanOrEqual(30 - 0.01);
          expect(c.x).toBeLessThanOrEqual(930 + 0.01);
          expect(c.y).toBeGreaterThanOrEqual(120 - 0.01);
          expect(c.y).toBeLessThanOrEqual(1620 + 0.01);
        }
      }
    }
  });

  it("foto kecil tidak saling tumpang tindih dan sudutnya bergantian", () => {
    const lay = editorialLayout(5, 0, 0, 1400, 800, 5, 20);
    expect(lay.small[0].angle).toBeLessThan(0);
    expect(lay.small[1].angle).toBeGreaterThan(0);
    for (let i = 0; i < lay.small.length; i++) {
      for (let j = i + 1; j < lay.small.length; j++) {
        const a = lay.small[i].rect;
        const b = lay.small[j].rect;
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        expect(overlapX > 0.01 && overlapY > 0.01, `kecil ${i} dan ${j} tumpang tindih`).toBe(false);
      }
    }
  });

  it("tilt 0 menghasilkan sudut nol dan jumlah di luar 3-5 dijepit", () => {
    const lay = editorialLayout(2, 0, 0, 1000, 600, 0, 10);
    expect(lay.small).toHaveLength(2);
    expect(lay.small.every((s) => s.angle === 0)).toBe(true);
    expect(editorialLayout(9, 0, 0, 1000, 600, 3, 10).small).toHaveLength(4);
  });
});

describe("collage-motion: scrapbookPlacements", () => {
  it("menghasilkan penempatan unik untuk 2-6 foto di dalam bidang", () => {
    for (let n = 2; n <= 6; n++) {
      const list = scrapbookPlacements(n);
      expect(list, `n=${n}`).toHaveLength(n);
      for (const p of list) {
        expect(p.x).toBeGreaterThanOrEqual(0.1);
        expect(p.x).toBeLessThanOrEqual(0.9);
        expect(p.y).toBeGreaterThanOrEqual(0.15);
        expect(p.y).toBeLessThanOrEqual(0.85);
        expect(Math.abs(p.angle)).toBeLessThanOrEqual(0.2);
        expect(p.scale).toBeGreaterThanOrEqual(0.75);
        expect(p.scale).toBeLessThanOrEqual(1.05);
      }
      // Mengembalikan salinan baru (tabel internal tidak termutasi).
      list[0].x = 99;
      expect(scrapbookPlacements(n)[0].x).not.toBe(99);
    }
  });

  it("jumlah di luar 2-6 dijepit ke batas terdekat", () => {
    expect(scrapbookPlacements(0)).toHaveLength(2);
    expect(scrapbookPlacements(99)).toHaveLength(6);
  });

  it("caption tiap polaroid tidak tertutup kartu yang digambar setelahnya (2-6 foto, 16:9 dan 9:16)", () => {
    const size = (p: Point, hw: number, hh: number, ang: number, ox: number, oy: number): Point[] => {
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      return [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ].map(([x, y]) => ({ x: ox + p.x + x * c - y * s, y: oy + p.y + x * s + y * c }));
    };
    // Separating-axis overlap depth in px; 0 means the rectangles do not intersect.
    const overlap = (a: Point[], b: Point[]): number => {
      let min = Infinity;
      for (const poly of [a, b]) {
        for (let i = 0; i < 4; i++) {
          const p1 = poly[i];
          const p2 = poly[(i + 1) % 4];
          const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          const nx = -(p2.y - p1.y) / len;
          const ny = (p2.x - p1.x) / len;
          const proj = (pts: Point[]) => pts.map((q) => q.x * nx + q.y * ny);
          const pa = proj(a);
          const pb = proj(b);
          const pen = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
          if (pen <= 0) return 0;
          min = Math.min(min, pen);
        }
      }
      return min;
    };
    const areas: Array<[number, number]> = [
      [1822.8, 887.1], // 16:9 setelah margin dan band judul
      [982.8, 887.1], // 1:1
      [982.8, 1157.1], // 4:5
      [982.8, 1727.1], // 9:16
    ];
    for (const [w, h] of areas) {
      for (let n = 2; n <= 6; n++) {
        const m = scrapbookMetrics(w, h);
        const pls = scrapbookPlacements(n, { w, h });
        const cards = pls.map((p) => {
          const cx = w * p.x;
          const cy = h * p.y;
          const full = size({ x: 0, y: 0 }, (m.cardW * p.scale) / 2, (m.cardH * p.scale) / 2, p.angle, cx, cy);
          const capLocalY = m.captionTop + 2 + (m.captionH - 4) / 2;
          const c = Math.cos(p.angle);
          const s = Math.sin(p.angle);
          const cap = size(
            { x: 0, y: 0 },
            ((m.cardW - m.pad * 1.4) * p.scale) / 2,
            ((m.captionH - 4) * p.scale) / 2,
            p.angle,
            cx - capLocalY * p.scale * s,
            cy + capLocalY * p.scale * c,
          );
          return { full, cap };
        });
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            expect(overlap(cards[i].cap, cards[j].full), `area ${w}x${h}, n=${n}: kartu ${j} menutup caption ${i}`).toBe(0);
          }
          // Semua kartu harus muat di dalam bidang kartu.
          for (const corner of cards[i].full) {
            expect(corner.x, `area ${w}x${h}, n=${n}: kartu ${i} keluar kiri`).toBeGreaterThanOrEqual(-0.5);
            expect(corner.x, `area ${w}x${h}, n=${n}: kartu ${i} keluar kanan`).toBeLessThanOrEqual(w + 0.5);
            expect(corner.y, `area ${w}x${h}, n=${n}: kartu ${i} keluar atas`).toBeGreaterThanOrEqual(-0.5);
            expect(corner.y, `area ${w}x${h}, n=${n}: kartu ${i} keluar bawah`).toBeLessThanOrEqual(h + 0.5);
          }
        }
      }
    }
  });
});
