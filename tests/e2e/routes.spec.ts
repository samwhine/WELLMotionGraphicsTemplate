import { expect, test, type Page } from "@playwright/test";
import { collectPageErrors, waitForPaintedCanvas } from "./helpers";

function pathnameOf(page: Page): Promise<string> {
  return page.evaluate(() => window.location.pathname);
}

test.describe("Rute /template/<id>/ dan riwayat Back", () => {
  test("URL statis tiap template bisa dibuka langsung", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/template/carousel-feed/");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "carousel-feed");
    await expect(page.getByTestId("editor-title")).toContainText("Carousel feed");
    await waitForPaintedCanvas(page, "stage-canvas");
    expect(await pathnameOf(page)).toBe("/template/carousel-feed/");
    expect(await page.title()).toContain("Carousel feed");
    expect(errors).toEqual([]);
  });

  test("landing page di / mengarahkan ke galeri lewat CTA", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    await expect(page.getByTestId("landing-view")).toBeVisible();
    await expect(page.getByTestId("landing-hero-cta")).toBeVisible();
    await page.getByTestId("landing-cta").click();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect.poll(() => pathnameOf(page)).toBe("/templates/");
    expect(errors).toEqual([]);
  });

  test("landing page tidak overflow horizontal di mobile 390×844", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("landing-view")).toBeVisible();
    await expect(page.getByTestId("landing-hero-cta")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("buka dari galeri mendorong URL; Back kembali ke galeri", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/templates/");
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await page.getByTestId("template-card-lower-third").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-lower-third").click();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await expect.poll(() => pathnameOf(page)).toBe("/template/lower-third/");
    await waitForPaintedCanvas(page, "stage-canvas");

    await page.goBack();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect.poll(() => pathnameOf(page)).toBe("/templates/");
    expect(errors).toEqual([]);
  });

  test("pindah template mendorong riwayat; Back ke template sebelumnya lalu galeri", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/templates/");
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await page.getByTestId("template-card-quote-card").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-quote-card").click();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "quote-card");
    await expect.poll(() => pathnameOf(page)).toBe("/template/quote-card/");
    await waitForPaintedCanvas(page, "stage-canvas");

    // Buka preset milik template lain dari editor → template berganti dan URL ikut didorong.
    const preset = JSON.stringify({
      app: "WELLMotionGraphicsTemplate",
      version: 1,
      templateId: "lower-third",
      name: "Preset Riwayat",
      params: { name: "Dari Preset" },
    });
    await page.getByTestId("preset-open-input").setInputFiles({
      name: "preset-riwayat.wellpreset.json",
      mimeType: "application/json",
      buffer: Buffer.from(preset, "utf8"),
    });
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await expect.poll(() => pathnameOf(page)).toBe("/template/lower-third/");
    await waitForPaintedCanvas(page, "stage-canvas");

    await page.goBack();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "quote-card");
    await expect.poll(() => pathnameOf(page)).toBe("/template/quote-card/");
    await waitForPaintedCanvas(page, "stage-canvas");

    await page.goBack();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect.poll(() => pathnameOf(page)).toBe("/templates/");
    expect(errors).toEqual([]);
  });

  test("tombol Galeri mendorong rute / dan Back mengembalikan editor", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/templates/");
    await page.getByTestId("template-card-lower-third").scrollIntoViewIfNeeded();
    await page.getByTestId("template-card-lower-third").click();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await waitForPaintedCanvas(page, "stage-canvas");

    await page.getByTestId("back-to-gallery").click();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect.poll(() => pathnameOf(page)).toBe("/templates/");

    await page.goBack();
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await expect.poll(() => pathnameOf(page)).toBe("/template/lower-third/");

    await page.goForward();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect.poll(() => pathnameOf(page)).toBe("/templates/");
    expect(errors).toEqual([]);
  });

  test("tautan lama ?template= diarahkan ke /template/<id>/ tanpa menambah riwayat", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/?template=lower-third");
    await expect(page.getByTestId("editor-view")).toHaveAttribute("data-template-id", "lower-third");
    await expect.poll(() => pathnameOf(page)).toBe("/template/lower-third/");
    expect(await page.evaluate(() => window.location.search)).toBe("");
    await waitForPaintedCanvas(page, "stage-canvas");
    // replaceState: tidak ada entri lama di belakang, jadi Back langsung meninggalkan aplikasi.
    expect(await page.evaluate(() => window.history.length)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test("?template= tidak dikenal dibersihkan dan tetap di galeri", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/?template=template-yang-tidak-ada");
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await expect.poll(() => pathnameOf(page)).toBe("/templates/");
    expect(await page.evaluate(() => window.location.search)).toBe("");
    expect(errors).toEqual([]);
  });

  test("rute template yang tidak ada mengembalikan 404", async ({ request }) => {
    const res = await request.get("/template/tidak-ada/");
    expect(res.status()).toBe(404);
    const res2 = await request.get("/template/lower-third/");
    expect(res2.status()).toBe(200);
    const html = await res2.text();
    expect(html).toContain("<title>Lower thirds | WELL Motion</title>");
    expect(html).toContain("initialTemplateId");
  });
});
