import { clamp, clamp01, ease } from "../../../engine/easing";
import {
  drawParagraph,
  drawText,
  fillCircle,
  fillRR,
  linearGradient,
  measureWidth,
  strokeRR,
  withAlpha,
  wrapLines,
} from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, openScene, pop, timeScale } from "../../_shared/social-kit";

export const magnifier: TemplateDef = defineTemplate({
  id: "magnifier",
  name: "Magnifying glass",
  category: "tutorial",
  categoryLabel: "Tutorial",
  description: "The magnifying glass moves in and enlarges part of the text of the example document, complete with zoom labels.",
  schema: [
    { key: "docTitle", label: "Document title", type: "text", group: "Content" },
    { key: "docText", label: "Fill out the document", type: "textarea", group: "Content" },
    { key: "lensLabel", label: "Magnifying glass label", type: "text", group: "Content" },
    { key: "zoom", label: "Magnification", type: "slider", group: "Style", min: 1.3, max: 2.6, step: 0.05 },
    { key: "eyebrow", label: "Document tag", type: "text", group: "Content", placeholder: "DOCUMENT" },
    { key: "lensSize", label: "Lens size", type: "slider", group: "Style", min: 0.6, max: 1.3, step: 0.05 },
  ],
  defaults: {
    docTitle: "Quick guide",
    docText:
      "Set the position, scale and rotation of each layer directly on the canvas. Use keyframes to create gradual movements, then export in MP4, transparent WebM, or PNG sequences.",
    lensLabel: "Zoom in on details",
    zoom: 1.9,
    eyebrow: "DOCUMENT",
    lensSize: 1,
    duration: 5.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.4,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.38 : 0.82, { panel: true, maxW: 0.92, maxH: 0.9, radius: 44 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, spring } = sc;
    const ts = timeScale(avail, 3.2);
    const at = (s: number) => s * ts;
    const docTitle = str(c.params, "docTitle", "");
    const docText = str(c.params, "docText", "");
    const lensLabel = str(c.params, "lensLabel", "").trim();
    const zoom = clamp(num(c.params, "zoom", 1.9), 1.3, 2.6);
    const eyebrow = str(c.params, "eyebrow", "DOCUMENT").trim();
    const lensScale = clamp(num(c.params, "lensSize", 1), 0.6, 1.3);

    const padX = 78;
    const docW = W - padX * 2;
    const titleSize = 44 * S;
    const bodySize = 27 * S;
    const bodyTop = 168 * S;
    const bodyLH = bodySize * 1.62;
    const lines = wrapLines(ctx, docText, docW, bodySize, 500).slice(0, 10);

    const drawDoc = () => {
      // Eyebrow chip.
      if (eyebrow) {
        const ebSize = 15 * S;
        const ebW = Math.min(docW, Math.max(104 * S, measureWidth(ctx, eyebrow, ebSize, 700) + 56 * S));
        fillRR(ctx, padX, 58 * S, ebW, 30 * S, 15 * S, withAlpha(accent, 0.16));
        drawText(ctx, eyebrow, padX + ebW / 2, 73 * S + 1, { size: ebSize, weight: 700, color: accent, align: "center", baseline: "middle", tracking: 1.6 * S, maxWidth: ebW - 24 * S });
      }
      drawText(ctx, docTitle, padX, 104 * S, { size: titleSize, weight: 700, color: primary, baseline: "top", maxWidth: docW, tracking: -0.6 * S });
      fillRR(ctx, padX, 108 * S + titleSize * 1.32, 72 * S, 5 * S, 2.5 * S, accent);
      for (let i = 0; i < lines.length; i++) {
        drawText(ctx, lines[i], padX, bodyTop + i * bodyLH, {
          size: bodySize,
          weight: 500,
          color: i === 0 ? withAlpha(primary, 0.94) : withAlpha(primary, 0.72),
          baseline: "top",
          maxWidth: docW,
        });
      }
      // Footer meta row.
      const footY = bodyTop + lines.length * bodyLH + 28 * S;
      fillRR(ctx, padX, footY, docW, 1.5, 1, withAlpha(muted, 0.3));
      fillCircle(ctx, padX + 12 * S, footY + 34 * S, 9 * S, withAlpha(accent, 0.8));
      fillRR(ctx, padX + 30 * S, footY + 28 * S, 150 * S, 12 * S, 6 * S, withAlpha(muted, 0.4));
      fillRR(ctx, padX + docW - 110 * S, footY + 28 * S, 110 * S, 12 * S, 6 * S, withAlpha(muted, 0.28));
    };

    // Document enters from below.
    const docIn = ease("expo-out", clamp01((t - at(0.04)) / 0.5));
    ctx.save();
    ctx.globalAlpha *= clamp01((t - at(0.04)) / 0.25);
    ctx.translate(0, (1 - docIn) * 26);
    drawDoc();
    ctx.restore();

    // Focus point: middle of the second body line (where the lens looks).
    const focusLine = Math.min(1, Math.max(0, lines.length - 1));
    const focusText = lines[focusLine] ?? "";
    const focusW = measureWidth(ctx, focusText, bodySize, 500);
    const focusX = padX + Math.min(focusW * 0.45, docW * 0.36);
    const focusY = bodyTop + focusLine * bodyLH + bodySize * 0.55;

    // Base tint underline at the focus point so the user sees what is magnified.
    const pulse = 0.45 + 0.25 * Math.sin(t * 3.2);
    fillRR(ctx, focusX - focusW * 0.36, focusY + bodySize * 0.62, focusW * 0.72, 4 * S, 2 * S, withAlpha(accent, 0.55 * pulse + 0.2));

    // Lens.
    const lensIn = pop(sc, at(0.62), 1.0, spring);
    if (lensIn > 0.002) {
      const R = Math.min(W * 0.19, H * 0.2, 172 * S) * lensScale;
      const targetLx = land ? W * 0.63 : W * 0.56;
      const targetLy = bodyTop + lines.length * bodyLH * 0.48;
      const startX = W + R * 1.2;
      const startY = H + R * 0.8;
      const e = ease("expo-out", clamp01(lensIn));
      const lx = startX + (targetLx - startX) * e + Math.sin(t * 1.3) * 5 * S * clamp01((lensIn - 0.4) * 2);
      const ly = startY + (targetLy - startY) * e + Math.cos(t * 1.1) * 4 * S * clamp01((lensIn - 0.4) * 2);

      // Handle behind the lens (bottom-right, 45deg).
      const hAng = Math.PI / 4;
      const hx0 = lx + Math.cos(hAng) * (R * 0.98);
      const hy0 = ly + Math.sin(hAng) * (R * 0.98);
      const hx1 = lx + Math.cos(hAng) * (R * 1.72);
      const hy1 = ly + Math.sin(hAng) * (R * 1.72);
      ctx.save();
      ctx.globalAlpha *= clamp01(lensIn * 2.2);
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.strokeStyle = "#2c3242";
      ctx.lineWidth = R * 0.24;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx0, hy0);
      ctx.lineTo(hx1, hy1);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= clamp01(lensIn * 2.2);
      ctx.strokeStyle = "#4a546c";
      ctx.lineWidth = R * 0.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx0 + R * 0.05, hy0 - R * 0.02);
      ctx.lineTo(hx1 - R * 0.16, hy1 - R * 0.16);
      ctx.stroke();
      ctx.restore();

      // Magnified view.
      ctx.save();
      ctx.globalAlpha *= clamp01(lensIn * 2.2);
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 20;
      ctx.beginPath();
      ctx.arc(lx, ly, R, 0, Math.PI * 2);
      ctx.fillStyle = sc.glass ? "#141824" : sc.light ? "#ffffff" : "#12151e";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= clamp01(lensIn * 2.2);
      ctx.beginPath();
      ctx.arc(lx, ly, R - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = sc.glass ? "#141824" : sc.light ? "#ffffff" : "#12151e";
      ctx.fillRect(lx - R, ly - R, R * 2, R * 2);
      ctx.translate(lx, ly);
      ctx.scale(zoom, zoom);
      ctx.translate(-focusX, -focusY);
      drawDoc();
      // Soft glare inside the glass.
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= clamp01(lensIn * 2.2);
      // Lens rim (metallic gradient).
      const rim = linearGradient(ctx, lx - R, ly - R, lx + R, ly + R, [
        [0, "#f2f5fb"],
        [0.35, "#9aa5bd"],
        [0.65, "#4a5368"],
        [1, "#c9d2e4"],
      ]);
      ctx.beginPath();
      ctx.arc(lx, ly, R + R * 0.035, 0, Math.PI * 2);
      ctx.strokeStyle = rim;
      ctx.lineWidth = R * 0.085;
      ctx.stroke();
      // Inner glass rim.
      ctx.beginPath();
      ctx.arc(lx, ly, R - R * 0.03, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = R * 0.025;
      ctx.stroke();
      // Glare arc top-left.
      ctx.beginPath();
      ctx.arc(lx, ly, R * 0.78, Math.PI * 1.08, Math.PI * 1.42);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = R * 0.06;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();

      // Zoom badge.
      const bp = clamp01((lensIn - 0.55) * 3);
      if (bp > 0.002) {
        const bx = lx + R * 0.62;
        const by = ly - R * 0.7;
        ctx.save();
        ctx.globalAlpha *= bp;
        ctx.translate(bx, by);
        ctx.scale(0.8 + 0.2 * bp, 0.8 + 0.2 * bp);
        fillRR(ctx, -40 * S, -22 * S, 80 * S, 44 * S, 22 * S, accent);
        drawText(ctx, `${zoom.toFixed(1).replace(".", ",")}×`, 0, 1, { size: 22 * S, weight: 700, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 68 * S });
        ctx.restore();
      }

      // Label pill near the lens.
      if (lensLabel) {
        const lp = clamp01((lensIn - 0.45) * 2.4);
        if (lp > 0.002) {
          const ls = 22 * S;
          const lw = Math.min(W - 40, measureWidth(ctx, lensLabel, ls, 600) + 44 * S);
          const lh = 46 * S;
          const lxPos = clamp(lx - lw / 2, 24, W - lw - 24);
          const lyPos = clamp(ly + R + 26 * S, 0, H - lh - 18);
          ctx.save();
          ctx.globalAlpha *= lp;
          fillRR(ctx, lxPos, lyPos, lw, lh, lh / 2, sc.glass ? "rgba(20,22,32,0.85)" : sc.dark ? "#1d2233" : "#ffffff");
          strokeRR(ctx, lxPos + 1, lyPos + 1, lw - 2, lh - 2, lh / 2 - 1, sc.theme.border, 1.5);
          drawText(ctx, lensLabel, lxPos + 22 * S, lyPos + lh / 2 + 1, { size: ls, weight: 600, color: primary, baseline: "middle", maxWidth: lw - 40 * S });
          ctx.restore();
        }
      }
    }
    void drawParagraph;
    closeScene(sc);
  },
});
