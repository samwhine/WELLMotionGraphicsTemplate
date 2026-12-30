import { describe, expect, it } from "vitest";
import {
  chartPalette,
  formatNum,
  hueOf,
  parseCandles,
  parseLabels,
  parseNums,
  trackColor,
} from "@/templates/_shared/chart-utils";
import { num } from "@/engine/schema";

describe("parser data chart", () => {
  it("parseNums menerima angka dipisah koma, spasi, atau baris baru", () => {
    expect(parseNums("10, 20, 30")).toEqual([10, 20, 30]);
    expect(parseNums("1.5 2.5\n3")).toEqual([1.5, 2.5, 3]);
    expect(parseNums("12,abc, -4, 1e2")).toEqual([12, -4, 100]);
  });

  it("parseNums mengembalikan array kosong untuk input kosong", () => {
    expect(parseNums("")).toEqual([]);
    expect(parseNums("abc, def")).toEqual([]);
    expect(parseNums(undefined as unknown as string)).toEqual([]);
  });

  it("parseLabels memotong label dan membuang yang kosong", () => {
    expect(parseLabels("Jan, Feb, Mar")).toEqual(["Jan", "Feb", "Mar"]);
    expect(parseLabels("A,,B\nC")).toEqual(["A", "B", "C"]);
    expect(parseLabels("   ")).toEqual([]);
  });

  it("parseCandles menerima format OHLC dipisah titik koma", () => {
    const candles = parseCandles("10,12,9,11; 11,13,10,12.5 ; 12,12,11,11");
    expect(candles).toHaveLength(3);
    expect(candles[0]).toMatchObject({ open: 10, high: 12, low: 9, close: 11 });
    expect(candles[1].close).toBeCloseTo(12.5, 6);
    expect(candles[2].high).toBe(12);
  });

  it("parser aman terhadap input bukan string", () => {
    expect(parseNums(undefined as unknown as string)).toEqual([]);
    expect(parseLabels(undefined as unknown as string)).toEqual([]);
    expect(parseCandles(undefined as unknown as string)).toEqual([]);
  });

  it("parseCandles memastikan high/low mencakup open dan close", () => {
    const [c] = parseCandles("10,11,9,12");
    expect(c.high).toBe(12);
    expect(c.low).toBe(9);
  });

  it("parseCandles mengabaikan entri yang tidak punya 4 angka", () => {
    const candles = parseCandles("10,12,9; 11,13,10,12; bukan angka; 1,2,3,4");
    expect(candles).toHaveLength(2);
    expect(candles.map((c) => c.open)).toEqual([11, 1]);
  });
});

describe("format angka & warna chart", () => {
  it("formatNum memakai pemisah ribuan titik dan desimal koma", () => {
    expect(formatNum(1234567, 0)).toBe("1.234.567");
    expect(formatNum(1234.5, 1)).toMatch(/1\.234,5/);
    expect(formatNum(-2500, 0)).toBe("-2.500");
    expect(formatNum(0, 0)).toBe("0");
  });

  it("hueOf dan chartPalette deterministik", () => {
    expect(hueOf("#ff0000")).toBeCloseTo(0, 4);
    expect(hueOf("bukan-warna")).toBeNull();
    const a = chartPalette("#0a84ff", 5);
    const b = chartPalette("#0a84ff", 5);
    expect(a).toEqual(b);
    expect(a).toHaveLength(5);
    for (const c of a) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    const gray = chartPalette("#808080", 4);
    expect(gray).toHaveLength(4);
    expect(gray.every((c) => /^#[0-9a-f]{6}$/i.test(c))).toBe(true);
  });

  it("trackColor menghasilkan warna rgba valid", () => {
    for (const mode of ["light", "dark", "glass"] as const) {
      const c = trackColor({
        mode,
        bgPreset: ["#000", "#111"],
        surface: "#111",
        surface2: "#222",
        surfaceSolid: "#111",
        text: "#fff",
        muted: "#999",
        accent: "#0a84ff",
        border: "#333",
        isGlass: mode === "glass",
        dark: mode !== "light",
      });
      expect(c).toMatch(/^rgba?\(/);
    }
  });
});

describe("helper angka schema", () => {
  it("num membaca angka dan string numerik dengan fallback", () => {
    expect(num({ a: 5 }, "a", 1)).toBe(5);
    expect(num({ a: "7.5" }, "a", 1)).toBe(7.5);
    expect(num({ a: "  " }, "a", 1)).toBe(1);
    expect(num({ a: Number.NaN }, "a", 2)).toBe(2);
    expect(num({}, "a", 3)).toBe(3);
  });
});
