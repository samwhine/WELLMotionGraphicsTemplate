import { describe, expect, it } from "vitest";
import { ease } from "@/engine/easing";
import { counterDigit, counterSlots, counterValueAt } from "@/templates/_shared/counter-motion";

/** Membaca angka yang benar-benar tampil dari state tiap roda digit. */
function readDisplay(value: number, maxAbs: number, separator = true): { text: string; fracs: number[] } {
  const slots = counterSlots(maxAbs, separator);
  let text = "";
  let hasVisibleLeft = false;
  const fracs: number[] = [];
  for (const slot of slots) {
    if (slot.kind === "separator") {
      if (hasVisibleLeft) text += ".";
      continue;
    }
    const st = counterDigit(value, slot.place);
    if (!st.visible) continue;
    hasVisibleLeft = true;
    text += String(st.current);
    fracs.push(st.frac);
  }
  return { text, fracs };
}

describe("counterSlots", () => {
  it("menyusun digit dan pemisah ribuan dari kanan", () => {
    const slots = counterSlots(12480, true);
    expect(slots.map((s) => (s.kind === "separator" ? "." : String(s.place)))).toEqual([
      "10000",
      "1000",
      ".",
      "100",
      "10",
      "1",
    ]);
  });

  it("tanpa pemisah hanya berisi digit", () => {
    const slots = counterSlots(12480, false);
    expect(slots).toHaveLength(5);
    expect(slots.every((s) => s.kind === "digit")).toBe(true);
  });

  it("nilai kecil dan nol tetap punya satu slot digit", () => {
    expect(counterSlots(0, true)).toEqual([{ kind: "digit", place: 1 }]);
    expect(counterSlots(7, true)).toEqual([{ kind: "digit", place: 1 }]);
  });
});

describe("counterValueAt", () => {
  it("mendarat persis di nilai awal dan akhir", () => {
    expect(counterValueAt(0, 12480, 0)).toBe(0);
    expect(counterValueAt(0, 12480, 1)).toBe(12480);
    expect(counterValueAt(1999, 0, 1)).toBe(0);
  });

  it("interpolasi linear di tengah dan mengabaikan progress di luar 0..1", () => {
    expect(counterValueAt(0, 100, 0.25)).toBe(25);
    expect(counterValueAt(100, 0, 0.25)).toBe(75);
    expect(counterValueAt(0, 100, -1)).toBe(0);
    expect(counterValueAt(0, 100, 2)).toBe(100);
  });

  it("membulatkan target pecahan agar frame akhir sama dengan angka yang diminta", () => {
    expect(counterValueAt(0, 12480.4, 1)).toBe(12480);
    expect(counterValueAt(0, 12480.6, 1)).toBe(12481);
  });
});

describe("counterDigit", () => {
  it("regresi: target 12480 tampil 12.480 dan 1999 tampil 1.999 (bukan 2.000)", () => {
    expect(readDisplay(12480, 12480)).toEqual({ text: "12.480", fracs: [0, 0, 0, 0, 0] });
    expect(readDisplay(1999, 1999)).toEqual({ text: "1.999", fracs: [0, 0, 0, 0] });
  });

  it("menyembunyikan nol di depan dan memunculkan pemisah saat diperlukan", () => {
    expect(readDisplay(0, 12480).text).toBe("0");
    expect(readDisplay(9, 12480).text).toBe("9");
    expect(readDisplay(999, 12480).text).toBe("999");
    expect(readDisplay(1000, 12480).text).toBe("1.000");
    expect(readDisplay(12480, 12480).text).toBe("12.480");
    expect(readDisplay(1000000, 1000000).text).toBe("1.000.000");
    expect(readDisplay(12480, 12480, false).text).toBe("12480");
  });

  it("roda puluhan hanya berputar saat satuan berputar dari 9 ke 0", () => {
    const rest = counterDigit(1234.2, 10);
    expect(rest).toEqual({ current: 3, next: 4, frac: 0, visible: true });
    const rolling = counterDigit(1239.5, 10);
    expect(rolling.current).toBe(3);
    expect(rolling.next).toBe(4);
    expect(rolling.frac).toBeCloseTo(0.5, 6);
  });

  it("roda ribuan berputar 9 -> 0 saat nilai melewati 9999 -> 10000", () => {
    const before = counterDigit(9999, 10000);
    expect(before.visible).toBe(false);
    const mid = counterDigit(9999.5, 10000);
    expect(mid).toMatchObject({ current: 0, next: 1, visible: true });
    expect(mid.frac).toBeCloseTo(0.5, 6);
    const after = counterDigit(10000, 10000);
    expect(after).toMatchObject({ current: 1, next: 2, frac: 0, visible: true });
  });

  it("satuan berputar kontinu mengikuti pecahan nilai", () => {
    const st = counterDigit(123.25, 1);
    expect(st.current).toBe(3);
    expect(st.next).toBe(4);
    expect(st.frac).toBeCloseTo(0.25, 6);
  });

  it("hitung naik 0 -> 12480: nilai monoton, frac selalu 0..1, tanpa lompatan di akhir", () => {
    let prev = -Infinity;
    for (let i = 0; i <= 400; i++) {
      const p = i / 400;
      const eased = ease("ease-out", p);
      const v = counterValueAt(0, 12480, eased);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
      const disp = readDisplay(v, 12480);
      for (const f of disp.fracs) {
        expect(f).toBeGreaterThanOrEqual(0);
        expect(f).toBeLessThanOrEqual(1);
      }
      // Tidak boleh pernah melampaui target.
      expect(v).toBeLessThanOrEqual(12480);
    }
    expect(counterValueAt(0, 12480, ease("ease-out", 1))).toBe(12480);
    expect(readDisplay(counterValueAt(0, 12480, ease("ease-out", 1)), 12480)).toEqual({
      text: "12.480",
      fracs: [0, 0, 0, 0, 0],
    });
    // Frame terakhir sebelum selesai sudah di dekat target dan masih berputar halus (tanpa lompat digit).
    const near = counterValueAt(0, 12480, ease("ease-out", 0.999));
    expect(12480 - near).toBeLessThan(1);
  });

  it("hitung turun 12480 -> 0: monoton turun dan mendarat di 0", () => {
    let prev = Infinity;
    for (let i = 0; i <= 400; i++) {
      const v = counterValueAt(12480, 0, ease("ease-out", i / 400));
      expect(v).toBeLessThanOrEqual(prev);
      expect(v).toBeGreaterThanOrEqual(0);
      prev = v;
    }
    expect(readDisplay(12480, 12480).text).toBe("12.480");
    expect(readDisplay(counterValueAt(12480, 0, 1), 12480)).toEqual({ text: "0", fracs: [0] });
    const mid = counterDigit(9999.5, 10000);
    expect(mid.current).toBe(0);
    expect(mid.frac).toBeCloseTo(0.5, 6);
  });
});
