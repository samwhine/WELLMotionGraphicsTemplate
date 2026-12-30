import { expect, type Page } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PNG, type PngImage } from "pngjs";

export const ROOT = process.cwd();
export const SCREENSHOT_DIR = join(ROOT, "test-results", "screenshots");
export const EXPORT_DIR = join(ROOT, "test-results", "exports");
export const STUDIO_DIR = join(ROOT, "test-results", "studio");
export const FIXTURES_DIR = join(ROOT, "tests", "e2e", "fixtures");

export function ensureDir(dir: string): string {
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Sets a React-controlled range/number input through the native value setter so onChange fires. */
export async function setRange(page: Page, testId: string, value: number): Promise<void> {
  const loc = page.getByTestId(testId);
  await loc.evaluate((el, v) => {
    const input = el as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, String(v));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

export async function nextFrame(page: Page, times = 2): Promise<void> {
  for (let i = 0; i < times; i++) {
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  }
}

export interface CanvasStats {
  w: number;
  h: number;
  nonBlank: number;
  distinct: number;
  hash: number;
  samples: number;
}

/** Samples the canvas bitmap through getImageData (works for same-origin canvas content only). */
export async function canvasStats(page: Page, testId: string): Promise<CanvasStats> {
  return page.getByTestId(testId).evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx || c.width === 0 || c.height === 0) {
      return { w: c.width, h: c.height, nonBlank: 0, distinct: 0, hash: 0, samples: 0 };
    }
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const total = c.width * c.height;
    const step = Math.max(1, Math.floor(total / 30000));
    let nonBlank = 0;
    let hash = 2166136261;
    let samples = 0;
    const seen = new Set<number>();
    for (let p = 0; p < total; p += step) {
      const i = p * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a > 0) nonBlank++;
      seen.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
      hash ^= r + (g << 8) + (b << 16) + (a << 24);
      hash = Math.imul(hash, 16777619);
      samples++;
    }
    return { w: c.width, h: c.height, nonBlank, distinct: seen.size, hash: hash >>> 0, samples };
  });
}

/**
 * Waits until the canvas has painted something: either more than one colour, or a fully opaque
 * solid colour (a template at t=0 whose content has not entered yet still has its background).
 * A pristine transparent canvas (nonBlank = 0) does not qualify.
 */
export async function waitForPaintedCanvas(page: Page, testId: string): Promise<CanvasStats> {
  let last: CanvasStats = { w: 0, h: 0, nonBlank: 0, distinct: 0, hash: 0, samples: 0 };
  await expect
    .poll(
      async () => {
        last = await canvasStats(page, testId);
        const solidPainted = last.samples > 0 && last.nonBlank === last.samples;
        return last.distinct > 1 || solidPainted ? 1 : 0;
      },
      { timeout: 20_000, intervals: [100, 150, 250, 400] },
    )
    .toBe(1);
  return last;
}

export interface PngStats {
  width: number;
  height: number;
  bytes: number;
  alphaZero: number;
  alphaPartial: number;
  alphaOpaque: number;
  minAlpha: number;
  maxAlpha: number;
  distinctColors: number;
  transparentRatio: number;
  opaqueRatio: number;
}

export function parsePng(buffer: Buffer): PngImage {
  return PNG.sync.read(buffer);
}

export function pngStats(buffer: Buffer, sampleStep = 1): PngStats {
  const png = PNG.sync.read(buffer);
  const total = png.width * png.height;
  const step = Math.max(1, Math.floor(total / 250_000)) * Math.max(1, sampleStep);
  let alphaZero = 0;
  let alphaPartial = 0;
  let alphaOpaque = 0;
  let minAlpha = 255;
  let maxAlpha = 0;
  let sampled = 0;
  const colors = new Set<number>();
  for (let p = 0; p < total; p += step) {
    const i = p * 4;
    const a = png.data[i + 3];
    if (a === 0) alphaZero++;
    else if (a === 255) alphaOpaque++;
    else alphaPartial++;
    if (a < minAlpha) minAlpha = a;
    if (a > maxAlpha) maxAlpha = a;
    colors.add(((png.data[i] >> 4) << 8) | ((png.data[i + 1] >> 4) << 4) | (png.data[i + 2] >> 4));
    sampled++;
  }
  return {
    width: png.width,
    height: png.height,
    bytes: buffer.length,
    alphaZero,
    alphaPartial,
    alphaOpaque,
    minAlpha,
    maxAlpha,
    distinctColors: colors.size,
    transparentRatio: sampled > 0 ? alphaZero / sampled : 0,
    opaqueRatio: sampled > 0 ? alphaOpaque / sampled : 0,
  };
}

