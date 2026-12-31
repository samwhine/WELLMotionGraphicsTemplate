import { expect, test, type Locator, type Page } from "@playwright/test";
import { unzipSync } from "fflate";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FIXTURES_DIR,
  STUDIO_DIR,
  closeExportDialog,
  collectPageErrors,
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

ensureDir(STUDIO_DIR);

const VIDEO_FIXTURE = join(FIXTURES_DIR, "sample-video.mp4");
const AUDIO_FIXTURE = join(FIXTURES_DIR, "sample-audio.wav");

function clipByKind(page: Page, kind: string): Locator {
  return page.locator(`[data-testid="studio-clip"][data-kind="${kind}"]`);
}

// Klip teks/template bisa menutupi klip video di track yang sama; klik ujung kanan klip video yang terbuka.
async function clickClipRight(loc: Locator): Promise<void> {
  const box = await loc.boundingBox();
  if (!box) throw new Error("Klip tidak terlihat");
  await loc.click({ position: { x: box.width - 6, y: box.height / 2 } });
}

async function clipDurations(page: Page, kind: string): Promise<number[]> {
  const raw = await clipByKind(page, kind).evaluateAll((els) => els.map((e) => e.getAttribute("data-duration") ?? "0"));
  return raw.map((v) => Number(v));
}

async function fillNumber(page: Page, testId: string, value: string): Promise<void> {
  const loc = page.getByTestId(testId);
  await loc.fill(value);
  await loc.blur();
}

async function openExport(page: Page): Promise<void> {
  await page.getByTestId("studio-export-open").click();
  await expect(page.getByTestId("export-dialog")).toBeVisible({ timeout: 30_000 });
}

async function importViaLibrary(page: Page, file: string): Promise<void> {
  await page.getByTestId("studio-tab-library").click();
  await page.getByTestId("studio-lib-media").click();
  await page.getByTestId("studio-import-input").setInputFiles(file);
}

