import { clamp, clamp01, ease, segment } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  chartFrame,
  drawEmptyState,
  formatNum,
  gridColor,
  niceMax,
  parseLabels,
  parseNums,
} from "../../_shared/chart-utils";

/** Smooth path through points using quadratic midpoints (no overshoot). */
function traceSmooth(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) return;
  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/** Value of the linear segment between points at a given x. */
function valueYAt(pts: { x: number; y: number }[], x: number): number {
  if (pts.length === 0) return 0;
  if (x <= pts[0].x) return pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i].x) {
      const a = pts[i - 1];
      const b = pts[i];
      const t = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
      return a.y + (b.y - a.y) * t;
    }
  }
  return pts[pts.length - 1].y;
}

export const areaChart: TemplateDef = defineTemplate({
  id: "area-chart",
  name: "Chart area",
  category: "chart",
  categoryLabel: "Chart",
  description: "Area graph with a progressively revealed gradient fill, scan lines that follow the curve, peak markers, and a pulsating final point.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "data", label: "Data (comma separated)", type: "text", group: "Content", help: "Example: 12, 28, 22, 46, 58, 51, 78, 92" },
    { key: "labels", label: "Label (comma separated)", type: "text", group: "Content", help: "Example: Jan, Feb, Mar, Apr, May, Jun, Jul, Aug" },
    { key: "suffix", label: "Value suffix", type: "text", group: "Content", help: "For example % or rb" },
    { key: "showGrid", label: "Show grid & axes", type: "boolean", group: "Content" },
    { key: "showPeak", label: "Highlight peak values", type: "boolean", group: "Content" },
    { key: "ticks", label: "Grid line count", type: "slider", group: "Content", min: 2, max: 8, step: 1 },
    { key: "lineWidth", label: "Curve thickness", type: "slider", group: "Style", min: 0.5, max: 2, step: 0.05 },
  ],
  defaults: {
    title: "Audience Growth",
    data: "12, 28, 22, 46, 58, 51, 78, 92",
    labels: "Jan, Feb, Mar, Apr, May, Jun, Jul, Aug",
    suffix: " rb",
    showGrid: true,
    showPeak: true,
    ticks: 4,
    lineWidth: 1,
    duration: 5.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const ctx = c.ctx;
    const u = c.u;
    const theme = c.theme;
    const fs = fontScale(c.params);
    const spring = str(c.params, "spring", "lembut");
    const NOMINAL = 2.5;
    const frame = chartFrame(c, timing, NOMINAL, str(c.params, "title", ""));
    const { body, lt } = frame;

    const values = parseNums(str(c.params, "data", "")).slice(0, 24);
    if (values.length === 0) {
      drawEmptyState(ctx, body, theme, u);
      return;
    }
    const labels = parseLabels(str(c.params, "labels", ""));
    const suffix = str(c.params, "suffix", "");
    const showGrid = bool(c.params, "showGrid", true);
    const showPeak = bool(c.params, "showPeak", true);
    const tickCount = clamp(Math.round(num(c.params, "ticks", 4)), 2, 8);
    const curveWidth = clamp(num(c.params, "lineWidth", 1), 0.3, 2.5);
    const accent = theme.accent;
    const textCol = frame.textCol;

    const axisSize = clamp(19 * u * fs, 12 * u, 26 * u);
    const labelSize = clamp(21 * u * fs, 13 * u, 28 * u);
    const valueSize = clamp(22 * u * fs, 14 * u, 30 * u);

    const rawMax = Math.max(...values, 0);
    const rawMin = Math.min(...values, 0);
    const maxVal = niceMax(Math.max(rawMax, 0.0001));
    const minVal = rawMin < 0 ? -niceMax(-rawMin) : 0;
    const range = Math.max(0.0001, maxVal - minVal);

    const yAxisW = showGrid ? measureWidth(ctx, formatNum(Math.max(Math.abs(maxVal), Math.abs(minVal))), axisSize, 500) + 18 * u : 0;
    const plotLeft = body.x + yAxisW;
    const plotRight = body.x + body.w - 14 * u;
    const plotW = Math.max(40 * u, plotRight - plotLeft);
    const topPad = 30 * u;
    const plotTop = body.y + topPad;
    const plotBottom = body.y + body.h - labelSize * 1.8;
    const plotH = Math.max(30 * u, plotBottom - plotTop);
    const baseY = plotBottom - ((0 - minVal) / range) * plotH;

    const n = values.length;
    const pts = values.map((v, i) => ({
      x: plotLeft + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW),
      y: plotBottom - ((v - minVal) / range) * plotH,
    }));

    // Axis + grid.
    const axisAlpha = clamp01(lt / 0.4);
    if (showGrid) {
      const ticks = tickCount;
      ctx.save();
      ctx.lineWidth = Math.max(1, 1.5 * u);
      for (let k = 0; k <= ticks; k++) {
        const v = minVal + (range * k) / ticks;
        const y = plotBottom - (plotH * k) / ticks;
        if (k > 0) {
          ctx.strokeStyle = gridColor(theme);
          ctx.globalAlpha = axisAlpha;
          ctx.beginPath();
          ctx.moveTo(plotLeft, y);
          ctx.lineTo(plotLeft + plotW, y);
          ctx.stroke();
        }
        ctx.globalAlpha = axisAlpha;
        const dec = range < 8 ? 1 : 0;
        drawText(ctx, formatNum(v, dec), plotLeft - 14 * u, y, {
          size: axisSize,
          weight: 500,
          color: theme.muted,
          align: "right",
          baseline: "middle",
        });
      }
      ctx.restore();
    }

    // Reveal progress (area, line, scan head).
    const DRAW_START = 0.12;
    const DRAW_LEN = 1.3;
    const progress = ease("ease-in-out", segment(lt, DRAW_START, DRAW_START + DRAW_LEN));
    const clipX = plotLeft + plotW * progress + 1;

    // Gradient area under the curve.
    if (progress > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft - 10 * u, body.y - 12 * u, clipX - plotLeft + 10 * u, body.h + 24 * u);
      ctx.clip();
      traceSmooth(ctx, pts);
      ctx.lineTo(pts[n - 1].x, baseY);
      ctx.lineTo(pts[0].x, baseY);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, plotTop, 0, Math.max(baseY, plotTop + 1));
      areaGrad.addColorStop(0, withAlpha(accent, 0.46));
      areaGrad.addColorStop(0.55, withAlpha(accent, 0.18));
      areaGrad.addColorStop(1, withAlpha(accent, 0.02));
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Second, brighter band hugging the curve for depth.
      traceSmooth(ctx, pts);
      ctx.lineTo(pts[n - 1].x, baseY);
      ctx.closePath();
      const bandGrad = ctx.createLinearGradient(0, plotTop, 0, plotTop + plotH * 0.5);
      bandGrad.addColorStop(0, withAlpha(accent, 0.3));
      bandGrad.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = bandGrad;
      ctx.fill();
      ctx.restore();
    }

    // Curve stroke.
    if (progress > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft - 8 * u, body.y - 14 * u, clipX - plotLeft + 8 * u, body.h + 28 * u);
      ctx.clip();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.shadowColor = withAlpha(accent, 0.45);
      ctx.shadowBlur = 22 * u * (0.5 + 0.5 * curveWidth);
      ctx.shadowOffsetY = 7 * u;
      traceSmooth(ctx, pts);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5.5 * u * curveWidth;
      ctx.stroke();
      ctx.restore();
    }

    // X labels.
    for (let i = 0; i < n; i++) {
      const frac = n === 1 ? 0 : i / (n - 1);
      const lblAlpha = clamp01((lt - DRAW_START - frac * DRAW_LEN * 0.9) / 0.25);
      const lbl = labels[i] ?? "";
      const isLast = i === n - 1;
      if (lbl && lblAlpha > 0.01) {
        drawText(ctx, lbl, pts[i].x, plotBottom + 16 * u, {
          size: labelSize,
          weight: isLast ? 700 : 500,
          color: isLast ? textCol : theme.muted,
          align: n === 1 ? "center" : i === 0 ? "left" : isLast ? "right" : "center",
          baseline: "top",
          maxWidth: (plotW / Math.max(1, n - 1)) * 1.7,
          alpha: lblAlpha,
        });
      }
    }

    // Data dots (follow the reveal).
    for (let i = 0; i < n; i++) {
      const frac = n === 1 ? 0 : i / (n - 1);
      const appearAt = DRAW_START + frac * DRAW_LEN * 0.94;
      const s = springProgress(lt, appearAt, spring, 0.9);
      if (s <= 0.01) continue;
      const isLast = i === n - 1;
      const r = (isLast ? 10 : 6.5) * u * Math.min(1.15, s);
      ctx.save();
      ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.35)" : "rgba(20,24,40,0.18)";
      ctx.shadowBlur = 10 * u;
      ctx.shadowOffsetY = 3 * u;
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
      ctx.fillStyle = isLast ? accent : theme.surfaceSolid;
      ctx.fill();
      ctx.restore();
      if (!isLast) {
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, Math.max(1.5, r * 0.55), 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
        ctx.strokeStyle = theme.surfaceSolid;
        ctx.lineWidth = 4 * u;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, r * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = theme.surfaceSolid;
        ctx.fill();
      }
    }

    // Pulsing halo around the last point once the area has settled.
    const settleAt = DRAW_START + DRAW_LEN;
    if (lt > settleAt) {
      const pt = lt - settleAt;
      const cycle = (pt * 0.9) % 1;
      ctx.save();
      ctx.globalAlpha *= (1 - cycle) * 0.55 * clamp01(pt / 0.25);
      ctx.beginPath();
      ctx.arc(pts[n - 1].x, pts[n - 1].y, (11 + 26 * cycle) * u, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5 * u;
      ctx.stroke();
      ctx.restore();
    }

    // Scan line head while the area is still drawing.
    if (progress > 0.004 && progress < 0.996) {
      const headX = plotLeft + plotW * progress;
      const headY = valueYAt(pts, headX);
      ctx.save();
      ctx.globalAlpha *= clamp01(progress / 0.06);
      // Vertical scan line.
      const scanGrad = ctx.createLinearGradient(0, headY, 0, baseY);
      scanGrad.addColorStop(0, withAlpha(accent, 0.55));
      scanGrad.addColorStop(1, withAlpha(accent, 0));
      ctx.strokeStyle = scanGrad;
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(headX, baseY);
      ctx.stroke();
      // Glowing head.
      ctx.shadowColor = withAlpha(accent, 0.7);
      ctx.shadowBlur = 18 * u;
      ctx.beginPath();
      ctx.arc(headX, headY, 8.5 * u, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(headX, headY, 4 * u, 0, Math.PI * 2);
      ctx.fillStyle = theme.surfaceSolid;
      ctx.fill();
      ctx.restore();
    }

    // Peak callout pill.
    if (showPeak) {
      let peakIdx = 0;
      for (let i = 1; i < n; i++) if (values[i] > values[peakIdx]) peakIdx = i;
      const frac = n === 1 ? 0 : peakIdx / (n - 1);
      const peakAt = DRAW_START + DRAW_LEN * frac + 0.2;
      const pp = Math.max(0, Math.min(1.1, springProgress(lt, peakAt, spring, 0.9)));
      if (pp > 0.01) {
        const peak = pts[peakIdx];
        const dec = Number.isInteger(values[peakIdx]) ? 0 : 1;
        const txt = `${formatNum(values[peakIdx], dec)}${suffix}`;
        const tw = measureWidth(ctx, txt, valueSize, 750);
        const padX = 16 * u;
        const bw = clamp(tw + padX * 2, 70 * u, body.w * 0.6);
        const bh = valueSize * 2.05;
        const bx = clamp(peak.x - bw / 2, body.x, body.x + body.w - bw);
        let by = peak.y - bh - 24 * u;
        if (by < body.y - 4 * u) by = peak.y + 24 * u;
        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2);
        ctx.scale(pp, pp);
        ctx.translate(-(bx + bw / 2), -(by + bh / 2));
        ctx.globalAlpha *= clamp01(pp * 2);
        // Caret pointing at the peak point.
        ctx.beginPath();
        const caretUp = by < peak.y;
        const caretY = caretUp ? by + bh : by;
        ctx.moveTo(peak.x - 9 * u, caretY);
        ctx.lineTo(peak.x + 9 * u, caretY);
        ctx.lineTo(peak.x, caretY + (caretUp ? -8 * u : 8 * u));
        ctx.closePath();
        ctx.fillStyle = theme.surfaceSolid;
        ctx.fill();
        ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.35)" : "rgba(20,24,40,0.16)";
        ctx.shadowBlur = 16 * u;
        ctx.shadowOffsetY = 5 * u;
        fillRR(ctx, bx, by, bw, bh, bh / 2, theme.surfaceSolid);
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.beginPath();
        ctx.roundRect(bx + 1.5, by + 1.5, bw - 3, bh - 3, (bh - 3) / 2);
        ctx.strokeStyle = withAlpha(accent, 0.85);
        ctx.lineWidth = 2.5 * u;
        ctx.stroke();
        drawText(ctx, txt, bx + bw / 2, by + bh / 2 + valueSize * 0.03, {
          size: valueSize,
          weight: 750,
          color: textCol,
          align: "center",
          baseline: "middle",
          maxWidth: bw - padX * 2,
        });
        ctx.restore();
      }
    }
  },
});
