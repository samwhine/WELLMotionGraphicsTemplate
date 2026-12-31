import { expect, test } from "@playwright/test";
import { join } from "node:path";
import { RATIOS } from "../../src/engine/types";
import { TEMPLATES } from "../../src/templates/registry";
import {
  EXPORT_DIR,
  SCREENSHOT_DIR,
  canvasStats,
  closeExportDialog,
  collectPageErrors,
  ensureDir,
  nextFrame,
  parsePng,
  pngStats,
  runDialogExport,
  setRange,
  waitForPaintedCanvas,
} from "./helpers";

ensureDir(SCREENSHOT_DIR);
ensureDir(EXPORT_DIR);

/** Hash piksel (sampling tiap 7 piksel) agar perbandingan screenshot tidak bergantung metadata PNG. */
function pixelHash(buf: Buffer): number {
  const png = parsePng(buf);
  let h = 2166136261;
  for (let i = 0; i < png.data.length; i += 28) {
    h ^= png.data[i] + (png.data[i + 1] << 8) + (png.data[i + 2] << 16) + (png.data[i + 3] << 24);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

test.describe("Template (117)", () => {
  test("registry berisi 117 template dengan id unik dan 10 kategori", async () => {
    expect(TEMPLATES).toHaveLength(117);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(117);
    expect(new Set(TEMPLATES.map((t) => t.category)).size).toBe(10);
  });

  for (const tpl of TEMPLATES) {
    test(`${tpl.category}/${tpl.id}: buka, ubah parameter, screenshot 3 fase, export PNG`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await page.goto(`/template/${tpl.id}/`);

      const editor = page.getByTestId("editor-view");
      await expect(editor).toHaveAttribute("data-template-id", tpl.id);
      await expect(page.getByTestId("editor-title")).not.toBeEmpty();
      await expect(page.getByTestId("control-panel")).toBeVisible();
      const initial = await waitForPaintedCanvas(page, "stage-canvas");
      expect(initial.w).toBeGreaterThan(100);

      const isFeed = tpl.exportKind === "feed";
      const ratio = typeof tpl.defaults.ratio === "string" ? tpl.defaults.ratio : "16:9";
      const dims = RATIOS[ratio] ?? RATIOS["16:9"];
      const phase = ["start", "mid", "end"] as const;
      const shots: Buffer[] = [];

      if (isFeed) {
        // Feed carousel: tiga slide pertama sebagai awal / tengah / akhir.
        for (let i = 0; i < 3; i++) {
          if (i > 0) {
            const prev = (await canvasStats(page, "stage-canvas")).hash;
            await setRange(page, "field-activeSlide", i);
            await expect(page.getByTestId("field-activeSlide-value")).toHaveText(String(i));
            await expect
              .poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 })
              .not.toBe(prev);
          }
          await nextFrame(page);
          shots.push(
            await page.getByTestId("stage-canvas").screenshot({ path: join(SCREENSHOT_DIR, `${tpl.id}-${phase[i]}.png`) }),
          );
        }
        await expect(page.getByTestId("feed-playback-note")).toContainText("Slide 3");
      } else {
        const dur = await page.getByTestId("time-slider").evaluate((el) => Number((el as HTMLInputElement).max));
        expect(dur).toBeGreaterThanOrEqual(0.5);
        // Fase ketiga = sesaat sebelum animasi keluar dimulai, supaya seluruh konten terlihat (bukan frame kosong).
        const exitDur = Number(await page.getByTestId("field-exitDur").inputValue());
        const peak = Math.min(dur - 0.01, Math.max(dur * 0.5 + 0.05, dur - exitDur - 0.03));
        const times = [0, dur * 0.5, peak];
        // Autoplay berjalan sejak halaman dibuka; kunci ke t=0 supaya fase "start" deterministik
        // dan tidak bergantung pada berapa lama halaman sempat berputar sebelum diambil.
        await setRange(page, "time-slider", 0);
        await nextFrame(page);
        for (let i = 0; i < 3; i++) {
          if (i > 0) {
            const prev = (await canvasStats(page, "stage-canvas")).hash;
            await setRange(page, "time-slider", times[i]);
            if (i === 1) {
              // Fase tengah wajib berbeda dari awal (animasi berjalan).
              await expect
                .poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 })
                .not.toBe(prev);
            } else {
              // Fase ketiga = kondisi tenang sebelum keluar; boleh sama dengan fase tengah bila animasi sudah selesai.
              await nextFrame(page, 4);
            }
          }
          await nextFrame(page);
          shots.push(
            await page.getByTestId("stage-canvas").screenshot({ path: join(SCREENSHOT_DIR, `${tpl.id}-${phase[i]}.png`) }),
          );
        }
        await expect(page.getByTestId("editor-time")).not.toBeEmpty();
      }

      // Frame awal, tengah, dan akhir harus benar-benar berbeda (animasi berjalan).
      const hashes = shots.map(pixelHash);
      const allSame = hashes[0] === hashes[1] && hashes[1] === hashes[2];
      expect(allSame, "screenshot awal/tengah/akhir identik").toBe(false);
      expect(shots[0].length).toBeGreaterThan(1000);

      // Ubah parameter lewat panel kontrol: fontSize bila template memakainya, selain itu durasi
      // (template tanpa teks meng-omit fontSize dari schema-nya).
      const hasFontSize = tpl.schema.some((f) => f.key === "fontSize");
      const changeKey = hasFontSize ? "fontSize" : "duration";
      const durationNow = Number(tpl.defaults.duration ?? 4);
      const changeTo = hasFontSize ? 118 : Math.min(20, Math.max(12, Math.round((durationNow + 1) * 10) / 10));
      const before = await page.getByTestId(`field-${changeKey}-value`).textContent();
      await setRange(page, `field-${changeKey}`, changeTo);
      await expect(page.getByTestId(`field-${changeKey}-value`)).not.toHaveText(before ?? "");
      if (hasFontSize) await expect(page.getByTestId("field-fontSize-value")).toHaveText("118%");

      // Export masih frame PNG resolusi penuh (jalur cepat, tetap memvalidasi file hasil).
      await page.getByTestId("export-open").click();
      await expect(page.getByTestId("export-dialog")).toBeVisible();
      const { fileName, buffer } = await runDialogExport(page, "png", join(EXPORT_DIR, `${tpl.id}.png`));
      expect(fileName).toMatch(/\.png$/);
      if (isFeed) {
        // Ekspor PNG feed = slide aktif; loop di atas berhenti di slide ketiga (indeks 2).
        expect(fileName).toBe(`well-${tpl.id}-slide-03.png`);
      } else {
        expect(fileName).toBe(`well-${tpl.id}.png`);
      }
      const stats = pngStats(buffer, 2);
      expect(stats.width).toBe(dims.w);
      expect(stats.height).toBe(dims.h);
      expect(stats.distinctColors).toBeGreaterThan(3);
      expect(stats.bytes).toBeGreaterThan(2000);
      expect(await page.getByTestId("export-file-name").textContent()).toBe(fileName);
      await closeExportDialog(page);

      expect(errors, `error di halaman template ${tpl.id}`).toEqual([]);
    });
  }
});
