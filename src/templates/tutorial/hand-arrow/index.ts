import { clamp01, ease, lerp } from "../../../engine/easing";
import {
  drawParagraph,
  drawText,
  fillCircle,
  fillRR,
  strokeRR,
  withAlpha,
} from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { drawPulseRing } from "../../_shared/design-kit";
import { closeScene, inkOn, openScene, pop, timeScale } from "../../_shared/social-kit";

interface Pt {
  x: number;
  y: number;
}

function quadAt(p0: Pt, c: Pt, p1: Pt, s: number): Pt {
  const u = 1 - s;
  return {
    x: u * u * p0.x + 2 * u * s * c.x + s * s * p1.x,
    y: u * u * p0.y + 2 * u * s * c.y + s * s * p1.y,
  };
}

/** Hand-drawn wobbly arrow drawn up to progress `p`. */
function drawHandArrow(ctx: CanvasRenderingContext2D, p0: Pt, c: Pt, p1: Pt, p: number, color: string, width: number): void {
  if (p <= 0.001) return;
  const steps = 34;
  const drawCurve = (offset: number, alpha: number, upTo: number) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * upTo;
      // Slight hand wobble along the curve.
      const wob = Math.sin(s * 17) * width * 0.35 * (1 - Math.abs(s - 0.5) * 1.2) + offset;
      const pt = quadAt(p0, c, p1, s);
      const tan = quadAt(p0, c, p1, Math.min(1, s + 0.01));
      const dx = tan.x - pt.x;
      const dy = tan.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const x = pt.x + nx * wob;
      const y = pt.y + ny * wob;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  };
  drawCurve(0, 1, p);
  drawCurve(width * 0.55, 0.35, p * 0.96);
  // Arrow head at the tip.
  const tip = quadAt(p0, c, p1, p);
  const near = quadAt(p0, c, p1, Math.max(0, p - 0.04));
  const ang = Math.atan2(tip.y - near.y, tip.x - near.x);
  const head = width * 4.6;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    const a = ang + Math.PI + side * 0.52;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + Math.cos(a) * head, tip.y + Math.sin(a) * head);
    ctx.stroke();
  }
  ctx.restore();
}

