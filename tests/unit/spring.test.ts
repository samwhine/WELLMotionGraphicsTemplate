import { describe, expect, it } from "vitest";
import {
  SPRING_OPTIONS,
  SPRING_PRESETS,
  popValue,
  springConfig,
  springProgress,
  springValue,
  type SpringPreset,
} from "@/engine/spring";

describe("spring", () => {
  it("tiga preset tersedia dengan urutan Lembut, Tegas, Memantul", () => {
    expect(SPRING_OPTIONS.map((o) => o.value)).toEqual(["lembut", "tegas", "memantul"]);
    expect(Object.keys(SPRING_PRESETS)).toEqual(["lembut", "tegas", "memantul"]);
    for (const opt of SPRING_OPTIONS) {
      const cfg = springConfig(opt.value);
      expect(cfg.stiffness).toBeGreaterThan(0);
      expect(cfg.damping).toBeGreaterThan(0);
      expect(cfg.mass).toBeGreaterThan(0);
    }
  });

  it("preset tidak dikenal jatuh ke lembut", () => {
    expect(springConfig("ngawur")).toEqual(SPRING_PRESETS.lembut);
    expect(springConfig("")).toEqual(SPRING_PRESETS.lembut);
  });

  it("bernilai 0 pada t<=0 dan mendekati 1 setelah settle", () => {
    for (const preset of Object.keys(SPRING_PRESETS) as SpringPreset[]) {
      const cfg = springConfig(preset);
      expect(springValue(0, cfg)).toBe(0);
      expect(springValue(-1, cfg)).toBe(0);
      expect(springValue(4, cfg)).toBeCloseTo(1, 2);
    }
  });

  it("deterministik: waktu yang sama selalu menghasilkan nilai yang sama", () => {
    for (const preset of Object.keys(SPRING_PRESETS) as SpringPreset[]) {
      const cfg = springConfig(preset);
      for (const t of [0.05, 0.12, 0.3, 0.75, 1.4]) {
        expect(springValue(t, cfg)).toBe(springValue(t, cfg));
      }
    }
  });

  it("preset memantul melewati 1 (overshoot) sebelum tenang", () => {
    const cfg = springConfig("memantul");
    let peak = 0;
    for (let i = 0; i < 200; i++) peak = Math.max(peak, springValue(i / 200, cfg));
    expect(peak).toBeGreaterThan(1.05);
  });

  it("preset lembut dan tegas tidak berayun liar", () => {
    for (const preset of ["lembut", "tegas"] as SpringPreset[]) {
      const cfg = springConfig(preset);
      for (let i = 0; i <= 400; i++) {
        const v = springValue(i / 100, cfg);
        expect(v).toBeGreaterThan(-0.05);
        expect(v).toBeLessThan(1.2);
      }
    }
  });

  it("springProgress menghormati delay dan settle", () => {
    expect(springProgress(0.2, 0.3, "lembut")).toBe(0);
    expect(springProgress(0.3, 0.3, "lembut")).toBe(0);
    expect(springProgress(2, 0.3, "lembut")).toBe(1);
    const mid = springProgress(0.55, 0.3, "tegas");
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1.3);
  });

  it("popValue mulai dari 0 dan selesai tepat 1", () => {
    expect(popValue(0)).toBe(0);
    expect(popValue(0.9)).toBe(1);
    expect(popValue(2)).toBe(1);
  });
});