test.describe("Studio timeline", () => {
  test("alur lengkap: impor video+audio, template, teks, transform+keyframe, timeline, export MP4 ber-audio & ZIP PNG transparan", async ({
    page,
  }) => {
    test.setTimeout(480_000);
    const errors = collectPageErrors(page);
    await page.goto("/studio");
    await expect(page.getByTestId("studio-view")).toBeVisible({ timeout: 30_000 });
    // Branding: wordmark WELL tampil di header Studio.
    const studioLogo = page.getByTestId("studio-logo");
    await expect(studioLogo).toBeVisible();
    await expect
      .poll(async () => studioLogo.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(0);

    // ---------- proyek kosong ----------
    await expect(page.getByTestId("studio-name")).toHaveValue("Studio Project");
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(0);
    await expect(page.getByTestId("timeline-duration")).toContainText("0:00.0");
    await expect(page.getByTestId("timeline-duration")).toContainText("0 clips");

    // Export tanpa klip → toast error, dialog tidak terbuka.
    await page.getByTestId("studio-export-open").click();
    await expect(page.getByTestId("toast").last()).toContainText(/timeline is still empty/i);
    await expect(page.getByTestId("export-dialog")).toHaveCount(0);

    await page.getByTestId("studio-name").fill("Demo E2E");

    // ---------- impor video ----------
    await importViaLibrary(page, VIDEO_FIXTURE);
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "video", { timeout: 30_000 });
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(1);
    await expect(clipByKind(page, "video")).toHaveAttribute("data-start", "0.000");
    const videoDur = (await clipDurations(page, "video"))[0];
    expect(videoDur).toBeGreaterThan(2.9);
    expect(videoDur).toBeLessThan(3.1);
    await expect(page.getByTestId("timeline-duration")).toContainText("0:03.0");

    // Bin media berisi aset (tab Media di Library).
    await page.getByTestId("studio-tab-library").click();
    await page.getByTestId("studio-lib-media").click();
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="media-item-"]').first()).toContainText("sample-video.mp4");

    // File tidak didukung → pesan error impor.
    await page.getByTestId("studio-import-input").setInputFiles(join(FIXTURES_DIR, "invalid.txt"));
    await expect(page.getByTestId("studio-import-error")).toBeVisible();
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(1);

    // ---------- impor audio ----------
    await importViaLibrary(page, AUDIO_FIXTURE);
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "audio", { timeout: 30_000 });
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(2);
    const audioDur = (await clipDurations(page, "audio"))[0];
    expect(audioDur).toBeGreaterThan(1.9);
    expect(audioDur).toBeLessThan(2.1);
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(0); // panel inspector aktif, library tidak tampil
    await page.getByTestId("studio-tab-library").click();
    await page.getByTestId("studio-lib-media").click();
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(2);

    // ---------- tambah template ----------
    await page.getByTestId("studio-lib-templates").click();
    await page.getByTestId("studio-template-lower-third").scrollIntoViewIfNeeded();
    await page.getByTestId("studio-template-lower-third").click();
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "template");
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(3);
    const tplDur0 = (await clipDurations(page, "template"))[0];
    expect(tplDur0).toBeGreaterThan(3.5);
    // Perpendek klip template → total timeline ikut menyesuaikan.
    await fillNumber(page, "insp-duration", "1.5");
    await expect.poll(async () => (await clipDurations(page, "template"))[0]).toBeCloseTo(1.5, 2);

    // ---------- tambah teks ----------
    await page.getByTestId("studio-tab-library").click();
    await page.getByTestId("studio-lib-text").click();
    await page.getByTestId("studio-add-text").click();
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "text");
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(4);
    await page.getByTestId("insp-text").fill("Halo Studio dari WELL");
    await setRange(page, "insp-fontSize", 110);
    await page.getByTestId("insp-weight").selectOption("800");
    await page.getByTestId("insp-textbg").fill("#0a84ff");
    await expect(page.getByTestId("insp-textbg")).toHaveValue("#0a84ff");
    await page.getByTestId("insp-textbg-clear").click();
    await expect(page.getByTestId("insp-textbg")).toHaveValue("");
    await fillNumber(page, "insp-duration", "2");
    await expect.poll(async () => (await clipDurations(page, "text"))[0]).toBeCloseTo(2, 2);
    await expect(page.getByTestId("insp-time-info")).toContainText("0:00.0 – 0:02.0");

    // ---------- pilih video, ubah transform + keyframe ----------
    await clickClipRight(clipByKind(page, "video").first());
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "video");
    await page.getByTestId("insp-name").fill("Video Utama");
    await expect(clipByKind(page, "video")).toContainText("Video Utama");
    await fillNumber(page, "insp-x", "240");
    await expect(page.getByTestId("insp-x")).toHaveValue("240");
    await fillNumber(page, "insp-y", "-100");
    await expect(page.getByTestId("insp-y")).toHaveValue("-100");
    await setRange(page, "insp-scale", 1.2);
    await expect(page.getByTestId("insp-scale")).toHaveValue("1.2");
    await setRange(page, "insp-rotation", 15);
    await expect(page.getByTestId("insp-rotation")).toHaveValue("15");
    await setRange(page, "insp-opacity", 0.9);
    await expect(page.getByTestId("insp-opacity")).toHaveValue("0.9");

    // Keyframe pertama di playhead 0.
    await page.getByTestId("studio-restart").click();
    await page.getByTestId("insp-add-keyframe").click();
    await expect(page.getByTestId("kf-row-0")).toBeVisible();
    await expect(page.getByTestId("kf-row-0")).toContainText("x 240");
    await expect(page.getByTestId("kf-row-0")).toContainText("y -100");
    await expect(page.locator('[data-testid^="kf-row-"]')).toHaveCount(1);

    // Pindah playhead ke 1.0 dtk lalu ubah x → keyframe kedua otomatis.
    await setRange(page, "studio-scrub", 1.0);
    await expect(page.getByTestId("studio-time")).toContainText("0:01.0");
    await expect(page.getByTestId("insp-time-info")).toContainText("0:00.0 – 0:03.0");
    await fillNumber(page, "insp-x", "-240");
    await expect(page.locator('[data-testid^="kf-row-"]')).toHaveCount(2);
    await expect(page.getByTestId("kf-row-1")).toContainText("x -240");
    await expect(page.getByTestId("kf-row-1")).toContainText("1.00s");
    // Tambah keyframe di waktu yang sama tidak menggandakan.
    await page.getByTestId("insp-add-keyframe").click();
    await expect(page.locator('[data-testid^="kf-row-"]')).toHaveCount(2);
    // Easing per keyframe.
    await page.getByTestId("insp-kf-easing-0").selectOption("ease-out");
    await expect(page.getByTestId("insp-kf-easing-0")).toHaveValue("ease-out");
    // Hapus keyframe lalu undo.
    await page.getByTestId("insp-kf-remove-1").click();
    await expect(page.locator('[data-testid^="kf-row-"]')).toHaveCount(1);
    await page.getByTestId("studio-undo").click();
    await expect(page.locator('[data-testid^="kf-row-"]')).toHaveCount(2);

    // Transisi masuk/keluar, easing, spring.
    await page.getByTestId("insp-enter").selectOption("slide-up");
    await page.getByTestId("insp-exit").selectOption("slide-down");
    await expect(page.getByTestId("insp-enter")).toHaveValue("slide-up");
    await expect(page.getByTestId("insp-exit")).toHaveValue("slide-down");
    await setRange(page, "insp-enterDur", 0.5);
    await setRange(page, "insp-exitDur", 0.4);
    await expect(page.getByTestId("insp-enterDur")).toHaveValue("0.5");
    await expect(page.getByTestId("insp-exitDur")).toHaveValue("0.4");
    await page.getByTestId("insp-easing").selectOption("ease-out");
    await page.getByTestId("insp-spring").selectOption("memantul");
    await expect(page.getByTestId("insp-spring")).toHaveValue("memantul");

    // Effect klip.
    await page.getByTestId("insp-effect-glass").click();
    await page.getByTestId("insp-effect-glow").click();
    await expect(page.getByTestId("insp-effect-glass")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("insp-effect-glow")).toHaveAttribute("aria-pressed", "true");

    // Audio klip video: mute toggle + volume.
    await expect(page.getByTestId("insp-mute")).toHaveAttribute("aria-checked", "false");
    await page.getByTestId("insp-mute").click();
    await expect(page.getByTestId("insp-mute")).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("insp-mute").click();
    await expect(page.getByTestId("insp-mute")).toHaveAttribute("aria-checked", "false");
    await setRange(page, "insp-volume", 0.6);
    await expect(page.getByTestId("insp-volume")).toHaveValue("0.6");
    await setRange(page, "insp-volume", 1);

    // ---------- operasi timeline ----------
    // Split di 1.5 dtk → dua klip video.
    await setRange(page, "studio-scrub", 1.5);
    await page.getByTestId("timeline-split").click();
    await expect(clipByKind(page, "video")).toHaveCount(2);
    const splitDurs = await clipDurations(page, "video");
    expect(splitDurs[0]).toBeCloseTo(1.5, 1);
    expect(splitDurs[1]).toBeCloseTo(1.5, 1);
    await expect(page.getByTestId("timeline-duration")).toContainText("0:03.0");

    // Undo / redo split.
    await page.getByTestId("studio-undo").click();
    await expect(clipByKind(page, "video")).toHaveCount(1);
    await expect(page.getByTestId("studio-redo")).toBeEnabled();
    await page.getByTestId("studio-redo").click();
    await expect(clipByKind(page, "video")).toHaveCount(2);
    await page.getByTestId("studio-undo").click();
    await expect(clipByKind(page, "video")).toHaveCount(1);
    expect((await clipDurations(page, "video"))[0]).toBeCloseTo(videoDur, 1);

    // Duplikat lalu hapus.
    await clickClipRight(clipByKind(page, "video").first());
    await page.getByTestId("timeline-duplicate").click();
    await expect(clipByKind(page, "video")).toHaveCount(2);
    await page.getByTestId("timeline-delete").click();
    await expect(clipByKind(page, "video")).toHaveCount(1);
    await expect(page.getByTestId("timeline-duration")).toContainText("0:03.0");

    // Trim tepi kanan klip video dengan drag mouse (snap dimatikan agar deterministik).
    const snapBtn = page.getByTestId("timeline-snap");
    if ((await snapBtn.getAttribute("aria-pressed")) === "true") await snapBtn.click();
    await expect(snapBtn).toHaveAttribute("aria-pressed", "false");
    const pxPerSec = Number(await page.getByTestId("timeline-zoom").inputValue());
    expect(pxPerSec).toBeGreaterThan(10);
    const trimHandle = page.locator('[data-testid="studio-clip"][data-kind="video"] [data-testid="clip-trim-end"]').first();
    const box = await trimHandle.boundingBox();
    expect(box).not.toBeNull();
    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX - pxPerSec * 0.5, startY, { steps: 8 });
    await page.mouse.up();
    await expect
      .poll(async () => (await clipDurations(page, "video"))[0], { timeout: 5_000 })
      .toBeGreaterThan(2.2);
    const trimmed = (await clipDurations(page, "video"))[0];
    expect(trimmed).toBeLessThan(2.8);
    expect(trimmed).toBeGreaterThan(2.1);
    await page.getByTestId("studio-undo").click();
    await expect.poll(async () => (await clipDurations(page, "video"))[0]).toBeCloseTo(videoDur, 1);
    await snapBtn.click();
    await expect(snapBtn).toHaveAttribute("aria-pressed", "true");

    // Snap & zoom.
    await setRange(page, "timeline-zoom", 120);
    await expect(page.getByTestId("timeline-zoom")).toHaveValue("120");
    await setRange(page, "timeline-zoom", 80);
    await expect(page.getByTestId("timeline-zoom")).toHaveValue("80");

    // Track: tambah track kosong lalu hapus lagi.
    const trackCount = () => page.locator('[data-testid^="track-header-"]').count();
    const baseTracks = await trackCount();
    await page.getByTestId("timeline-add-visual").click();
    await expect.poll(trackCount).toBe(baseTracks + 1);
    await page.getByTestId("timeline-add-audio").click();
    await expect.poll(trackCount).toBe(baseTracks + 2);
    for (let n = 0; n < 2; n++) {
      const idx = await page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('[data-testid^="track-header-"]'));
        for (let i = 0; i < headers.length; i++) {
          const clips = document.querySelectorAll(`[data-testid="studio-clip"][data-track-index="${i}"]`).length;
          const rm = document.querySelector(`[data-testid="track-remove-${i}"]`) as HTMLButtonElement | null;
          if (clips === 0 && rm && !rm.disabled) return i;
        }
        return -1;
      });
      expect(idx).toBeGreaterThanOrEqual(0);
      await page.getByTestId(`track-remove-${idx}`).click();
    }
    await expect.poll(trackCount).toBe(baseTracks);

    // Lock / hide / mute track.
    const videoTrack = await clipByKind(page, "video").getAttribute("data-track-index");
    await clickClipRight(clipByKind(page, "video").first());
    await page.getByTestId(`track-lock-${videoTrack}`).click();
    await expect(page.getByTestId(`track-lock-${videoTrack}`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("studio-inspector")).toContainText("This track is locked");
    await page.getByTestId(`track-lock-${videoTrack}`).click();
    await expect(page.getByTestId("studio-inspector")).not.toContainText("This track is locked");

    await page.getByTestId(`track-hide-${videoTrack}`).click();
    await expect(page.getByTestId(`track-hide-${videoTrack}`)).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId(`track-hide-${videoTrack}`).click();
    await expect(page.getByTestId(`track-hide-${videoTrack}`)).toHaveAttribute("aria-pressed", "false");

    const audioTrack = await clipByKind(page, "audio").getAttribute("data-track-index");
    await page.getByTestId(`track-mute-${audioTrack}`).click();
    await expect(page.getByTestId(`track-mute-${audioTrack}`)).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId(`track-mute-${audioTrack}`).click();
    await expect(page.getByTestId(`track-mute-${audioTrack}`)).toHaveAttribute("aria-pressed", "false");

    // ---------- header proyek: rasio, fps, background ----------
    await page.getByTestId("studio-ratio").selectOption("9:16");
    await expect(page.getByTestId("studio-view")).toContainText("1080×1920");
    await page.getByTestId("studio-ratio").selectOption("16:9");
    await expect(page.getByTestId("studio-view")).toContainText("1920×1080");
    await page.getByTestId("studio-fps").selectOption("60");
    await expect(page.getByTestId("studio-view")).toContainText("60 fps");
    await page.getByTestId("studio-fps").selectOption("30");
    await expect(page.getByTestId("studio-view")).toContainText("30 fps");
    await page.getByTestId("studio-bg-color").fill("#123456");
    await expect(page.getByTestId("studio-bg-color")).toHaveValue("#123456");

    // ---------- playback ----------
    await page.getByTestId("studio-restart").click();
    await expect(page.getByTestId("studio-time")).toContainText("0:00.0");
    await page.getByTestId("studio-play-toggle").click();
    await expect.poll(async () => Number(await page.getByTestId("studio-scrub").inputValue()), { timeout: 6_000 }).toBeGreaterThan(0.25);
    await page.getByTestId("studio-play-toggle").click();
    const pausedAt = Number(await page.getByTestId("studio-scrub").inputValue());
    await page.waitForTimeout(250);
    expect(Number(await page.getByTestId("studio-scrub").inputValue())).toBeCloseTo(pausedAt, 1);
    await page.getByTestId("studio-restart").click();
    await expect(page.getByTestId("studio-time")).toContainText("0:00.0");

    // ---------- export MP4 (dengan audio mixdown) ----------
    await openExport(page);
    const optionIds = await page.locator('[data-testid^="export-option-"]').evaluateAll((els) =>
      els.map((e) => (e.getAttribute("data-testid") ?? "").replace("export-option-", "")),
    );
    expect(optionIds).toEqual(["mp4", "webm-alpha", "zip-png", "png", "jpg"]);
    await expect(page.getByTestId("export-dialog")).toContainText("with audio");
    await expect(page.getByTestId("export-option-mp4")).toHaveAttribute("aria-checked", "true");
    const mp4Path = join(STUDIO_DIR, "studio-demo-e2e.mp4");
    const mp4 = await runDialogExport(page, "mp4", mp4Path, 360_000);
    expect(mp4.fileName).toBe("studio-demo-e2e.mp4");
    await expect(page.getByTestId("export-file-name")).toHaveText("studio-demo-e2e.mp4");
    await expect(page.getByTestId("export-probe-duration")).toContainText(/3[.,]0/);
    await expect(page.getByTestId("export-probe-video")).toContainText("1920×1080");
    await expect(page.getByTestId("export-probe-video")).toContainText(/avc/i);
    const audioText = (await page.getByTestId("export-probe-audio").textContent()) ?? "";
    expect(audioText).toMatch(/aac/i);
    const peakMatch = audioText.match(/puncak\s+([0-9.]+)/);
    expect(peakMatch, `teks probe audio: ${audioText}`).not.toBeNull();
    expect(Number(peakMatch![1])).toBeGreaterThan(0.01);
    const probeFrame = await probeCanvasAlpha(page);
    expect(probeFrame.w).toBeGreaterThan(0);
    expect(probeFrame.alphaOpaque).toBe(probeFrame.w * probeFrame.h);
    expect(probeFrame.distinct).toBeGreaterThan(3);
    await closeExportDialog(page);

    const mp4Probe = ffprobeJson(mp4Path);
    expect(mp4Probe).not.toBeNull();
    const vStream = mp4Probe!.streams.find((s) => s.codec_type === "video");
    const aStream = mp4Probe!.streams.find((s) => s.codec_type === "audio");
    expect(vStream?.codec_name).toBe("h264");
    expect(vStream?.width).toBe(1920);
    expect(vStream?.height).toBe(1080);
    expect(aStream?.codec_name).toBe("aac");
    expect(Number(aStream?.sample_rate)).toBe(48000);
    expect(aStream?.channels).toBeGreaterThanOrEqual(1);
    const mp4Dur = Number(mp4Probe!.format.duration);
    expect(mp4Dur).toBeGreaterThan(2.7);
    expect(mp4Dur).toBeLessThan(3.4);

    // ---------- still PNG di dua posisi playhead: transform/keyframe mengubah hasil ----------
    await openExport(page);
    const still0 = await runDialogExport(page, "png", join(STUDIO_DIR, "studio-still-t0.png"));
    expect(still0.fileName).toBe("studio-demo-e2e.png");
    await closeExportDialog(page);
    await setRange(page, "studio-scrub", 1.0);
    await expect(page.getByTestId("studio-time")).toContainText("0:01.0");
    await openExport(page);
    const still1 = await runDialogExport(page, "png", join(STUDIO_DIR, "studio-still-t1.png"));
    await closeExportDialog(page);
    const p0 = parsePng(still0.buffer);
    const p1 = parsePng(still1.buffer);
    expect(p0.width).toBe(1920);
    expect(p0.height).toBe(1080);
    expect(p1.width).toBe(1920);
    expect(p1.height).toBe(1080);
    expect(still0.buffer.equals(still1.buffer)).toBe(false);
    let diffPixels = 0;
    for (let i = 0; i < p0.data.length; i += 4 * 17) {
      if (
        Math.abs(p0.data[i] - p1.data[i]) +
          Math.abs(p0.data[i + 1] - p1.data[i + 1]) +
          Math.abs(p0.data[i + 2] - p1.data[i + 2]) >
        24
      ) {
        diffPixels++;
      }
    }
    expect(diffPixels).toBeGreaterThan(200);

    // ---------- proyek baru: teks di background transparan → ZIP PNG transparan ----------
    await page.getByTestId("studio-new").click();
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(0);
    await expect(page.getByTestId("studio-name")).toHaveValue("Studio Project");
    await expect(page.getByTestId("timeline-duration")).toContainText("0:00.0");
    await page.getByTestId("studio-bg-toggle").click();
    await expect(page.getByTestId("studio-bg-toggle")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("studio-bg-color")).toBeDisabled();

    await page.getByTestId("studio-lib-text").click();
    await page.getByTestId("studio-add-text").click();
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "text");
    await page.getByTestId("insp-text").fill("Transparan");
    await page.getByTestId("insp-enter").selectOption("none");
    await page.getByTestId("insp-exit").selectOption("none");
    await fillNumber(page, "insp-duration", "0.5");
    await expect.poll(async () => (await clipDurations(page, "text"))[0]).toBeCloseTo(0.5, 2);
    await expect(page.getByTestId("timeline-duration")).toContainText("0:00.5");

    await openExport(page);
    const zip = await runDialogExport(page, "zip-png", join(STUDIO_DIR, "studio-transparan.zip"), 180_000);
    expect(zip.fileName).toBe("studio-studio-project.zip");
    const entries = unzipSync(new Uint8Array(zip.buffer));
    const names = Object.keys(entries).sort();
    expect(names).toHaveLength(15);
    expect(names[0]).toBe("frame_01.png");
    expect(names[14]).toBe("frame_15.png");
    const frameBuf = Buffer.from(entries["frame_08.png"]);
    const png = parsePng(frameBuf);
    expect(png.width).toBe(1920);
    expect(png.height).toBe(1080);
    const stats = pngStats(frameBuf, 2);
    expect(stats.minAlpha).toBe(0);
    expect(stats.maxAlpha).toBe(255);
    expect(stats.alphaZero).toBeGreaterThan(0);
    expect(stats.alphaOpaque).toBeGreaterThan(0);
    expect(pixelAt(png, 0, 0)[3]).toBe(0);
    expect(pixelAt(png, 1919, 1079)[3]).toBe(0);
    await expect(page.getByTestId("export-file-name")).toHaveText("studio-studio-project.zip");
    await closeExportDialog(page);

    // ---------- beforeunload: peringatan saat reload dengan proyek aktif ----------
    let dialogType = "";
    page.once("dialog", async (d) => {
      dialogType = d.type();
      await d.accept();
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(dialogType).toBe("beforeunload");
    await expect(page.getByTestId("studio-view")).toBeVisible({ timeout: 30_000 });

    expect(errors).toEqual([]);
  });

  test("studio: teks saja lalu ekspor still PNG & JPG (jalur non-video)", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectPageErrors(page);
    await page.goto("/studio");
    await expect(page.getByTestId("studio-view")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("studio-name").fill("Still Saja");
    await page.getByTestId("studio-lib-text").click();
    await page.getByTestId("studio-add-text").click();
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "text");
    await page.getByTestId("insp-text").fill("Frame Still Studio");
    await fillNumber(page, "insp-duration", "1");
    // Pindah playhead ke tengah klip agar animasi masuk teks sudah selesai.
    await setRange(page, "studio-scrub", 0.5);
    await expect(page.getByTestId("studio-time")).toContainText("0:00.5");

    await openExport(page);
    const still = await runDialogExport(page, "png", join(STUDIO_DIR, "studio-still-saja.png"));
    expect(still.fileName).toBe("studio-still-saja.png");
    const stats = pngStats(still.buffer, 2);
    expect(stats.width).toBe(1920);
    expect(stats.height).toBe(1080);
    expect(stats.alphaOpaque).toBeGreaterThan(0);
    expect(stats.distinctColors).toBeGreaterThan(3);
    await closeExportDialog(page);

    await openExport(page);
    const jpg = await runDialogExport(page, "jpg", join(STUDIO_DIR, "studio-still-saja.jpg"));
    expect(jpg.fileName).toBe("studio-still-saja.jpg");
    expect(jpg.buffer[0]).toBe(0xff);
    expect(jpg.buffer[1]).toBe(0xd8);
    expect(jpg.buffer.length).toBeGreaterThan(5000);
    await closeExportDialog(page);

    // Kanvas pratinjau Studio benar-benar tergambar.
    const canvas = await waitForPaintedCanvas(page, "studio-canvas");
    expect(canvas.distinct).toBeGreaterThan(1);
    expect(errors).toEqual([]);
  });

  test("impor gambar via drag & drop, penolakan file tidak didukung, dan hapus aset dari bin", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectPageErrors(page);
    await page.goto("/studio");
    await expect(page.getByTestId("studio-view")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("studio-lib-media").click();
    await expect(page.getByTestId("studio-dropzone")).toBeVisible();

    type DropFile = { name: string; type: string; base64: string };
    const dropFiles = async (files: DropFile[]) => {
      await page.getByTestId("studio-dropzone").evaluate((el, payload) => {
        const dt = new DataTransfer();
        for (const f of payload) {
          const bin = atob(f.base64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          dt.items.add(new File([bytes], f.name, { type: f.type }));
        }
        el.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
        el.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
      }, files);
    };

    // Drop gambar PNG langsung ke dropzone → klip gambar 4 dtk di playhead.
    const pngB64 = readFileSync(join(FIXTURES_DIR, "sample-image.png")).toString("base64");
    await dropFiles([{ name: "sample-image.png", type: "image/png", base64: pngB64 }]);
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "image", { timeout: 20_000 });
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveAttribute("data-kind", "image");
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveAttribute("data-duration", "4.000");
    await expect(page.getByTestId("timeline-duration")).toContainText("0:04.0");
    await expect(page.getByTestId("insp-duration")).toBeVisible();
    await expect(page.getByTestId("insp-enter")).toBeVisible();
    await expect(page.getByTestId("insp-exit")).toBeVisible();

    // Tab Media menampilkan aset di bin beserta dimensinya.
    await page.getByTestId("studio-tab-library").click();
    await page.getByTestId("studio-lib-media").click();
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="media-item-"]').first()).toContainText("sample-image.png");
    await expect(page.locator('[data-testid^="media-item-"]').first()).toContainText("640×480");

    // Aset yang masih dipakai klip tidak bisa dihapus dari bin.
    await page.locator('[data-testid^="media-remove-"]').first().click();
    await expect(page.getByTestId("toast").last()).toContainText(/still used/i);
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(1);

    // File tidak didukung di-drop → pesan error jelas, tidak ada klip/aset baru.
    await dropFiles([{ name: "catatan.txt", type: "text/plain", base64: Buffer.from("bukan media", "utf8").toString("base64") }]);
    await expect(page.getByTestId("studio-import-error")).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(1);

    // Hapus klip gambar, lalu aset dari bin berhasil dilepas.
    await page.locator('[data-testid="studio-clip"]').click({ position: { x: 40, y: 10 } });
    await page.getByTestId("studio-tab-inspector").click();
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "image");
    await page.getByTestId("timeline-delete").click();
    await expect(page.locator('[data-testid="studio-clip"]')).toHaveCount(0);
    await expect(page.getByTestId("timeline-duration")).toContainText("0:00.0");
    await page.getByTestId("studio-tab-library").click();
    await page.getByTestId("studio-lib-media").click();
    await page.locator('[data-testid^="media-remove-"]').first().click();
    await expect(page.locator('[data-testid^="media-item-"]')).toHaveCount(0);
    await expect(page.getByTestId("studio-media-list")).toHaveCount(0);

    const canvas = await waitForPaintedCanvas(page, "studio-canvas");
    expect(canvas.w).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});