export const handArrow: TemplateDef = defineTemplate({
  id: "hand-arrow",
  name: "Hand drawn arrow",
  category: "tutorial",
  categoryLabel: "Tutorial",
  description: "A short note with a hand drawn arrow that draws itself towards the target button.",
  schema: [
    { key: "label", label: "Note text", type: "text", group: "Content" },
    { key: "note", label: "Description", type: "textarea", group: "Content" },
    { key: "targetLabel", label: "Target labels", type: "text", group: "Content" },
    { key: "flip", label: "Arrow direction from bottom right", type: "boolean", group: "Style" },
    { key: "tape", label: "Tape strip on note", type: "boolean", group: "Style" },
    { key: "pulse", label: "Target pulse ring", type: "boolean", group: "Style" },
  ],
  defaults: {
    label: "Don't forget!",
    note: "Press this button to save your work.",
    targetLabel: "Save",
    flip: false,
    tape: true,
    pulse: true,
    duration: 4.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.5 : 0.9, { panel: false, maxW: 0.94, maxH: 0.92 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 2.8);
    const at = (s: number) => s * ts;
    const label = str(c.params, "label", "");
    const note = str(c.params, "note", "");
    const targetLabel = str(c.params, "targetLabel", "Save");
    const flip = c.params.flip === true;
    const tape = bool(c.params, "tape", true);
    const pulse = bool(c.params, "pulse", true);

    const noteCard = land ? { x: 96, y: 108, w: 470, h: 204 } : { x: 100, y: 250, w: 760, h: 214 };
    const target = land ? { x: 596, y: 420, w: 288, h: 100 } : { x: 486, y: 790, w: 372, h: 108 };
    const horiz = !flip;
    const p0: Pt = horiz ? { x: noteCard.x + noteCard.w - 24, y: noteCard.y + noteCard.h - 6 } : { x: noteCard.x + 60, y: noteCard.y + noteCard.h - 6 };
    const ctrl: Pt = horiz ? { x: p0.x + 66, y: p0.y + 196 } : { x: p0.x + 150, y: p0.y + 150 };
    const p1: Pt = horiz ? { x: target.x - 16, y: target.y + 22 } : { x: target.x + 18, y: target.y - 6 };

    // Target button first (under the arrow tip).
    const tPop = pop(sc, at(0.82), 0.85, "memantul");
    const tcx = target.x + target.w / 2;
    const tcy = target.y + target.h / 2;
    ctx.save();
    ctx.globalAlpha *= clamp01(tPop * 2.4);
    ctx.translate(tcx, tcy);
    const tscl = 0.8 + 0.2 * Math.min(1.07, Math.max(0, tPop));
    ctx.scale(tscl, tscl);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    fillRR(ctx, -target.w / 2, -target.h / 2, target.w, target.h, 26, accent);
    ctx.restore();
    drawText(ctx, targetLabel, 0, 2, { size: 30 * S, weight: 650, color: inkOn(accent), align: "center", baseline: "middle", maxWidth: target.w - 44 });
    ctx.restore();
    if (pulse && t >= at(0.82)) drawPulseRing(ctx, tcx, tcy, Math.max(target.w, target.h) * 0.5, t - at(0.82), accent, 3.5, 1.5);

    // Notebook-style card.
    const nPop = pop(sc, at(0.05), 0.92, "tegang");
    if (nPop > 0.002) {
      const cx = noteCard.x + noteCard.w / 2;
      const cy = noteCard.y + noteCard.h / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(nPop * 2.2);
      ctx.translate(cx, cy);
      ctx.rotate((1 - ease("expo-out", clamp01(nPop))) * -0.04 + 0.012 * Math.sin(t * 1.4));
      const s = 0.86 + 0.14 * Math.min(1.04, nPop);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.3)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      fillRR(ctx, noteCard.x, noteCard.y, noteCard.w, noteCard.h, 24, theme.surfaceSolid);
      ctx.restore();
      // Warm paper-like panel that follows the theme.
      fillRR(ctx, noteCard.x, noteCard.y, noteCard.w, noteCard.h, 24, theme.isGlass ? "rgba(24,26,36,0.82)" : theme.dark ? "#1c2030" : "#fffdf5");
      strokeRR(ctx, noteCard.x + 1, noteCard.y + 1, noteCard.w - 2, noteCard.h - 2, 23, theme.border, 2);
      // Tape strip on top.
      if (tape) {
        ctx.save();
        ctx.translate(cx, noteCard.y);
        ctx.rotate(-0.035);
        fillRR(ctx, -58, -14, 116, 28, 6, withAlpha(accent, 0.7));
        ctx.restore();
      }

      const pad = 32;
      const lSize = 33 * S;
      drawText(ctx, label, noteCard.x + pad, noteCard.y + pad + 6, {
        size: lSize,
        weight: 700,
        color: primary,
        baseline: "top",
        maxWidth: noteCard.w - pad * 2,
      });
      drawParagraph(ctx, note, noteCard.x + pad, noteCard.y + pad + lSize * 1.5, {
        size: 23 * S,
        weight: 500,
        color: muted,
        maxWidth: noteCard.w - pad * 2,
        lineHeight: 23 * S * 1.42,
        maxLines: 2,
      });
      ctx.restore();
    }

    // Arrow draws itself, then the target pops.
    const ap = ease("ease-in-out", clamp01((t - at(0.24)) / (at(1.02) - at(0.24))));
    drawHandArrow(ctx, p0, ctrl, p1, ap, accent, Math.max(4, 6.5 * S));
    // Arrow tip emphasis dot.
    if (ap > 0.98) fillCircle(ctx, p1.x, p1.y, 5.5 * S, accent);

    void lerp;
    void H;
    closeScene(sc);
  },
});
