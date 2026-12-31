import { expect, test } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TEMPLATES } from "../../src/templates/registry";
import {
  EXPORT_DIR,
  canvasStats,
  collectPageErrors,
  ensureDir,
  nextFrame,
  parseClockSeconds,
  waitForPaintedCanvas,
} from "./helpers";

test.describe("Galeri & Editor", () => {
  test("galeri menampilkan 117 template, kategori, pencarian, dan keadaan kosong", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/templates/");
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect(page.getByTestId("gallery-count")).toHaveText("117 templates");
    await expect(page.locator('[data-testid^="template-card-"]')).toHaveCount(117);
    await expect(page.locator('[data-testid^="thumb-"]')).toHaveCount(117);

    // Branding: wordmark WELL termuat dan favicon terpasang di head.
    const brandImg = page.getByTestId("brand-logo").locator("img");
    await expect(brandImg).toBeVisible();
    await expect
      .poll(async () => brandImg.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(0);
    await expect(page.locator('link[rel~="icon"]')).toHaveAttribute("href", /favicon\.png$/);

    // Setiap kartu punya thumbnail yang benar-benar tergambar.
    const thumb = await waitForPaintedCanvas(page, `thumb-${TEMPLATES[0].id}`);
    expect(thumb.distinct).toBeGreaterThan(1);

    // Filter kategori: jumlah kartu = angka di badge kategori dan semuanya satu kategori.
    const catButtons = page.locator('[data-testid^="gallery-cat-"]');
    const catCount = await catButtons.count();
    expect(catCount).toBe(11); // "all" + 10 kategori
    for (let i = 1; i < catCount; i++) {
      const btn = catButtons.nth(i);
      const testId = (await btn.getAttribute("data-testid")) ?? "";
      const catId = testId.replace("gallery-cat-", "");
      await btn.click();
      await expect(btn).toHaveAttribute("aria-selected", "true");
      const cards = page.locator('[data-testid^="template-card-"]');
      const n = await cards.count();
      await expect(page.getByTestId("gallery-count")).toHaveText(`${n} templates`);
      const cats = await cards.evaluateAll((els) => els.map((e) => e.getAttribute("data-category")));
      expect(new Set(cats)).toEqual(new Set([catId]));
    }

    await page.getByTestId("gallery-cat-all").click();
    await expect(page.locator('[data-testid^="template-card-"]')).toHaveCount(117);

    // Pencarian.
    await page.getByTestId("gallery-search").fill("chat");
    const searchCount = await page.locator('[data-testid^="template-card-"]').count();
    expect(searchCount).toBeGreaterThan(0);
    expect(searchCount).toBeLessThan(117);
    await expect(page.getByTestId("gallery-count")).toHaveText(`${searchCount} templates`);

    // Tidak ada hasil → empty state, tombol "Tampilkan semua template" mengembalikan 64 kartu.
    await page.getByTestId("gallery-search").fill("zzzz-tidak-ada-template");
    await expect(page.getByTestId("gallery-empty")).toBeVisible();
    await expect(page.getByTestId("gallery-count")).toHaveText("0 templates");
    await page.getByTestId("gallery-empty").getByRole("button", { name: "Show all templates" }).click();
    await expect(page.locator('[data-testid^="template-card-"]')).toHaveCount(117);
    await expect(page.getByTestId("gallery-search")).toHaveValue("");

    // Navigasi ke /check dan /studio.
    await expect(page.getByTestId("nav-check")).toHaveAttribute("href", /\/check\/?$/);
    await expect(page.getByTestId("nav-studio")).toHaveAttribute("href", /\/studio\/?$/);
    expect(errors).toEqual([]);
  });

  test("buka template dari kartu galeri lalu kembali ke galeri", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/templates/");
    await expect(page.locator('[data-testid^="template-card-"]')).toHaveCount(117);
    await page.getByTestId("template-card-lower-third").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-lower-third").click();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await expect(page.getByTestId("editor-title")).toBeVisible();
    await expect(page.getByTestId("stage-canvas")).toBeVisible();
    await page.getByTestId("back-to-gallery").click();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect(page.locator('[data-testid^="template-card-"]')).toHaveCount(117);
    expect(errors).toEqual([]);
  });

  test("editor: ubah parameter, undo/redo, reset, Space memutar, simpan & buka preset, error preset", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");

    const nameField = page.getByTestId("field-name");
    const origName = (await nameField.inputValue()) || "";
    const beforeHash = (await canvasStats(page, "stage-canvas")).hash;

    // Ubah teks → kanvas berubah.
    await nameField.fill("Judul Uji E2E");
    await expect(nameField).toHaveValue("Judul Uji E2E");
    await expect.poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 }).not.toBe(beforeHash);

    // Undo → kembali ke nilai awal; Redo → nilai baru.
    await page.getByTestId("undo-btn").click();
    await expect(nameField).toHaveValue(origName);
    await expect(page.getByTestId("redo-btn")).toBeEnabled();
    await page.getByTestId("redo-btn").click();
    await expect(nameField).toHaveValue("Judul Uji E2E");

    // Ctrl+Z / Ctrl+Shift+Z juga bekerja (shortcut keyboard, fokus bukan di input).
    await page.locator("body").click({ position: { x: 5, y: 400 } });
    await page.keyboard.press("Control+z");
    await expect(nameField).toHaveValue(origName);
    await page.keyboard.press("Control+Shift+z");
    await expect(nameField).toHaveValue("Judul Uji E2E");

    // Reset → default template; lalu ubah lagi untuk uji preset.
    await page.getByTestId("reset-template").click();
    await expect(nameField).toHaveValue(origName);
    await nameField.fill("Judul Uji E2E");
    await expect(nameField).toHaveValue("Judul Uji E2E");

    // Spasi memutar / menjeda animasi (fokus bukan di input).
    const timeSlider = page.getByTestId("time-slider");
    const t0 = Number(await timeSlider.inputValue());
    await page.locator("body").click({ position: { x: 5, y: 400 } });
    await page.keyboard.press("Space");
    await expect.poll(async () => Number(await timeSlider.inputValue()), { timeout: 5_000 }).toBeGreaterThan(t0);
    await page.keyboard.press("Space");
    await nextFrame(page);
    const tPaused = Number(await timeSlider.inputValue());
    await page.waitForTimeout(250);
    expect(Number(await timeSlider.inputValue())).toBeCloseTo(tPaused, 1);

    // Tombol putar & kembali ke awal.
    await page.getByTestId("play-restart").click();
    expect(Number(await timeSlider.inputValue())).toBe(0);
    await page.getByTestId("play-toggle").click();
    await expect.poll(async () => Number(await timeSlider.inputValue()), { timeout: 5_000 }).toBeGreaterThan(0);
    await page.getByTestId("play-toggle").click();
    const editorTime = await page.getByTestId("editor-time").textContent();
    expect(parseClockSeconds(editorTime ?? "")).toBeGreaterThan(0);

    // Simpan preset → unduh file .wellpreset.json.
    await page.getByTestId("preset-name").fill("Uji Preset E2E");
    const dlP = page.waitForEvent("download");
    await page.getByTestId("preset-save").click();
    const dl = await dlP;
    expect(dl.suggestedFilename()).toBe("uji-preset-e2e.wellpreset.json");
    const presetPath = join(EXPORT_DIR, "uji-preset-e2e.wellpreset.json");
    await dl.saveAs(presetPath);
    const preset = JSON.parse(readFileSync(presetPath, "utf8")) as {
      app: string;
      version: number;
      templateId: string;
      name: string;
      params: Record<string, unknown>;
    };
    expect(preset.app).toBe("WELLMotionGraphicsTemplate");
    expect(preset.version).toBe(1);
    expect(preset.templateId).toBe("lower-third");
    expect(preset.name).toBe("Uji Preset E2E");
    expect(preset.params.name).toBe("Judul Uji E2E");
    expect(JSON.stringify(preset.params)).not.toContain("asset:");

    // Ubah nama lagi, lalu buka preset tersimpan → nama kembali.
    await nameField.fill("Nama Lain Sebelum Dibuka");
    await page.getByTestId("preset-open-input").setInputFiles(presetPath);
    await expect(nameField).toHaveValue("Judul Uji E2E");
    await expect(page.getByTestId("preset-error")).toHaveCount(0);

    // Preset tidak valid → pesan error, parameter tidak berubah.
    ensureDir(EXPORT_DIR);
    const badPath = join(EXPORT_DIR, "preset-rusak.json");
    writeFileSync(badPath, "{ ini bukan json", "utf8");
    await page.getByTestId("preset-open-input").setInputFiles(badPath);
    await expect(page.getByTestId("preset-error")).toBeVisible();
    await expect(page.getByTestId("preset-error")).toContainText(/JSON/i);
    await expect(nameField).toHaveValue("Judul Uji E2E");

    const wrongPath = join(EXPORT_DIR, "preset-salah.json");
    writeFileSync(wrongPath, JSON.stringify({ app: "aplikasi-lain", version: 1 }), "utf8");
    await page.getByTestId("preset-open-input").setInputFiles(wrongPath);
    await expect(page.getByTestId("preset-error")).toContainText(/not a .*preset/i);

    // Template tidak dikenal di preset → error jelas.
    const unknownTplPath = join(EXPORT_DIR, "preset-template-asing.json");
    writeFileSync(
      unknownTplPath,
      JSON.stringify({ app: "WELLMotionGraphicsTemplate", version: 1, templateId: "tidak-ada", name: "X", params: {} }),
      "utf8",
    );
    await page.getByTestId("preset-open-input").setInputFiles(unknownTplPath);
    await expect(page.getByTestId("preset-error")).toContainText(/not found/i);

    expect(errors).toEqual([]);
  });

  test("preset dari template lain berpindah template dengan benar", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");
    const dlP = page.waitForEvent("download");
    await page.getByTestId("preset-save").click();
    const dl = await dlP;
    const presetPath = join(EXPORT_DIR, "lower-third-default.wellpreset.json");
    await dl.saveAs(presetPath);

    await page.goto("/template/quote-card/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "quote-card");
    await page.getByTestId("preset-open-input").setInputFiles(presetPath);
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await expect(page).toHaveURL(/\/template\/lower-third\/$/);
    expect(errors).toEqual([]);
  });

  test("'Buka di Studio' membawa template dan parameter ke Studio", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/template/lower-third/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");
    await page.getByTestId("field-name").fill("Bawaan dari Editor");
    await page.getByTestId("open-studio").click();
    await expect(page).toHaveURL(/\/studio\/?$/);
    await expect(page.getByTestId("studio-view")).toBeVisible();
    const clips = page.locator('[data-testid="studio-clip"]');
    await expect(clips).toHaveCount(1);
    await expect(clips.first()).toHaveAttribute("data-kind", "template");
    await expect(clips.first()).toHaveAttribute("data-selected", "true");
    await expect(page.getByTestId("studio-name")).not.toHaveValue("");
    await page.getByTestId("studio-tab-inspector").click();
    await expect(page.getByTestId("studio-inspector")).toHaveAttribute("data-kind", "template");
    expect(errors).toEqual([]);
  });

  test("mobile 390×844: galeri dan editor tidak overflow horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/templates/");
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect(page.locator('[data-testid^="template-card-"]')).toHaveCount(117);
    const galleryOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(galleryOverflow).toBeLessThanOrEqual(1);
    await page.getByTestId("gallery-search").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-lower-third").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-lower-third").click();
    await expect(page.getByTestId("editor-view")).toBeVisible();
    await waitForPaintedCanvas(page, "stage-canvas");
    const editorOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(editorOverflow).toBeLessThanOrEqual(1);
    const canvasBox = await page.getByTestId("stage-canvas").boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.width).toBeLessThanOrEqual(390);
    expect(canvasBox!.x).toBeGreaterThanOrEqual(0);
    expect(canvasBox!.x + canvasBox!.width).toBeLessThanOrEqual(390.5);
  });
});
