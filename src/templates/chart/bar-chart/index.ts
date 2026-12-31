import { drawText, measureWidth, withAlpha } from "../../../engine/draw";
import { clamp, clamp01 } from "../../../engine/easing";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  chartFrame,
  drawEmptyState,
  fillTopRR,
  formatNum,
  gridColor,
  niceMax,
  parseLabels,
  parseNums,
  trackColor,
} from "../../_shared/chart-utils";

export const barChart: TemplateDef = defineTemplate({
  id: "bar-chart",
  name: "Bar charts",
  category: "chart",
  categoryLabel: "Chart",
  description: "Bar graph with gradual spring growth, fine grid, and value labels.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "data", label: "Data (comma separated)", type: "text", group: "Content", help: "Example: 42, 68, 55, 91, 74" },
    { key: "labels", label: "Label (comma separated)", type: "text", group: "Content", help: "Example: Jan, Feb, Mar, Apr, May" },
    { key: "suffix", label: "Value suffix", type: "text", group: "Content", help: "For example % or rb" },
    { key: "showValues", label: "Show value", type: "boolean", group: "Content" },
    { key: "showGrid", label: "Show grid & axes", type: "boolean", group: "Content" },
    { key: "barWidth", label: "Bar width", type: "slider", group: "Style", min: 0.3, max: 0.8, step: 0.05 },
    { key: "ticks", label: "Grid line count", type: "slider", group: "Content", min: 2, max: 8, step: 1 },
  ],
  defaults: {
    title: "Monthly Growth",
    data: "42, 68, 55, 91, 74",
    labels: "Jan, Feb, Mar, Apr, May",
    suffix: "%",
    showValues: true,
    showGrid: true,
    barWidth: 0.5,
    ticks: 4,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "tegas",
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
    const NOMINAL = 2.0;
    const frame = chartFrame(c, timing, NOMINAL, str(c.params, "title", ""));
    const { body, lt } = frame;

    const values = parseNums(str(c.params, "data", "")).slice(0, 12);
    if (values.length === 0) {
      drawEmptyState(ctx, body, theme, u);
      return;
    }
    const labels = parseLabels(str(c.params, "labels", ""));
    const suffix = str(c.params, "suffix", "");
    const showValues = bool(c.params, "showValues", true);
    const showGrid = bool(c.params, "showGrid", true);
    const barWidthFrac = clamp(num(c.params, "barWidth", 0.5), 0.2, 0.95);
    const tickCount = clamp(Math.round(num(c.params, "ticks", 4)), 2, 8);
    const accent = theme.accent;
    const textCol = frame.textCol;

    const axisSize = clamp(19 * u * fs, 12 * u, 26 * u);
    const labelSize = clamp(21 * u * fs, 13 * u, 28 * u);
    const valueSize = clamp(23 * u * fs, 14 * u, 30 * u);

    const maxVal = niceMax(Math.max(...values, 0.0001));
    const yAxisW = showGrid ? measureWidth(ctx, formatNum(maxVal), axisSize, 500) + 18 * u : 0;
    const plotLeft = body.x + yAxisW;
    const plotRight = body.x + body.w;
    const plotW = Math.max(40 * u, plotRight - plotLeft);
    const plotTop = body.y + (showValues ? valueSize * 1.15 : 4 * u) + 8 * u;
    const plotBottom = body.y + body.h - labelSize * 1.7;
    const plotH = Math.max(30 * u, plotBottom - plotTop);

    const n = values.length;
    const slot = plotW / n;
    const barW = Math.min(slot * barWidthFrac, 112 * u);
    const barR = Math.min(barW / 2, 16 * u);
    const maxIndex = values.indexOf(Math.max(...values));

    // Axis fade + horizontal grid.
    const axisAlpha = clamp01(lt / 0.4);
    if (showGrid) {
      const ticks = tickCount;
      ctx.save();
      ctx.lineWidth = Math.max(1, 1.5 * u);
      for (let k = 0; k <= ticks; k++) {
        const v = (maxVal * k) / ticks;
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
        drawText(ctx, formatNum(v), plotLeft - 14 * u, y, {
          size: axisSize,
          weight: 500,
          color: theme.muted,
          align: "right",
          baseline: "middle",
        });
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = axisAlpha;
      ctx.strokeStyle = gridColor(theme);
      ctx.lineWidth = Math.max(1.2, 2 * u);
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotBottom);
      ctx.lineTo(plotLeft + plotW, plotBottom);
      ctx.stroke();
      ctx.restore();
    }

    // Tracks behind the bars.
    const trackAlpha = clamp01(lt / 0.35) * 0.9;
    ctx.save();
    ctx.globalAlpha = trackAlpha;
    for (let i = 0; i < n; i++) {
      const x = plotLeft + i * slot + (slot - barW) / 2;
      fillTopRR(ctx, x, plotTop, barW, plotH, barR, trackColor(theme));
    }
    ctx.restore();

    // Bars.
    for (let i = 0; i < n; i++) {
      const delay = 0.08 + i * 0.08;
      const s = Math.max(0, Math.min(1.02, springProgress(lt, delay, spring, 1.0)));
      if (s <= 0.001) continue;
      const frac = values[i] / maxVal;
      const barH = Math.max(2 * u, frac * plotH * s);
      const cx = plotLeft + i * slot + slot / 2;
      const x = cx - barW / 2;
      const y = plotBottom - barH;
      const grad = ctx.createLinearGradient(0, y, 0, plotBottom);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, withAlpha(accent, i === maxIndex ? 0.72 : 0.5));
      ctx.save();
      if (i === maxIndex) {
        ctx.shadowColor = withAlpha(accent, 0.35);
        ctx.shadowBlur = 28 * u;
        ctx.shadowOffsetY = 6 * u;
      }
      fillTopRR(ctx, x, y, barW, barH, barR, grad);
      ctx.restore();
      // Soft cap highlight.
      if (barH > barR * 1.5) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        fillTopRR(ctx, x + barW * 0.14, y, barW * 0.18, barH - 4 * u, barR * 0.5, "rgba(255,255,255,0.55)");
        ctx.restore();
      }

      if (showValues) {
        const vAlpha = clamp01((lt - delay - 0.1) / 0.28);
        if (vAlpha > 0.01) {
          drawText(ctx, `${formatNum(values[i], Number.isInteger(values[i]) ? 0 : 1)}${suffix}`, cx, y - 10 * u, {
            size: valueSize,
            weight: i === maxIndex ? 700 : 600,
            color: i === maxIndex ? textCol : withAlpha(textCol, 0.86),
            align: "center",
            baseline: "bottom",
            maxWidth: slot * 0.94,
            alpha: vAlpha,
          });
        }
      }

      const lbl = labels[i] ?? "";
      if (lbl) {
        const lAlpha = clamp01((lt - delay) / 0.3);
        if (lAlpha > 0.01) {
          drawText(ctx, lbl, cx, plotBottom + 14 * u, {
            size: labelSize,
            weight: i === maxIndex ? 700 : 500,
            color: i === maxIndex ? textCol : theme.muted,
            align: "center",
            baseline: "top",
            maxWidth: slot * 0.92,
            alpha: lAlpha,
          });
        }
      }
    }
  },
});
