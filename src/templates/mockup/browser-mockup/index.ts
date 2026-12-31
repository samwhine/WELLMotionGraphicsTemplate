import { clamp01, ease } from "../../../engine/easing";
import {
  drawCheck,
  drawParagraph,
  drawPhotoCover,
  drawText,
  fillCircle,
  fillRR,
  measureWidth,
  strokeRR,
  withAlpha,
} from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { drawBrowserFrame } from "../../_shared/design-kit";
import { closeScene, drawClickCursor, inkOn, openScene, pop, pressAmount, reveal, timeScale } from "../../_shared/social-kit";

export const browserMockup: TemplateDef = defineTemplate({
  id: "browser-mockup",
  name: "Browser mockup",
  category: "mockup",
  categoryLabel: "Mockup",
  description: "A generic browser window contains a landing page: title, paragraph, cursor-clicked button, and photo.",
  schema: [
    { key: "url", label: "URL", type: "text", group: "Content" },
    { key: "brand", label: "Brand name", type: "text", group: "Content" },
    { key: "headline", label: "Title", type: "text", group: "Content" },
    { key: "body", label: "Paragraph", type: "textarea", group: "Content" },
    { key: "buttonLabel", label: "Button text", type: "text", group: "Content" },
    { key: "buttonDone", label: "Text after click", type: "text", group: "Content" },
    { key: "photo", label: "Photo", type: "image", group: "Content" },
    { key: "navLinks", label: "Navigation links (comma separated)", type: "text", group: "Content", placeholder: "Produk, Harga" },
    { key: "click", label: "The cursor clicks the button", type: "boolean", group: "Motion" },
    { key: "pageTint", label: "Page tint color (blank = theme)", type: "color", group: "Style" },
  ],
  defaults: {
    url: "your.studio/product",
    brand: "Studio",
    headline: "Neat appearance, order arrived",
    body: "A clean page with one thing in mind: getting people to understand and take action.",
    buttonLabel: "Try it now",
    buttonDone: "Success!",
    photo: "",
    navLinks: "Produk, Harga",
    pageTint: "",
    click: true,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.5 : 0.86, { panel: false, maxW: 0.94, maxH: 0.92 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 2.8);
    const at = (s: number) => s * ts;
    const img = c.assets.getImage(str(c.params, "photo", ""));
    const url = str(c.params, "url", "");
    const brand = str(c.params, "brand", "Studio");
    const headline = str(c.params, "headline", "");
    const body = str(c.params, "body", "");
    const buttonLabel = str(c.params, "buttonLabel", "Coba");
    const buttonDone = str(c.params, "buttonDone", "Success!");
    const click = c.params.click === true;
    const navLinks = str(c.params, "navLinks", "Produk, Harga")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2);
    const pageTint = str(c.params, "pageTint", "").trim();

    const winIn = ease("expo-out", clamp01((t - at(0.04)) / 0.5));
    const wx = 46;
    const wy = land ? 44 : 60;
    const ww = W - 92;
    const wh = land ? 616 : 1056;

    ctx.save();
    ctx.globalAlpha *= clamp01((t - at(0.04)) / 0.25);
    ctx.translate(0, (1 - winIn) * 46);
    const frame = drawBrowserFrame(ctx, wx, wy, ww, wh, url, theme, accent);
    const fx = frame.x;
    const fy = frame.y;
    const fw = frame.w;
    const fh = frame.h;

    // Page background tint.
    ctx.save();
    ctx.fillStyle = pageTint || (theme.isGlass ? "rgba(12,14,22,0.55)" : theme.surfaceSolid);
    ctx.fillRect(fx + 1, fy, fw - 2, fh - 1);
    ctx.restore();

    const pad = 44;
    const colW = land ? fw * 0.46 : fw - pad * 2;
    const tx = fx + pad;
    const ty = fy + pad;

    // Brand row.
    const rowIn = reveal(t, at(0.24), 0.4);
    ctx.save();
    ctx.globalAlpha *= rowIn;
    fillCircle(ctx, tx + 13, ty + 14, 12, accent);
    drawText(ctx, brand, tx + 36, ty + 15, { size: 24 * S, weight: 700, color: primary, baseline: "middle", maxWidth: colW * 0.6 });
    // two nav links, laid out from the right edge so any label width fits.
    let navRight = tx + colW;
    for (let i = navLinks.length - 1; i >= 0; i--) {
      const label = navLinks[i];
      drawText(ctx, label, navRight, ty + 15, { size: 19 * S, weight: 500, color: muted, baseline: "middle", align: "right", maxWidth: 96 * S });
      navRight -= Math.min(110 * S, measureWidth(ctx, label, 19 * S, 500)) + 18 * S;
    }
    ctx.restore();

    // Headline.
    const hSize = (land ? 52 : 58) * S;
    const hIn = reveal(t, at(0.32), 0.45);
    let y = ty + 76;
    if (hIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= hIn;
      ctx.translate(0, (1 - hIn) * 22);
      y += drawParagraph(ctx, headline, tx, y, {
        size: hSize,
        weight: 700,
        color: primary,
        maxWidth: colW,
        lineHeight: hSize * 1.1,
        maxLines: 3,
      });
      ctx.restore();
    }

    // Body paragraph.
    const bSize = (land ? 23 : 25) * S;
    const bIn = reveal(t, at(0.42), 0.45);
    if (bIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= bIn;
      drawParagraph(ctx, body, tx, y + 22 * S, {
        size: bSize,
        weight: 450,
        color: muted,
        maxWidth: colW,
        lineHeight: bSize * 1.42,
        maxLines: land ? 3 : 3,
      });
      ctx.restore();
    }

    // Button.
    const clickAt = at(1.2);
    const done = click && t >= clickAt + 0.08;
    const press = click ? pressAmount(t, clickAt) : 0;
    const btnIn = pop(sc, at(0.58), 0.85, "memantul");
    const btnH = 68 * S;
    const btnW = Math.min(colW, 252 * S);
    const btnY = land ? fy + fh - pad - btnH - 8 * S : y + 190 * S;
    const btnX = tx;
    const btnCy = btnY + btnH / 2;
    if (btnIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(btnIn * 2.2);
      ctx.translate(btnX + btnW / 2, btnCy);
      const sc2 = (0.86 + 0.14 * Math.min(1.06, btnIn)) * (1 - 0.05 * press);
      ctx.scale(sc2, sc2);
      const fill = done ? withAlpha(accent, theme.dark ? 0.22 : 0.14) : accent;
      fillRR(ctx, -btnW / 2, -btnH / 2, btnW, btnH, btnH / 2, fill);
      if (done) strokeRR(ctx, -btnW / 2 + 1, -btnH / 2 + 1, btnW - 2, btnH - 2, btnH / 2, withAlpha(accent, 0.5), 2);
      const label = done ? buttonDone : buttonLabel;
      const lSize = 25 * S;
      const lColor = done ? primary : inkOn(accent);
      if (done) {
        const tw = measureWidth(ctx, label, lSize, 650);
        const total = 26 * S + 12 * S + tw;
        drawCheck(ctx, -total / 2 + 13 * S, 0, 26 * S, lColor, 3.5 * S);
        drawText(ctx, label, -total / 2 + 26 * S + 12 * S, 1 * S, { size: lSize, weight: 650, color: lColor, baseline: "middle", maxWidth: btnW - 40 * S });
      } else {
        drawText(ctx, label, 0, 1 * S, { size: lSize, weight: 650, color: lColor, align: "center", baseline: "middle", maxWidth: btnW - 44 * S });
      }
      ctx.restore();
    }

    // Photo.
    const pIn = pop(sc, at(0.36), 0.9, "lembut");
    const photoRect = land
      ? { x: fx + fw - pad - fw * 0.44, y: fy + pad + 12, w: fw * 0.44, h: fh - pad * 2 - 24 }
      : { x: fx + pad, y: fy + fh - pad - (fh * 0.4), w: fw - pad * 2, h: fh * 0.4 };
    if (pIn > 0.002) {
      const cx = photoRect.x + photoRect.w / 2;
      const cy = photoRect.y + photoRect.h / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(pIn * 2.2);
      ctx.translate(cx, cy);
      const s = 0.88 + 0.12 * Math.min(1.04, pIn);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.3)";
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 16;
      fillRR(ctx, photoRect.x, photoRect.y, photoRect.w, photoRect.h, 26, "#20242f");
      ctx.restore();
      const kb = 1 + 0.05 * ease("ease-out", clamp01(t / Math.max(0.5, avail)));
      drawPhotoCover(ctx, img, photoRect.x, photoRect.y, photoRect.w, photoRect.h, { radius: 26, zoom: kb });
      strokeRR(ctx, photoRect.x + 1, photoRect.y + 1, photoRect.w - 2, photoRect.h - 2, 25, "rgba(255,255,255,0.14)", 1.5);
      ctx.restore();
    }

    // Cursor.
    if (click) drawClickCursor(sc, btnX + btnW * 0.66, btnCy + 4 * S, clickAt, { from: [btnX + btnW + 120, btnCy + 150], size: 62 * S, tint: accent });

    ctx.restore();
    void withAlpha;
    void H;
    closeScene(sc);
  },
});
