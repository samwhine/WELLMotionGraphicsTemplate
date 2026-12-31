import { expect, test, type Page } from "@playwright/test";
import { unzipSync } from "fflate";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";
import { RATIOS } from "../../src/engine/types";
import {
  EXPORT_DIR,
  closeExportDialog,
  collectPageErrors,
  decodeWebmFrame,
  ensureDir,
  ffprobeJson,
  parsePng,
  pixelAt,
  pngStats,
  probeCanvasAlpha,
  runDialogExport,
  setRange,
  waitForPaintedCanvas,
} from "./helpers";

ensureDir(EXPORT_DIR);

async function openExport(page: Page): Promise<void> {
  await page.getByTestId("export-open").click();
  await expect(page.getByTestId("export-dialog")).toBeVisible({ timeout: 30_000 });
}

test.describe("Export file nyata", () => {
  test("template biasa: ZIP PNG transparan, WebM VP9 alpha, MP4 H.264, JPG, unduh ulang", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = collectPageErrors(page);
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");

    // Durasi pendek agar semua export cepat (0.6 dtk = 18 frame @30fps).
    await setRange(page, "field-duration", 0.6);
    await expect(page.getByTestId("field-duration-value")).toHaveText("0.6");
    // Matikan animasi masuk/keluar agar frame tengah sepenuhnya opaque (menguji transparansi latar, bukan fade).
    await page.getByTestId("field-enter").selectOption("none");
    await page.getByTestId("field-exit").selectOption("none");
    await expect(page.getByTestId("field-enter")).toHaveValue("none");
    await expect(page.getByTestId("field-exit")).toHaveValue("none");

    // ---------- 1) ZIP PNG sequence transparan ----------
    await openExport(page);
    const optionIds = await page.locator('[data-testid^="export-option-"]').evaluateAll((els) =>
      els.map((e) => (e.getAttribute("data-testid") ?? "").replace("export-option-", "")),
    );
    expect(optionIds).toEqual(["mp4", "webm-alpha", "zip-png", "png", "jpg"]);
    const zipPng = await runDialogExport(page, "zip-png", join(EXPORT_DIR, "well-lower-third.zip"));
    expect(zipPng.fileName).toBe("well-lower-third.zip");
    expect(await page.getByTestId("export-file-name").textContent()).toBe("well-lower-third.zip");
    await expect(page.getByTestId("export-probe-duration")).toHaveCount(0); // still/sequence tidak menampilkan probe video

    const zipPngBytes = new Uint8Array(readFileSync(join(EXPORT_DIR, "well-lower-third.zip")));
    const pngEntries = unzipSync(zipPngBytes);
    const pngNames = Object.keys(pngEntries).sort();
    expect(pngNames).toHaveLength(18);
    expect(pngNames[0]).toBe("frame_01.png");
    expect(pngNames[17]).toBe("frame_18.png");
    const midPng = parsePng(Buffer.from(pngEntries["frame_09.png"]));
    expect(midPng.width).toBe(1920);
    expect(midPng.height).toBe(1080);
    const midStats = pngStats(Buffer.from(pngEntries["frame_09.png"]));
    expect(midStats.minAlpha).toBe(0);
    expect(midStats.maxAlpha).toBe(255);
    expect(midStats.alphaZero).toBeGreaterThan(0);
    expect(midStats.alphaOpaque).toBeGreaterThan(0);
    // Pojok kiri-atas & kanan-bawah kosong → benar-benar transparan (bukan hitam/putih).
    expect(pixelAt(midPng, 0, 0)[3]).toBe(0);
    expect(pixelAt(midPng, 1919, 1079)[3]).toBe(0);

    // Unduh ulang menghasilkan file yang sama.
    const againP = page.waitForEvent("download");
    await page.getByTestId("export-download-again").click();
    const again = await againP;
    expect(again.suggestedFilename()).toBe("well-lower-third.zip");
    expect(readFileSync(await again.path()).equals(readFileSync(join(EXPORT_DIR, "well-lower-third.zip")))).toBe(true);
    await closeExportDialog(page);

    // ---------- 2) WebM VP9 + alpha ----------
    await openExport(page);
    const webmPath = join(EXPORT_DIR, "well-lower-third.webm");
    const webm = await runDialogExport(page, "webm-alpha", webmPath, 180_000);
    expect(webm.fileName).toBe("well-lower-third.webm");
    await expect(page.getByTestId("export-file-name")).toHaveText("well-lower-third.webm");
    await expect(page.getByTestId("export-probe-duration")).toContainText(/0[.,]6/);
    await expect(page.getByTestId("export-probe-video")).toContainText("1920×1080");
    await expect(page.getByTestId("export-probe-video")).toContainText(/vp9/i);
    await expect(page.getByTestId("export-probe-audio")).toHaveText("tanpa audio");
    // Frame hasil decode di browser: piksel kosong transparan.
    const browserAlpha = await probeCanvasAlpha(page);
    expect(browserAlpha.w).toBeGreaterThan(0);
    expect(browserAlpha.h).toBeGreaterThan(0);
    expect(browserAlpha.minAlpha).toBe(0);
    expect(browserAlpha.alphaZero).toBeGreaterThan(0);
    expect(browserAlpha.alphaOpaque).toBeGreaterThan(0);
    expect(browserAlpha.distinct).toBeGreaterThan(3);
    await closeExportDialog(page);

    // Verifikasi independen dengan ffprobe/ffmpeg (bila tersedia di PATH).
    const webmProbe = ffprobeJson(webmPath);
    expect(webmProbe, "ffprobe tidak tersedia — verifikasi WebM alpha dengan ffmpeg dilewati").not.toBeNull();
    const vStream = webmProbe!.streams.find((s) => s.codec_type === "video");
    expect(vStream?.codec_name).toBe("vp9");
    expect(vStream?.width).toBe(1920);
    expect(vStream?.height).toBe(1080);
    expect(vStream?.tags?.alpha_mode).toBe("1");
    const webmFramePath = join(EXPORT_DIR, "well-lower-third-webm-frame.png");
    const decoded = decodeWebmFrame(webmPath, 10, webmFramePath);
    expect(decoded, "ffmpeg tidak tersedia").not.toBeNull();
    const decodedPng = PNG.sync.read(decoded!);
    expect(decodedPng.width).toBe(1920);
    expect(decodedPng.height).toBe(1080);
    const decodedStats = pngStats(decoded!);
    expect(decodedStats.minAlpha).toBe(0);
    expect(decodedStats.maxAlpha).toBe(255);
    expect(decodedStats.alphaZero).toBeGreaterThan(1000);
    expect(decodedStats.alphaOpaque).toBeGreaterThan(100);
    // Alpha VP9 bersifat lossy: pojok kosong bisa bernilai 1–3, bukan nol persis.
    expect(pixelAt(decodedPng, 0, 0)[3]).toBeLessThanOrEqual(8);
    expect(pixelAt(decodedPng, 1919, 1079)[3]).toBeLessThanOrEqual(8);

    // ---------- 3) MP4 H.264 ----------
    await openExport(page);
    const mp4Path = join(EXPORT_DIR, "well-lower-third.mp4");
    const mp4 = await runDialogExport(page, "mp4", mp4Path, 180_000);
    expect(mp4.fileName).toBe("well-lower-third.mp4");
    await expect(page.getByTestId("export-probe-duration")).toContainText(/0[.,]6/);
    await expect(page.getByTestId("export-probe-video")).toContainText("1920×1080");
    await expect(page.getByTestId("export-probe-video")).toContainText(/avc/i);
    await expect(page.getByTestId("export-probe-audio")).toHaveText("tanpa audio");
    const mp4ProbeCanvas = await probeCanvasAlpha(page);
    expect(mp4ProbeCanvas.alphaOpaque).toBe(mp4ProbeCanvas.w * mp4ProbeCanvas.h); // background solid
    expect(mp4ProbeCanvas.distinct).toBeGreaterThan(3);
    await closeExportDialog(page);

    const mp4Probe = ffprobeJson(mp4Path);
    expect(mp4Probe).not.toBeNull();
    const mStream = mp4Probe!.streams.find((s) => s.codec_type === "video");
    expect(mStream?.codec_name).toBe("h264");
    expect(mStream?.width).toBe(1920);
    expect(mStream?.height).toBe(1080);
    expect(mp4Probe!.streams.some((s) => s.codec_type === "audio")).toBe(false);
    const mp4Dur = Number(mp4Probe!.format.duration);
    expect(mp4Dur).toBeGreaterThan(0.4);
    expect(mp4Dur).toBeLessThan(0.95);

    // ---------- 4) JPG still ----------
    await openExport(page);
    const jpgPath = join(EXPORT_DIR, "well-lower-third.jpg");
    const jpg = await runDialogExport(page, "jpg", jpgPath);
    expect(jpg.fileName).toBe("well-lower-third.jpg");
    expect(jpg.buffer[0]).toBe(0xff);
    expect(jpg.buffer[1]).toBe(0xd8);
    const jpgProbe = ffprobeJson(jpgPath);
    expect(jpgProbe).not.toBeNull();
    const jStream = jpgProbe!.streams.find((s) => s.codec_type === "video");
    expect(jStream?.width).toBe(1920);
    expect(jStream?.height).toBe(1080);
    await closeExportDialog(page);

    expect(errors).toEqual([]);
  });

  test("batalkan export di tengah jalan: tidak ada file terunduh, status kembali siap", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectPageErrors(page);
    const downloads: string[] = [];
    page.on("download", (d) => downloads.push(d.suggestedFilename()));
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");
    await setRange(page, "field-duration", 8);
    await openExport(page);
    await page.getByTestId("export-option-zip-png").click();
    await page.getByTestId("export-start").click();
    await expect(page.getByTestId("export-progress")).toBeVisible();
    await page.getByTestId("export-cancel").click();
    await expect(page.getByTestId("export-message")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("export-message")).toContainText(/dibatalkan/i);
    await expect(page.getByTestId("export-progress")).toHaveCount(0);
    await expect(page.getByTestId("export-start")).toBeEnabled();
    await expect(page.getByTestId("export-option-zip-png")).toBeEnabled();
    await page.waitForTimeout(600);
    expect(downloads).toEqual([]);
    await closeExportDialog(page);
    expect(errors).toEqual([]);
  });

  test("template feed carousel: hanya opsi gambar, ZIP PNG & JPG berisi semua slide, still slide aktif", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = collectPageErrors(page);
    await page.goto("/template/carousel-feed/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "carousel-feed");
    await waitForPaintedCanvas(page, "stage-canvas");
    await expect(page.getByTestId("feed-playback-note")).toContainText("Slide 1 dari 4");
    await expect(page.getByTestId("time-slider")).toHaveCount(0);

    const feedDims = RATIOS["4:5"];
    expect(feedDims).toBeDefined();

    await openExport(page);
    const optionIds = await page.locator('[data-testid^="export-option-"]').evaluateAll((els) =>
      els.map((e) => (e.getAttribute("data-testid") ?? "").replace("export-option-", "")),
    );
    expect(optionIds).toEqual(["zip-png", "zip-jpg", "png", "jpg"]);
    await expect(page.getByTestId("export-option-zip-png")).toHaveAttribute("aria-checked", "true");

    // ZIP PNG: 4 slide.
    const zipPng = await runDialogExport(page, "zip-png", join(EXPORT_DIR, "feed-png.zip"));
    expect(zipPng.fileName).toBe("well-carousel-feed-feed-png.zip");
    const pngEntries = unzipSync(new Uint8Array(zipPng.buffer));
    const pngNames = Object.keys(pngEntries).sort();
    expect(pngNames).toEqual(["slide_01.png", "slide_02.png", "slide_03.png", "slide_04.png"]);
    const slideBuffers: Buffer[] = [];
    for (const name of pngNames) {
      const buf = Buffer.from(pngEntries[name]);
      slideBuffers.push(buf);
      const stats = pngStats(buf, 2);
      expect(stats.width).toBe(feedDims.w);
      expect(stats.height).toBe(feedDims.h);
      expect(stats.distinctColors).toBeGreaterThan(5);
      expect(stats.bytes).toBeGreaterThan(5000);
      // PNG slide aktif tetap dengan background (opaque), bukan transparan.
      expect(stats.alphaOpaque).toBeGreaterThan(0);
    }
    // Slide satu sama lain berbeda.
    for (let i = 1; i < slideBuffers.length; i++) {
      expect(slideBuffers[i].equals(slideBuffers[0])).toBe(false);
    }
    await closeExportDialog(page);

    // ZIP JPG: 4 slide.
    await openExport(page);
    const zipJpg = await runDialogExport(page, "zip-jpg", join(EXPORT_DIR, "feed-jpg.zip"));
    expect(zipJpg.fileName).toBe("well-carousel-feed-feed-jpg.zip");
    const jpgEntries = unzipSync(new Uint8Array(zipJpg.buffer));
    const jpgNames = Object.keys(jpgEntries).sort();
    expect(jpgNames).toEqual(["slide_01.jpg", "slide_02.jpg", "slide_03.jpg", "slide_04.jpg"]);
    for (const name of jpgNames) {
      const buf = Buffer.from(jpgEntries[name]);
      expect(buf[0]).toBe(0xff);
      expect(buf[1]).toBe(0xd8);
      expect(buf.length).toBeGreaterThan(2000);
    }
    ensureDir(EXPORT_DIR);
    const slide2Jpg = join(EXPORT_DIR, "feed-slide-02.jpg");
    writeFileSync(slide2Jpg, Buffer.from(jpgEntries["slide_02.jpg"]));
    const jpgProbe = ffprobeJson(slide2Jpg);
    expect(jpgProbe).not.toBeNull();
    const js = jpgProbe!.streams.find((s) => s.codec_type === "video");
    expect(js?.width).toBe(feedDims.w);
    expect(js?.height).toBe(feedDims.h);
    expect(js?.codec_name).toBe("mjpeg");
    await closeExportDialog(page);

    // Still slide aktif (slide 2) PNG & JPG.
    await setRange(page, "field-activeSlide", 1);
    await expect(page.getByTestId("feed-playback-note")).toContainText("Slide 2 dari 4");
    await openExport(page);
    const stillPng = await runDialogExport(page, "png", join(EXPORT_DIR, "well-carousel-feed-slide-02.png"));
    expect(stillPng.fileName).toBe("well-carousel-feed-slide-02.png");
    const stillStats = pngStats(stillPng.buffer, 2);
    expect(stillStats.width).toBe(feedDims.w);
    expect(stillStats.height).toBe(feedDims.h);
    expect(stillStats.distinctColors).toBeGreaterThan(5);
    await closeExportDialog(page);

    await openExport(page);
    const stillJpg = await runDialogExport(page, "jpg", join(EXPORT_DIR, "well-carousel-feed-slide-02.jpg"));
    expect(stillJpg.fileName).toBe("well-carousel-feed-slide-02.jpg");
    expect(stillJpg.buffer[0]).toBe(0xff);
    expect(stillJpg.buffer[1]).toBe(0xd8);
    await closeExportDialog(page);

    expect(errors).toEqual([]);
  });

  test("durasi export template dibatasi 60 dtk pada rencana export (slider maksimum 20 dtk)", async ({ page }) => {
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");
    await setRange(page, "field-duration", 20);
    await expect(page.getByTestId("field-duration-value")).toHaveText("20.0");
    await openExport(page);
    await expect(page.getByTestId("export-option-mp4")).toContainText("20 dtk");
    await closeExportDialog(page);
  });
});
