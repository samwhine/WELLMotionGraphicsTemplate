import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EXPORT_DIR,
  canvasStats,
  closeExportDialog,
  collectPageErrors,
  ensureDir,
  nextFrame,
  parsePng,
  runDialogExport,
  setRange,
  waitForPaintedCanvas,
} from "./helpers";

ensureDir(EXPORT_DIR);

async function openExport(page: Page): Promise<void> {
  await page.getByTestId("export-open").click();
  await expect(page.getByTestId("export-dialog")).toBeVisible({ timeout: 30_000 });
}

test.describe("Pemilih font global", () => {
  test("default Ikuti template, ganti font mengubah kanvas, dan pilihan bertahan antar template", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = collectPageErrors(page);
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");

    const picker = page.getByTestId("font-picker");
    await expect(picker).toBeVisible();
    await expect(picker).toHaveValue("");
    await expect(picker.locator("option").first()).toHaveText("Follow the template");
    // 19 pilihan font lokal + 1 "Ikuti template".
    expect(await picker.locator("option").count()).toBe(20);
    for (const category of ["Sans", "Serif", "Display", "Mono", "Tulisan"]) {
      await expect(picker.locator(`optgroup[label="${category}"]`)).toHaveCount(1);
    }

    // Bekukan waktu agar hash kanvas deterministik.
    await page.getByTestId("play-toggle").click();
    await setRange(page, "time-slider", 1.5);
    await nextFrame(page);
    const before = (await canvasStats(page, "stage-canvas")).hash;

    await picker.selectOption("anton");
    await expect(picker).toHaveValue("anton");
    await expect(page.getByTestId("font-preview")).toHaveAttribute("data-font-family", "Anton");
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('700 16px "Anton"')), { timeout: 10_000 })
      .toBe(true);
    await expect
      .poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 })
      .not.toBe(before);

    const withAnton = (await canvasStats(page, "stage-canvas")).hash;
    await picker.selectOption("caveat");
    await expect(page.getByTestId("font-preview")).toHaveAttribute("data-font-family", "Caveat Variable");
    await expect
      .poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 })
      .not.toBe(withAnton);

    // Kembali ke "Ikuti template" menghasilkan frame yang sama persis dengan awal.
    await picker.selectOption("");
    await expect
      .poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 })
      .toBe(before);

    // Pilihan global bertahan saat pindah template.
    await picker.selectOption("caveat");
    await page.getByTestId("back-to-gallery").click();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await page.getByTestId("template-card-quote-card").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-quote-card").click();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "quote-card");
    await expect(page.getByTestId("font-picker")).toHaveValue("caveat");
    await expect(page.getByTestId("font-preview")).toHaveAttribute("data-font-family", "Caveat Variable");
    await waitForPaintedCanvas(page, "stage-canvas");
    expect(errors).toEqual([]);
  });

  test("font global ikut terpakai di file export PNG", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectPageErrors(page);
    await page.goto("/template/lower-third/");
    await waitForPaintedCanvas(page, "stage-canvas");

    // Export PNG dengan font bawaan template.
    await openExport(page);
    const plain = await runDialogExport(page, "png", join(EXPORT_DIR, "font-default.png"));
    await closeExportDialog(page);

    // Ganti ke Anton lalu export lagi.
    await page.getByTestId("font-picker").selectOption("anton");
    await expect(page.getByTestId("font-picker")).toHaveValue("anton");
    await page.getByTestId("play-toggle").click();
    await setRange(page, "time-slider", 2);
    await nextFrame(page);
    await openExport(page);
    const withFont = await runDialogExport(page, "png", join(EXPORT_DIR, "font-anton.png"));
    await closeExportDialog(page);

    expect(plain.fileName).toBe("well-lower-third.png");
    expect(withFont.fileName).toBe("well-lower-third.png");
    const a = parsePng(readFileSync(join(EXPORT_DIR, "font-default.png")));
    const b = parsePng(readFileSync(join(EXPORT_DIR, "font-anton.png")));
    expect(a.width).toBe(1920);
    expect(a.height).toBe(1080);
    expect(b.width).toBe(1920);
    expect(b.height).toBe(1080);
    // File berbeda: override font benar-benar dipakai saat export.
    expect(Buffer.compare(readFileSync(join(EXPORT_DIR, "font-default.png")), readFileSync(join(EXPORT_DIR, "font-anton.png")))).not.toBe(0);
    expect(errors).toEqual([]);
  });
});
