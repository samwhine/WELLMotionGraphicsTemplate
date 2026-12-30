import { describe, expect, it } from "vitest";
import { EASING_OPTIONS, clamp, clamp01, cubicBezier, ease, lerp, segment, type EasingName } from "@/engine/easing";

describe("easing", () => {
  it("clamp dan clamp01 membatasi nilai", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-2, 0, 3)).toBe(0);
    expect(clamp(1.5, 0, 3)).toBe(1.5);
    expect(clamp01(-0.1)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(9)).toBe(1);
  });

  it("lerp dan segment memetakan rentang dengan benar", () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(lerp(0, -10, 1)).toBe(-10);
    expect(segment(0.5, 0, 1)).toBe(0.5);
    expect(segment(2, 1, 3)).toBe(0.5);
    expect(segment(-1, 0, 1)).toBe(0);
    expect(segment(4, 0, 1)).toBe(1);
    expect(segment(5, 2, 2)).toBe(1);
    expect(segment(1, 2, 2)).toBe(0);
  });

  it("setiap easing berakhir di 0 dan 1", () => {
    for (const opt of EASING_OPTIONS) {
      expect(ease(opt.value, 0), `${opt.value} di 0`).toBeCloseTo(0, 5);
      expect(ease(opt.value, 1), `${opt.value} di 1`).toBeCloseTo(1, 5);
    }
    expect(ease("spring", 0)).toBe(0);
    expect(ease("spring", 1)).toBeCloseTo(1, 5);
  });

  it("meng-clamp input di luar 0..1", () => {
    for (const name of ["linear", "ease-out", "expo-out", "back-out", "spring"] as EasingName[]) {
      expect(ease(name, -3)).toBe(ease(name, 0));
      expect(ease(name, 4)).toBe(ease(name, 1));
    }
  });

  it("ease-out dan expo-out monoton naik", () => {
    for (const name of ["ease-out", "expo-out", "ease-in-out"] as EasingName[]) {
      let prev = -1;
      for (let i = 0; i <= 100; i++) {
        const v = ease(name, i / 100);
        expect(v).toBeGreaterThanOrEqual(prev - 1e-12);
        prev = v;
      }
    }
  });

  it("back-out melampaui 1 sebelum kembali ke 1 (overshoot)", () => {
    const peak = Math.max(...Array.from({ length: 50 }, (_, i) => ease("back-out", (i + 1) / 50)));
    expect(peak).toBeGreaterThan(1.05);
    expect(ease("back-out", 1)).toBeCloseTo(1, 10);
  });

  it("ease-in lebih lambat dari linear di awal", () => {
    expect(ease("ease-in", 0.5)).toBeLessThan(0.5);
    expect(ease("ease-out", 0.25)).toBeGreaterThan(0.25);
  });

  it("cubicBezier mendekati fungsi identitas untuk (0,0,1,1)", () => {
    for (const t of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
      expect(cubicBezier(0, 0, 1, 1, t)).toBeCloseTo(t, 3);
    }
    expect(cubicBezier(0.25, 0.1, 0.25, 1, 0)).toBeCloseTo(0, 6);
    expect(cubicBezier(0.25, 0.1, 0.25, 1, 1)).toBeCloseTo(1, 6);
    // Kurva ease standar: lebih cepat di awal.
    expect(cubicBezier(0.25, 0.1, 0.25, 1, 0.5)).toBeGreaterThan(0.5);
  });
});
