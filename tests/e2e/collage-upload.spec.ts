import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EXPORT_DIR,
  FIXTURES_DIR,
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

const PNG_BUFFER = readFileSync(join(FIXTURES_DIR, "sample-image.png"));

test.describe("Kolase: unggah multi-foto, drag-drop, crop, dan export", () => {
  test("slide-left menerima multi-upload, drop, reorder, replace, zoom/pan, lalu export PNG", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectPageErrors(page);
    await page.goto("/template/slide-left/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "slide-left");
    await waitForPaintedCanvas(page, "stage-canvas");

    const count = page.getByTestId("field-photos-count");
    const items = page.locator('[data-testid^="photo-item-"]');
    await expect(count).toHaveText("4/10");
    await expect(items).toHaveCount(4);
    await expect(page.getByTestId("photo-item-0")).toContainText("Sampel #1");

    // Multi-upload: dua file sekaligus lewat input file.
    await page.getByTestId("field-photos-add-file").setInputFiles([
      { name: "liburan-1.png", mimeType: "image/png", buffer: PNG_BUFFER },
      { name: "liburan-2.png", mimeType: "image/png", buffer: PNG_BUFFER },
    ]);
    await expect(count).toHaveText("6/10", { timeout: 15_000 });
    await expect(items).toHaveCount(6);
    await expect(page.getByTestId("photo-item-4")).toContainText("Unggahan");
    await expect(page.getByTestId("photo-item-5")).toContainText("Unggahan");

    // Drag & drop satu file ke area foto.
    await page.getByTestId("field-photos-drop").evaluate((el, base64) => {
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], "drop.png", { type: "image/png" }));
      el.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
      el.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
    }, PNG_BUFFER.toString("base64"));
    await expect(count).toHaveText("7/10", { timeout: 15_000 });
    await expect(items).toHaveCount(7);
    await expect(page.getByTestId("photo-item-6")).toContainText("Unggahan");

    // Reorder: naikkan foto unggahan di indeks 4 ke atas foto sampel #4.
    await page.getByTestId("photo-up-4").click();
    await expect(page.getByTestId("photo-item-3")).toContainText("Unggahan");
    await expect(page.getByTestId("photo-item-4")).toContainText("Sampel #4");

    // Zoom dan geser foto pertama.
    await setRange(page, "time-slider", 0.2);
    await nextFrame(page);
    const beforeCrop = await canvasStats(page, "stage-canvas");
    await page.getByTestId("photo-tune-0").click();
    await setRange(page, "photo-zoom-0", 1.6);
    await setRange(page, "photo-panx-0", 0.3);
    await setRange(page, "photo-pany-0", -0.2);
    await expect(page.getByTestId("photo-item-0")).toContainText("1.60×");
    await expect(page.getByTestId("photo-item-0")).toContainText("0.30");
    await expect(page.getByTestId("photo-item-0")).toContainText("-0.20");
    await expect
      .poll(async () => (await canvasStats(page, "stage-canvas")).hash, { timeout: 10_000 })
      .not.toBe(beforeCrop.hash);

    // Ganti foto pertama dengan file unggahan lewat tombol ganti.
    const chooserPromise = page.waitForEvent("filechooser");
    await page.getByTestId("photo-upload-0").click();
    const chooser = await chooserPromise;
    await chooser.setFiles({ name: "pengganti.png", mimeType: "image/png", buffer: PNG_BUFFER });
    await expect(page.getByTestId("photo-item-0")).toContainText("Unggahan", { timeout: 15_000 });
    await expect(count).toHaveText("7/10");

    // Export PNG resolusi penuh tetap jalan setelah foto diubah.
    await page.getByTestId("export-open").click();
    await expect(page.getByTestId("export-dialog")).toBeVisible();
    const { fileName, buffer } = await runDialogExport(page, "png", join(EXPORT_DIR, "slide-left-upload.png"));
    expect(fileName).toBe("well-slide-left.png");
    const png = parsePng(buffer);
    expect(png.width).toBe(1920);
    expect(png.height).toBe(1080);
    await closeExportDialog(page);

    expect(errors).toEqual([]);
  });

  test("scrapbook (maks 6 foto) menolak tambahan saat penuh dan tetap bisa hapus", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/template/scrapbook/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "scrapbook");
    await waitForPaintedCanvas(page, "stage-canvas");
    const count = page.getByTestId("field-photos-count");
    await expect(count).toHaveText("5/6");

    await page.getByTestId("field-photos-add-file").setInputFiles({ name: "enam.png", mimeType: "image/png", buffer: PNG_BUFFER });
    await expect(count).toHaveText("6/6", { timeout: 15_000 });
    await expect(page.getByTestId("photo-limit")).toContainText("Maximum of 6 photos reached");
    await expect(page.getByTestId("field-photos-add")).toBeDisabled();
    await expect(page.getByTestId("field-photos-upload")).toBeDisabled();

    // Hapus satu foto -> kembali 5/6 dan tombol tambah aktif lagi.
    await page.getByTestId("photo-remove-5").click();
    await expect(count).toHaveText("5/6");
    await expect(page.getByTestId("field-photos-add")).toBeEnabled();
    expect(errors).toEqual([]);
  });
});
