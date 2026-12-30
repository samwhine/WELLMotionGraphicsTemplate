import { describe, expect, it } from "vitest";
import { chatBubbleBox } from "@/templates/_shared/chat";

// Regresi bug WhatsApp: jam + centang menimpa pesan karena bubble tidak menyisakan baris meta.
describe("chatBubbleBox (geometri bubble chat)", () => {
  const base = { lines: 2, lineH: 34, fontSize: 27, contentW: 200, maxBubbleW: 400 };
  const metaSize = 17.5;

  it("bubble dengan meta menyisakan baris di bawah teks tanpa tumpang tindih", () => {
    const b = chatBubbleBox({ ...base, metaW: 90, metaSize });
    const textBottom = b.padY + base.lines * base.lineH;
    expect(b.metaRowH).toBeGreaterThan(metaSize);
    expect(b.h).toBeCloseTo(b.padY * 2 + base.lines * base.lineH + b.metaRowH, 6);
    const rowTop = b.h - b.padY - b.metaRowH;
    expect(rowTop).toBeGreaterThanOrEqual(textBottom - 1e-9);
    // Baseline jam masih di dalam baris meta dan di atas padding bawah.
    const baseline = rowTop + b.metaRowH * 0.78;
    expect(baseline).toBeGreaterThan(textBottom);
    expect(baseline).toBeLessThan(b.h - b.padY);
  });

  it("bubble cukup lebar untuk jam + centang", () => {
    const b = chatBubbleBox({ ...base, contentW: 40, metaW: 150, metaSize });
    expect(b.w).toBeGreaterThanOrEqual(150 + b.padX * 2);
  });

  it("bubble tanpa meta tetap ringkas seperti chat biasa", () => {
    const plain = chatBubbleBox(base);
    const withMeta = chatBubbleBox({ ...base, metaW: 90, metaSize });
    expect(plain.metaRowH).toBe(0);
    expect(withMeta.h - plain.h).toBeCloseTo(metaSize * 1.4, 6);
  });

  it("foto + teks + meta: semua tinggi dijumlahkan", () => {
    const b = chatBubbleBox({ ...base, photoH: 120, metaW: 90, metaSize });
    expect(b.h).toBeCloseTo(b.padY * 2 + 120 + base.lines * base.lineH + b.metaRowH, 6);
  });

  it("lebar tidak pernah melebihi maxBubbleW", () => {
    const b = chatBubbleBox({ ...base, contentW: 900, metaW: 100, metaSize, maxBubbleW: 320 });
    expect(b.w).toBe(320);
  });
});