/** Reads a named pixel as RGBA from a decoded PNG. */
export function pixelAt(png: PngImage, x: number, y: number): [number, number, number, number] {
  const i = (y * png.width + x) * 4;
  return [png.data[i], png.data[i + 1], png.data[i + 2], png.data[i + 3]];
}

/** Alpha statistics of a canvas that shows a decoded frame (e.g. export-probe-canvas). */
export async function probeCanvasAlpha(page: Page, testId = "export-probe-canvas"): Promise<{
  w: number;
  h: number;
  alphaZero: number;
  alphaOpaque: number;
  minAlpha: number;
  maxAlpha: number;
  distinct: number;
}> {
  return page.getByTestId(testId).evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx || c.width === 0 || c.height === 0) return { w: c.width, h: c.height, alphaZero: 0, alphaOpaque: 0, minAlpha: 255, maxAlpha: 0, distinct: 0 };
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let alphaZero = 0;
    let alphaOpaque = 0;
    let minAlpha = 255;
    let maxAlpha = 0;
    const colors = new Set<number>();
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a === 0) alphaZero++;
      if (a === 255) alphaOpaque++;
      if (a < minAlpha) minAlpha = a;
      if (a > maxAlpha) maxAlpha = a;
      colors.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
    }
    return { w: c.width, h: c.height, alphaZero, alphaOpaque, minAlpha, maxAlpha, distinct: colors.size };
  });
}

/** Clicks Export & unduh, saves the download to disk (if savePath given) and waits for the success state. */
export async function runDialogExport(
  page: Page,
  optionId: string,
  savePath?: string,
  timeout = 120_000,
): Promise<{ fileName: string; buffer: Buffer; downloadPath: string }> {
  await page.getByTestId(`export-option-${optionId}`).click();
  const downloadPromise = page.waitForEvent("download", { timeout });
  await page.getByTestId("export-start").click();
  const download = await downloadPromise;
  const fileName = download.suggestedFilename();
  const downloadPath = await download.path();
  const buffer = readFileSync(downloadPath);
  if (savePath) {
    ensureDir(dirname(savePath));
    writeFileSync(savePath, buffer);
  }
  await page.getByTestId("export-done").waitFor({ timeout: 30_000 });
  return { fileName, buffer, downloadPath };
}

export async function closeExportDialog(page: Page): Promise<void> {
  const close = page.getByTestId("export-close");
  if (await close.isVisible().catch(() => false)) {
    await close.click();
  } else {
    await page.getByRole("button", { name: "Tutup" }).last().click();
  }
  await expect(page.getByTestId("export-dialog")).toHaveCount(0);
}

export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

export interface FfprobeStream {
  codec_name?: string;
  codec_type?: string;
  width?: number;
  height?: number;
  sample_rate?: string;
  channels?: number;
  pix_fmt?: string;
  tags?: { alpha_mode?: string };
}

export interface FfprobeResult {
  streams: FfprobeStream[];
  format: { duration?: string; size?: string; format_name?: string };
}

/** Runs ffprobe when it is available on PATH; returns null when ffmpeg/ffprobe is not installed. */
export function ffprobeJson(file: string): FfprobeResult | null {
  const res = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_format", "-show_streams", "-show_entries", "stream_tags=alpha_mode", "-of", "json", file],
    { encoding: "utf8" },
  );
  if (res.error || res.status !== 0 || !res.stdout) return null;
  try {
    return JSON.parse(res.stdout) as FfprobeResult;
  } catch {
    return null;
  }
}

/** Decodes one frame of a WebM (libvpx-vp9 keeps alpha) to PNG bytes; null when ffmpeg is unavailable. */
export function decodeWebmFrame(webmPath: string, frameIndex: number, pngPath: string): Buffer | null {
  const res = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-c:v",
      "libvpx-vp9",
      "-i",
      webmPath,
      "-vf",
      `select=eq(n\\,${frameIndex})`,
      "-frames:v",
      "1",
      pngPath,
    ],
    { encoding: "utf8" },
  );
  if (res.error || res.status !== 0) return null;
  try {
    return readFileSync(pngPath);
  } catch {
    return null;
  }
}

export function parseClockSeconds(text: string): number {
  const m = text.match(/(\d+):(\d+(?:\.\d+)?)/);
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}
