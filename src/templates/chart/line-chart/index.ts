import { drawText, measureWidth, withAlpha } from "../../../engine/draw";
import { clamp, clamp01, ease, segment } from "../../../engine/easing";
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
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}

export const lineChart: TemplateDef = defineTemplate({
  id: "line-chart",
  name: "Line charts",
  category: "chart",
  categoryLabel: "Chart",
  description: "Progressive drawn line graph with gradient area, data points, and last value tooltip.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "data", label: "Data (comma separated)", type: "text", group: "Content", help: "Example: 24, 38, 32, 54, 49, 72, 86" },
    { key: "labels", label: "Label (comma separated)", type: "text", group: "Content", help: "Example: Mon, Tue, Wed, Thu, Fri, Sat, Sun" },
    { key: "suffix", label: "Value suffix", type: "text", group: "Content", help: "For example % or rb" },
    { key: "showArea", label: "Gradient areas", type: "boolean", group: "Content" },
    { key: "showTooltip", label: "Last value tooltip", type: "boolean", group: "Content" },
    { key: "showGrid", label: "Show grid & axes", type: "boolean", group: "Content" },
    { key: "ticks", label: "Grid line count", type: "slider", group: "Content", min: 2, max: 8, step: 1 },
    { key: "lineWidth", label: "Line thickness", type: "slider", group: "Style", min: 0.5, max: 2, step: 0.05 },
  ],
  defaults: {
    title: "Weekly Trends",
    data: "24, 38, 32, 54, 49, 72, 86",
    labels: "Mon, Tue, Wed, Thu, Fri, Sat, Sun",
    suffix: "%",
    showArea: true,
    showTooltip: true,
    showGrid: true,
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
    const NOMINAL = 2.2;
    const frame = chartFrame(c, timing, NOMINAL, str(c.params, "title", ""));
    const { body, lt } = frame;

    const values = parseNums(str(c.params, "data", "")).slice(0, 24);
    if (values.length === 0) {
      drawEmptyState(ctx, body, theme, u);
      return;
    }
    const labels = parseLabels(str(c.params, "labels", ""));
    const suffix = str(c.params, "suffix", "");
    const showArea = bool(c.params, "showArea", true);
    const showTooltip = bool(c.params, "showTooltip", true);
    const showGrid = bool(c.params, "showGrid", true);
    const tickCount = clamp(Math.round(num(c.params, "ticks", 4)), 2, 8);
    const curveWidth = clamp(num(c.params, "lineWidth", 1), 0.3, 2.5);
    const accent = theme.accent;
    const textCol = frame.textCol;

    const axisSize = clamp(19 * u * fs, 12 * u, 26 * u);
    const labelSize = clamp(21 * u * fs, 13 * u, 28 * u);
    const tooltipSize = clamp(22 * u * fs, 14 * u, 30 * u);

    const rawMax = Math.max(...values, 0);
    const rawMin = Math.min(...values, 0);
    const maxVal = niceMax(Math.max(rawMax, 0.0001));
    const minVal = rawMin < 0 ? -niceMax(-rawMin) : 0;
    const range = Math.max(0.0001, maxVal - minVal);

    const yAxisW = showGrid ? measureWidth(ctx, formatNum(Math.max(Math.abs(maxVal), Math.abs(minVal))), axisSize, 500) + 18 * u : 0;
    const plotLeft = body.x + yAxisW;
    const plotRight = body.x + body.w - 14 * u;
    const plotW = Math.max(40 * u, plotRight - plotLeft);
    const topPad = 26 * u;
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

    // Line draw progress (finishes before dots settle and tooltip pops).
    const DRAW_START = 0.12;
    const DRAW_LEN = 1.05;
    const progress = ease("ease-in-out", segment(lt, DRAW_START, DRAW_START + DRAW_LEN));
    const clipX = plotLeft + plotW * progress + 1;

    // Area fill under the curve.
    if (showArea && progress > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft - 8 * u, body.y - 8 * u, clipX - plotLeft + 8 * u, body.h + 16 * u);
      ctx.clip();
      traceSmooth(ctx, pts);
      ctx.lineTo(pts[n - 1].x, baseY);
      ctx.lineTo(pts[0].x, baseY);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, plotTop, 0, baseY);
      areaGrad.addColorStop(0, withAlpha(accent, 0.34));
      areaGrad.addColorStop(0.6, withAlpha(accent, 0.12));
      areaGrad.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = areaGrad;
      ctx.fill();
      ctx.restore();
    }

    // Line stroke.
    if (progress > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft - 8 * u, body.y - 12 * u, clipX - plotLeft + 8 * u, body.h + 24 * u);
      ctx.clip();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.shadowColor = withAlpha(accent, 0.4);
      ctx.shadowBlur = 22 * u * (0.5 + 0.5 * curveWidth);
      ctx.shadowOffsetY = 6 * u;
      traceSmooth(ctx, pts);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5 * u * curveWidth;
      ctx.stroke();
      ctx.restore();
    }

    // Data dots + x labels.
    for (let i = 0; i < n; i++) {
      const frac = n === 1 ? 0 : i / (n - 1);
      const appearAt = DRAW_START + frac * DRAW_LEN * 0.95;
      const s = springProgress(lt, appearAt, spring, 0.9);
      const isLast = i === n - 1;
      const lblAlpha = clamp01((lt - DRAW_START - frac * DRAW_LEN * 0.9) / 0.25);
      const lbl = labels[i] ?? "";
      if (lbl && lblAlpha > 0.01) {
        drawText(ctx, lbl, pts[i].x, plotBottom + 16 * u, {
          size: labelSize,
          weight: isLast ? 700 : 500,
          color: isLast ? textCol : theme.muted,
          align: n === 1 ? "center" : i === 0 ? "left" : isLast ? "right" : "center",
          baseline: "top",
          maxWidth: plotW / Math.max(1, n - 1) * 1.6,
          alpha: lblAlpha,
        });
      }
      if (s <= 0.01) continue;
      const r = (isLast ? 10 : 8) * u * Math.min(1.15, s);
      ctx.save();
      ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.35)" : "rgba(20,24,40,0.18)";
      ctx.shadowBlur = 10 * u;
      ctx.shadowOffsetY = 3 * u;
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
      ctx.fillStyle = isLast ? accent : theme.surfaceSolid;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
      ctx.strokeStyle = isLast ? theme.surfaceSolid : accent;
      ctx.lineWidth = 4 * u;
      ctx.stroke();
      // Inner accent core on the highlighted last point.
      if (isLast) {
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, r * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = theme.surfaceSolid;
        ctx.fill();
      }
    }

    // Tooltip for the last value.
    if (showTooltip) {
      const last = pts[n - 1];
      const tipText = `${formatNum(values[n - 1], Number.isInteger(values[n - 1]) ? 0 : 1)}${suffix}`;
      const tp = Math.max(0, Math.min(1.1, springProgress(lt, DRAW_START + DRAW_LEN + 0.14, spring, 0.9)));
      if (tp > 0.01) {
        ctx.save();
        const tw = measureWidth(ctx, tipText, tooltipSize, 700);
        const padX = 18 * u;
        const bw = clamp(tw + padX * 2, 64 * u, body.w * 0.6);
        const bh = tooltipSize * 2.05;
        const bx = clamp(last.x - bw / 2, body.x, body.x + body.w - bw);
        let by = last.y - bh - 22 * u;
        if (by < body.y - 4 * u) by = last.y + 22 * u;
        const cx = bx + bw / 2;
        const cy = by + bh / 2;
        ctx.translate(cx, cy);
        ctx.scale(tp, tp);
        ctx.translate(-cx, -cy);
        ctx.globalAlpha = clamp01(tp * 2);
        // Caret
        ctx.beginPath();
        const caretUp = by < last.y;
        const caretY = caretUp ? by + bh : by;
        ctx.moveTo(last.x - 9 * u, caretY);
        ctx.lineTo(last.x + 9 * u, caretY);
        ctx.lineTo(last.x, caretY + (caretUp ? -8 * u : 8 * u));
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.shadowColor = withAlpha(accent, 0.45);
        ctx.shadowBlur = 26 * u;
        ctx.shadowOffsetY = 8 * u;
        ctx.beginPath();
        const r = bh / 2;
        ctx.moveTo(bx + r, by);
        ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
        ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
        ctx.arcTo(bx, by + bh, bx, by, r);
        ctx.arcTo(bx, by, bx + bw, by, r);
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        drawText(ctx, tipText, bx + bw / 2, by + bh / 2 + tooltipSize * 0.03, {
          size: tooltipSize,
          weight: 700,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
          maxWidth: bw - padX * 2,
        });
        ctx.restore();
      }
    }
  },
});
