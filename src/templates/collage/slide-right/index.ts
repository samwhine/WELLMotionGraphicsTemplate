import { clamp01 } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, num, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { RenderContext, TemplateDef } from "../../../engine/types";
import { createSlideTemplate } from "../../_shared/collage-slide";

const base = createSlideTemplate("right");

/** Crisp white gallery frame + optional caption chip layered over the sliding photo. */
function drawSlideExtras(c: RenderContext): void {
  const { ctx, params, safe, u, theme } = c;
  const title = str(params, "title", "").trim();
  const caption = str(params, "caption", "").trim();
  const showBorder = bool(params, "border", false);
  if (!showBorder && !caption) return;

  const margin = Math.min(safe.w, safe.h) * 0.045;
  const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
  const fs = num(params, "fontSize", 100) / 100;
  const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
  const titleBand = title ? titleSize * 1.45 : 0;
  const stage = { x: area.x, y: area.y + titleBand, w: area.w, h: area.h - titleBand };
  const gap = Math.max(0, num(params, "gap", 16)) * u;
  const radius = Math.max(0, num(params, "radius", 30)) * u;
  const pad = bool(params, "frame", true) ? Math.max(10 * u, Math.min(gap, 28 * u)) : 0;
  const px = stage.x + pad;
  const py = stage.y + pad;
  const pw = stage.w - pad * 2;
  const ph = stage.h - pad * 2;
  const clipR = Math.max(0, Math.min(radius, pw / 2, ph / 2));

  if (showBorder) {
    const inset = Math.max(4 * u, Math.min(pw, ph) * 0.022);
    ctx.save();
    strokeRR(
      ctx,
      px + inset,
      py + inset,
      pw - inset * 2,
      ph - inset * 2,
      Math.max(0, clipR - inset * 0.5),
      "rgba(255,255,255,0.92)",
      Math.max(2, 4.5 * u),
    );
    ctx.restore();
  }

  if (caption) {
    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const entry = clamp01(local / Math.max(0.25, Math.min(0.7, timing.avail * 0.3)));
    const capIn = 1 - Math.pow(1 - entry, 3);
    const size = Math.min(28 * u * fs, Math.max(11, pw * 0.026));
    const padX = size * 1.05;
    const pillH = size * 2.15;
    const pillW = Math.min(pw - 40 * u, measureWidth(ctx, caption, size, 700) + padX * 2);
    const x = px + Math.max(22 * u, pw * 0.035);
    const y = py + ph - pillH - Math.max(22 * u, ph * 0.035);
    ctx.save();
    ctx.globalAlpha *= capIn;
    fillRR(ctx, x, y, pillW, pillH, pillH / 2, "rgba(8,10,16,0.56)");
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(x + padX * 0.95, y + pillH / 2, Math.max(2.5 * u, size * 0.15), 0, Math.PI * 2);
    ctx.fill();
    drawText(ctx, caption, x + padX * 1.75, y + pillH / 2 + 0.5 * u, {
      size,
      weight: 700,
      color: "#ffffff",
      baseline: "middle",
      maxWidth: Math.max(20 * u, pillW - padX * 2.1),
    });
    ctx.restore();
  }
}

export const collageSlideRight: TemplateDef = {
  ...base,
  schema: [
    ...base.schema,
    { key: "caption", label: "Caption (optional)", type: "text", group: "Content", placeholder: "Summer 2026" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: { ...base.defaults, caption: "", border: false },
  render(c) {
    base.render(c);
    drawSlideExtras(c);
  },
};
