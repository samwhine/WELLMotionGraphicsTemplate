import { clamp01, ease } from "../../../engine/easing";
import {
  drawParagraph,
  drawPhotoCover,
  drawText,
  fillCircle,
  fillRR,
  linearGradient,
  roundRectPath,
  strokeRR,
  withAlpha,
} from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, openScene, pop, reveal, timeScale } from "../../_shared/social-kit";

export const laptopMockup: TemplateDef = defineTemplate({
  id: "laptop-mockup",
  name: "Mockup laptop",
  category: "mockup",
  categoryLabel: "Mockup",
  description: "Mockup laptop generik dengan layar foto, url bar, judul di atas, dan subjudul.",
  schema: [
    { key: "photo", label: "Foto layar", type: "image", group: "Konten" },
    { key: "url", label: "URL di layar", type: "text", group: "Konten", placeholder: "kamu.id/karya" },
    { key: "title", label: "Judul", type: "text", group: "Konten" },
    { key: "subtitle", label: "Subjudul", type: "textarea", group: "Konten" },
  ],
  defaults: {
    photo: "",
    url: "kamu.id/karya",
    title: "Karya kamu, tampil maksimal",
    subtitle: "Satu tampilan rapi untuk portofolio, presentasi, dan demo produk.",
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
    const sc = openScene(c, land ? 1.5 : 0.86, { panel: false, maxW: 0.94, maxH: 0.9 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, spring, theme } = sc;
    const ts = timeScale(avail, 2.7);
    const at = (s: number) => s * ts;
    const img = c.assets.getImage(str(c.params, "photo", ""));
    const url = str(c.params, "url", "");
    const title = str(c.params, "title", "");
    const subtitle = str(c.params, "subtitle", "");

    const lw = land ? 640 : 840;
    const lh = lw * 0.6;
    const lx = (W - lw) / 2;
    const ly = land ? 228 : 96;
    const baseH = lw * 0.036;
    const baseY = ly + lh + baseH * 0.35;

    // Headline block.
    const titleSize = (land ? 54 : 56) * S;
    const subSize = (land ? 25 : 27) * S;
    const textW = land ? 880 : W - 150;
    const textY = land ? 48 : ly + lh + baseH + 62;
    const tIn = reveal(t, at(0.28), 0.45);
    if (tIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= tIn;
      ctx.translate(0, (1 - tIn) * 22);
      drawText(ctx, title, W / 2, textY, { size: titleSize, weight: 700, color: primary, align: "center", baseline: "top", maxWidth: textW, tracking: -0.8 * S });
      if (subtitle) {
        drawParagraph(ctx, subtitle, W / 2, textY + titleSize * 1.28, {
          size: subSize,
          weight: 450,
          color: muted,
          maxWidth: textW,
          lineHeight: subSize * 1.4,
          align: "center",
          maxLines: 2,
        });
      }
      ctx.restore();
    }

    // Laptop.
    const pin = pop(sc, at(0.05), 0.95, spring);
    if (pin > 0.002) {
      const lidR = 26;
      ctx.save();
      // Ground shadow.
      ctx.save();
      ctx.globalAlpha *= clamp01(pin * 2) * 0.34;
      const shGrad = ctx.createRadialGradient(W / 2, baseY + baseH + 14, 0, W / 2, baseY + baseH + 14, lw * 0.55);
      shGrad.addColorStop(0, "rgba(0,0,0,0.55)");
      shGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, baseY + baseH + 14, lw * 0.56, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.globalAlpha *= clamp01(pin * 2.4);
      ctx.translate(W / 2, baseY);
      const s = 0.9 + 0.1 * Math.min(1.04, pin);
      ctx.scale(s, s);
      ctx.rotate((1 - ease("expo-out", clamp01(pin))) * 0.04);
      // Kembalikan koordinat lokal scene setelah pivot di tengah bawah laptop.
      ctx.translate(-W / 2, -baseY + (1 - ease("expo-out", clamp01(pin))) * 60);

      // Lid body.
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.32)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 16;
      fillRR(ctx, lx, ly, lw, lh, lidR, "#0d0f15");
      ctx.restore();
      const bodyGrad = linearGradient(ctx, lx, ly, lx + lw, ly + lh, [
        [0, "#2c303c"],
        [0.5, "#12141b"],
        [1, "#22262f"],
      ]);
      fillRR(ctx, lx, ly, lw, lh, lidR, bodyGrad);
      strokeRR(ctx, lx + 1.5, ly + 1.5, lw - 3, lh - 3, lidR - 1.5, "rgba(255,255,255,0.14)", 2);

      // Screen.
      const inset = lw * 0.022;
      const sx = lx + inset;
      const sy = ly + inset;
      const sw = lw - inset * 2;
      const sh = lh - inset * 2;
      fillRR(ctx, sx, sy, sw, sh, 14, "#06080d");
      ctx.save();
      roundRectPath(ctx, sx, sy, sw, sh, 12);
      ctx.clip();
      const kb = 1 + 0.06 * ease("ease-out", clamp01(t / Math.max(0.5, avail)));
      drawPhotoCover(ctx, img, sx, sy, sw, sh, { zoom: kb });
      // top scrim + url pill
      const topG = linearGradient(ctx, 0, sy, 0, sy + sh * 0.3, [
        [0, "rgba(6,8,14,0.42)"],
        [1, "rgba(6,8,14,0)"],
      ]);
      ctx.fillStyle = topG;
      ctx.fillRect(sx, sy, sw, sh * 0.3);
      if (url) {
        const pillH = 34 * S;
        const pillW = Math.min(sw * 0.56, 300 * S);
        const pillX = sx + sw / 2 - pillW / 2;
        const pillY = sy + 16 * S;
        fillRR(ctx, pillX, pillY, pillW, pillH, pillH / 2, "rgba(12,14,22,0.62)");
        strokeRR(ctx, pillX + 1, pillY + 1, pillW - 2, pillH - 2, pillH / 2, "rgba(255,255,255,0.18)", 1.5);
        fillCircle(ctx, pillX + pillH * 0.55, pillY + pillH / 2, pillH * 0.13, accent);
        drawText(ctx, url, pillX + pillH * 1.0, pillY + pillH / 2 + 1, {
          size: 17 * S,
          weight: 500,
          color: "rgba(255,255,255,0.92)",
          baseline: "middle",
          maxWidth: pillW - pillH * 1.35,
        });
      }
      // Camera dot in top bezel.
      ctx.restore();
      fillCircle(ctx, W / 2, ly + inset * 0.5 + 0.5, Math.max(1.5, lw * 0.004), "#1c2230");

      // Hinge + base.
      fillRR(ctx, lx + lw * 0.08, baseY - 3, lw * 0.84, 6, 3, "#1a1d26");
      ctx.beginPath();
      ctx.moveTo(lx - lw * 0.035, baseY + 2);
      ctx.lineTo(lx + lw + lw * 0.035, baseY + 2);
      ctx.quadraticCurveTo(lx + lw + lw * 0.045, baseY + 2, lx + lw + lw * 0.038, baseY + baseH * 0.55);
      ctx.lineTo(lx + lw + lw * 0.022, baseY + baseH);
      ctx.quadraticCurveTo(lx + lw + lw * 0.016, baseY + baseH + 3, lx + lw + lw * 0.004, baseY + baseH + 3);
      ctx.lineTo(lx - lw * 0.004, baseY + baseH + 3);
      ctx.quadraticCurveTo(lx - lw * 0.016, baseY + baseH + 3, lx - lw * 0.022, baseY + baseH);
      ctx.lineTo(lx - lw * 0.038, baseY + baseH * 0.55);
      ctx.quadraticCurveTo(lx - lw * 0.045, baseY + 2, lx - lw * 0.035, baseY + 2);
      ctx.closePath();
      const baseGrad = linearGradient(ctx, 0, baseY, 0, baseY + baseH + 3, [
        [0, "#3a3f4c"],
        [0.35, "#232733"],
        [1, "#151821"],
      ]);
      ctx.fillStyle = baseGrad;
      ctx.fill();
      // Notch.
      fillRR(ctx, W / 2 - lw * 0.075, baseY + 2, lw * 0.15, baseH * 0.38, baseH * 0.2, "#10121a");
      ctx.restore();
    }

    void H;
    void withAlpha;
    closeScene(sc);
  },
});
