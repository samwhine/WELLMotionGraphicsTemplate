import { describe, expect, it } from "vitest";
import { mixPcm, type PcmClip } from "@/engine/audio";

const SR = 10; // sample rate kecil supaya indeks mudah dihitung

function ramp(n: number, value: number): Float32Array {
  return new Float32Array(n).fill(value);
}

function clip(partial: Partial<PcmClip> & { channels: Float32Array[] }): PcmClip {
  return { start: 0, offset: 0, duration: 1, gain: 1, ...partial };
}

describe("mixPcm", () => {
  it("menempatkan klip pada posisi start dengan gain yang benar", () => {
    const src = Float32Array.from([0.1, 0.2, 0.3, 0.4]);
    const out = mixPcm([clip({ start: 0.2, duration: 0.4, gain: 0.5, channels: [src] })], 1, SR, 2);
    expect(out).toHaveLength(2);
    expect(out[0]).toHaveLength(10);
    // start 0.2 dtk = sampel ke-2
    expect(Array.from(out[0].slice(0, 6))).toEqual([0, 0, 0.05, 0.1, 0.15, 0.2].map((v) => Math.fround(v)));
    // Mono dipetakan ke kedua channel.
    expect(Array.from(out[1].slice(0, 6))).toEqual(Array.from(out[0].slice(0, 6)));
  });

  it("menerapkan offset trim ke dalam sumber", () => {
    const src = Float32Array.from([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
    const out = mixPcm([clip({ offset: 0.2, duration: 0.3, channels: [src] })], 1, SR, 1);
    expect(Array.from(out[0].slice(0, 4))).toEqual(Array.from([0.3, 0.4, 0.5, 0].map((v) => Math.fround(v))));
  });

  it("menjumlahkan beberapa klip yang tumpang tindih", () => {
    const a = Float32Array.from([0.2, 0.2, 0.2, 0.2]);
    const b = Float32Array.from([0.1, 0.1, 0.1, 0.1]);
    const out = mixPcm([clip({ start: 0, duration: 0.4, channels: [a] }), clip({ start: 0.2, duration: 0.2, channels: [b] })], 0.5, SR, 1);
    expect(Array.from(out[0].slice(0, 5))).toEqual(Array.from([0.2, 0.2, 0.3, 0.3, 0].map((v) => Math.fround(v))));
  });

  it("channel stereo mempertahankan kiri/kanan; sumber mono diduplikasi", () => {
    const stereo: PcmClip = clip({
      duration: 0.2,
      channels: [Float32Array.from([1, 1]), Float32Array.from([-1, -1])],
    });
    const out = mixPcm([stereo], 0.2, SR, 2);
    expect(Array.from(out[0])).toEqual([1, 1]);
    expect(Array.from(out[1])).toEqual([-1, -1]);

    const mono = mixPcm([clip({ duration: 0.2, channels: [Float32Array.from([0.5, 0.25])] })], 0.2, SR, 2);
    expect(Array.from(mono[0])).toEqual(Array.from(mono[1]));
  });

  it("soft clip dengan tanh saat jumlah melebihi 1 (tanpa klik digital keras)", () => {
    const loud = Float32Array.from([0.8, 1.5, -1.5, 0.2]);
    const out = mixPcm([clip({ duration: 0.4, gain: 1, channels: [loud] }), clip({ duration: 0.4, gain: 1, channels: [loud] })], 0.4, SR, 1);
    // 1.6 -> tanh(1.6) ≈ 0.9217, -3 -> tanh(-3) ≈ -0.9951, 0.4 tetap.
    expect(out[0][0]).toBeCloseTo(Math.tanh(1.6), 5);
    expect(out[0][1]).toBeCloseTo(Math.tanh(3), 5);
    expect(out[0][2]).toBeCloseTo(Math.tanh(-3), 5);
    expect(out[0][3]).toBeCloseTo(0.4, 5);
    for (const v of out[0]) {
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("mengabaikan klip tanpa channel, durasi nol, atau gain nol", () => {
    const valid = clip({ duration: 0.2, channels: [ramp(5, 0.5)] });
    const out = mixPcm(
      [
        valid,
        clip({ channels: [] }),
        clip({ duration: 0, channels: [ramp(5, 1)] }),
        clip({ gain: 0, channels: [ramp(5, 1)] }),
      ],
      0.2,
      SR,
      1,
    );
    expect(out[0]).toHaveLength(2);
    expect(Array.from(out[0])).toEqual([0.5, 0.5].map((v) => Math.fround(v)));
  });

  it("tidak menulis melewati akhir output atau awal negatif", () => {
    const src = ramp(100, 0.25);
    const out = mixPcm([clip({ start: -5, duration: 10, channels: [src] }), clip({ start: 0.3, duration: 5, channels: [src] })], 0.5, SR, 1);
    expect(out[0]).toHaveLength(5);
    expect(Array.from(out[0].slice(0, 3))).toEqual([0.25, 0.25, 0.25]);
    // Sampel ke-3 (t=0.3) dan seterusnya mendapat dua klip (0.5) sampai batas sumber habis.
    expect(out[0][4]).toBeCloseTo(0.5, 5);
    expect(Array.from(out[0]).every((v) => Number.isFinite(v))).toBe(true);
  });

  it("menangani sumber lebih pendek dari durasi klip", () => {
    const src = Float32Array.from([0.4, 0.4]);
    const out = mixPcm([clip({ duration: 1, channels: [src] })], 1, SR, 1);
    expect(Array.from(out[0])).toEqual([0.4, 0.4, 0, 0, 0, 0, 0, 0, 0, 0].map((v) => Math.fround(v)));
  });

  it("deterministik dan minimal satu sampel untuk total 0", () => {
    const a = mixPcm([], 0, SR);
    expect(a).toHaveLength(2);
    expect(a[0]).toHaveLength(1);
    const one = mixPcm([clip({ duration: 0.3, channels: [Float32Array.from([0.1, 0.2, 0.3])] })], 1, SR, 2);
    const two = mixPcm([clip({ duration: 0.3, channels: [Float32Array.from([0.1, 0.2, 0.3])] })], 1, SR, 2);
    expect(Array.from(one[0])).toEqual(Array.from(two[0]));
    expect(Array.from(one[1])).toEqual(Array.from(two[1]));
  });
});
