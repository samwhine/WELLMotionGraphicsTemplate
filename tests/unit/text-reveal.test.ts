import { describe, expect, it } from "vitest";
import { assetStore } from "@/engine/assets";
import { renderFrame } from "@/engine/engine";
import { revealSchedule } from "@/templates/text-social/text-reveal";
import { getTemplate } from "@/templates/registry";
import { installMockDocument, RecordingCanvas } from "./mockCanvas";

function availFor(duration: number, delay: number, exitDur: number): number {
  const exitStart = Math.max(delay + 0.2, duration - exitDur);
  return Math.max(0.2, exitStart - delay);
}

describe("text-reveal schedule", () => {
  it("unit terakhir selesai sebelum exit untuk semua kombinasi durasi dan jumlah unit", () => {
    for (const duration of [0.5, 0.8, 1.2, 2, 4, 10]) {
      for (const delay of [0, 0.15, 0.5, 1]) {
        const avail = availFor(duration, delay, 0.35);
        for (const count of [1, 4, 28, 90, 200]) {
          const s = revealSchedule(count, avail);
          expect(s.starts).toHaveLength(count);
          expect(s.lastEnd, `dur=${duration} delay=${delay} n=${count}`).toBeLessThanOrEqual(avail);
          expect(s.starts[count - 1] + s.fadeDur).toBeCloseTo(s.lastEnd, 9);
          expect(s.fadeDur).toBeLessThanOrEqual(0.6);
        }
      }
    }
  });

  it("jeda antar unit tidak pernah negatif dan tidak melebihi 0.09", () => {
    for (const count of [2, 28, 90, 200]) {
      const s = revealSchedule(count, 3.5);
      for (let i = 1; i < s.starts.length; i++) {
        const gap = s.starts[i] - s.starts[i - 1];
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThanOrEqual(0.09 + 1e-9);
      }
    }
  });

  it("tidak ada animasi tersisa setelah entrance selesai (regresi animasi ketinggalan)", () => {
    const restore = installMockDocument();
    try {
      const tpl = getTemplate("text-reveal");
      if (!tpl) throw new Error("text-reveal tidak ada");
      const canvas = new RecordingCanvas(1280, 720);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("ctx tidak tersedia");
      const params = {
        ...tpl.defaults,
        mode: "letters",
        text: "Teks panjang untuk menguji apakah huruf terakhir masih bergerak saat animasi keluar dimulai.",
        duration: 1.2,
        delay: 0.5,
        enterDur: 0.1,
        exitDur: 0.3,
        exit: "fade",
      };
      const avail = availFor(1.2, 0.5, 0.3);
      const schedule = revealSchedule(Array.from("Tekspanjanguntukmengujiapakahhuruf").length, avail);
      const t = 0.5 + schedule.lastEnd + 0.01;
      expect(t).toBeLessThan(0.5 + avail);

      const renderAt = (time: number): string[] => {
        canvas.resetCalls();
        renderFrame(ctx, tpl, { ...params }, time, 1280, 720, assetStore);
        return canvas.calls.slice();
      };
      const a = renderAt(t);
      const b = renderAt(t + 0.02);
      const lateBlur = a.some((call) => call.startsWith("filter=blur("));
      expect(lateBlur).toBe(false);
      expect(b).toEqual(a);
    } finally {
      restore();
    }
  });
});
