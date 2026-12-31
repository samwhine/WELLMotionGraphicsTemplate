import { expect, test } from "@playwright/test";
import { collectPageErrors, waitForPaintedCanvas } from "./helpers";

test.describe("Halaman /check", () => {
  test("diagnostik font, ikon, Glisse, Motion, WebCodecs, dan registry", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/templates/");
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    await page.getByTestId("nav-check").click();
    await expect(page).toHaveURL(/\/check\/?$/);
    await expect(page.getByTestId("check-page")).toBeVisible();

    // Font: kedua font harus terdeteksi siap.
    for (const id of ["check-font-inter-variable", "check-font-noto-color-emoji"]) {
      await expect
        .poll(async () => page.getByTestId(id).getAttribute("data-ok"), { timeout: 15_000, message: id })
        .toBe("true");
    }
    await expect(page.getByTestId("check-fonts")).toHaveAttribute("data-ok", "true");

    // simple-icons: canvas platform strip benar-benar tergambar.
    const platformStats = await waitForPaintedCanvas(page, "check-platforms");
    expect(platformStats.w).toBe(880);
    expect(platformStats.distinct).toBeGreaterThanOrEqual(2); // logo putih + sel latar gelap
    expect(platformStats.nonBlank).toBeGreaterThan(200);
    await expect(page.getByTestId("check-simple-icons")).toBeVisible();
    await expect(page.getByTestId("check-simple-icons")).toContainText("official brands");

    // Lucide.
    const lucideIcons = await page.locator('[data-testid="check-lucide-row"] svg').count();
    expect(lucideIcons).toBe(6);

    // Glisse: tombol-tombol Liquid Glass tampil dan dapat diklik.
    for (const id of ["glisse-btn-filled", "glisse-btn-glass", "glisse-btn-destructive", "glisse-btn-loading"]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    await page.getByTestId("glisse-btn-filled").click();
    await page.getByTestId("glisse-btn-glass").click();
    await page.getByTestId("glisse-btn-destructive").click();
    await expect(page.getByTestId("check-glisse")).toContainText("Segment: glass");

    // Motion.
    await expect(page.getByTestId("check-motion-box")).toBeVisible();
    await expect(page.getByTestId("check-motion-box")).toContainText("Motion active");

    // Branding: wordmark WELL tampil di header /check dan gambarnya termuat.
    const checkLogo = page.getByTestId("check-logo");
    await expect(checkLogo).toBeVisible();
    await expect
      .poll(async () => checkLogo.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(0);

    // Registry: 117 template, tanpa masalah.
    await expect(page.getByTestId("check-registry")).toHaveAttribute("data-ok", "true");
    await expect(page.getByTestId("check-registry-problems")).toHaveCount(0);
    await expect(page.getByTestId("check-registry")).toContainText("117 template");
    await expect(page.getByTestId("check-registry")).toContainText("10 categories");
    await expect(page.getByTestId("check-registry")).toContainText("1 feed");

    // WebCodecs: tunggu probe selesai lalu periksa konsistensi capability.
    await expect(page.getByTestId("check-caps-list")).toBeVisible({ timeout: 30_000 });
    const caps: Record<string, boolean> = {};
    for (const key of ["avc", "vp9", "aac", "opus", "mp4", "webm-alpha", "mp4Audio", "webmAudio"]) {
      const el = page.getByTestId(`cap-${key}`);
      await expect(el).toBeVisible();
      caps[key] = (await el.getAttribute("data-ok")) === "true";
    }
    expect(caps.mp4).toBe(caps.avc);
    expect(caps["webm-alpha"]).toBe(caps.vp9);
    expect(caps.mp4Audio).toBe(caps.avc && caps.aac);
    expect(caps.webmAudio).toBe(caps.vp9 && caps.opus);
    // Di Chromium yang dipakai E2E ini, WebCodecs H.264 + VP9 + AAC + Opus tersedia.
    expect(caps.avc, "H.264 WebCodecs harus tersedia di Chromium E2E").toBe(true);
    expect(caps.vp9, "VP9 WebCodecs harus tersedia di Chromium E2E").toBe(true);
    expect(caps.aac).toBe(true);
    expect(caps.opus).toBe(true);
    await expect(page.getByTestId("check-caps")).toHaveAttribute("data-ok", "true");

    // Kembali ke galeri.
    await page.getByTestId("check-back").click();
    await expect(page.getByTestId("gallery-view")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("halaman /check tidak overflow di mobile 390×844", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/check");
    await expect(page.getByTestId("check-page")).toBeVisible();
    await expect(page.getByTestId("check-caps-list")).toBeVisible({ timeout: 30_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
