import { drawText, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { clamp, clamp01, ease, segment } from "../../../engine/easing";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  chartFrame,
  chartPalette,
  drawEmptyState,
  formatNum,
  parseLabels,
  parseNums,
  trackColor,
} from "../../_shared/chart-utils";

export const donutChart: TemplateDef = defineTemplate({
  id: "donut-chart",
  name: "Donut chart",
  category: "chart",
  categoryLabel: "Chart",
  description: "Donut chart with arc rotating in stages, total number in the middle, and legend.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "data", label: "Data (comma separated)", type: "text", group: "Content", help: "Example: 38, 27, 21, 14" },
    { key: "labels", label: "Label (comma separated)", type: "text", group: "Content", help: "Examples: Live, Search, Social, Other" },
    { key: "centerLabel", label: "Middle caption", type: "text", group: "Content" },
    { key: "suffix", label: "Value suffix", type: "text", group: "Content", help: "For example % or leave blank" },
    { key: "showLegend", label: "Show legend", type: "boolean", group: "Content" },
    { key: "gap", label: "Gap between segments", type: "slider", group: "Style", min: 0, max: 0.12, step: 0.01 },
    { key: "rotation", label: "Start angle (degrees)", type: "slider", group: "Style", min: -180, max: 180, step: 5 },
  ],
  defaults: {
    title: "Visiting Resources",
    data: "38, 27, 21, 14",
    labels: "Search, Live, Social, More",
    centerLabel: "Total",
    suffix: "%",
    showLegend: true,
    gap: 0.04,
    rotation: -90,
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
    const NOMINAL = 2.1;
    const frame = chartFrame(c, timing, NOMINAL, str(c.params, "title", ""));
    const { body, lt } = frame;

    const raw = parseNums(str(c.params, "data", "")).slice(0, 8);
    const values = raw.map((v) => Math.max(0, v));
    const total = values.reduce((a, b) => a + b, 0);
    if (values.length === 0 || total <= 0) {
      drawEmptyState(ctx, body, theme, u);
      return;
    }
    const labels = parseLabels(str(c.params, "labels", ""));
    const suffix = str(c.params, "suffix", "");
    const centerLabel = str(c.params, "centerLabel", "").trim();
    const showLegend = bool(c.params, "showLegend", true);
    const gapSize = clamp(num(c.params, "gap", 0.04), 0, 0.2);
    const startDeg = clamp(num(c.params, "rotation", -90), -180, 180);
    const accent = theme.accent;
    const textCol = frame.textCol;
    const palette = chartPalette(accent, values.length);
    const n = values.length;

    const availW = body.w;
    const availH = body.h;
    const sideBySide = availW > availH * 1.3 && showLegend;

    // Geometry for the donut and the legend.
    let cx = body.x + availW / 2;
    let cy = body.y + availH / 2;
    let D = Math.min(availW, availH) * 0.9;
    let legendX = body.x;
    let legendY = body.y;
    let legendW = availW;
    let cols = 1;
    let colW = availW;
    let rowH = 56 * u;

    if (showLegend && sideBySide) {
      const leftW = availW * 0.44;
      D = Math.min(availH * 0.94, leftW * 0.96);
      cx = body.x + leftW / 2;
      cy = body.y + availH / 2;
      legendX = body.x + leftW + 20 * u;
      legendW = availW - leftW - 20 * u;
      cols = 1;
      colW = legendW;
      rowH = clamp((availH * 0.9) / n, 40 * u, 68 * u);
      legendY = body.y + (availH - rowH * n) / 2;
    } else if (showLegend) {
      cols = n > 3 ? 2 : 1;
      const rows = Math.ceil(n / cols);
      rowH = clamp(54 * u * Math.max(1, fs * 0.9), 40 * u, 70 * u);
      const legendH = rows * rowH;
      const donutAreaH = Math.max(80 * u, availH - legendH - 24 * u);
      D = Math.min(availW * 0.72, donutAreaH * 0.92);
      cx = body.x + availW / 2;
      cy = body.y + donutAreaH / 2;
      legendX = body.x;
      legendW = availW;
      colW = legendW / cols;
      legendY = body.y + availH - legendH;
    } else {
      D = Math.min(availW * 0.78, availH * 0.92);
    }

    const R = Math.max(30 * u, D / 2);
    const thickness = clamp(R * 0.25, 20 * u, 74 * u);
    const ringR = R - thickness / 2;

    // Whole donut entrance: scale + rotate.
    const sc = 0.9 + 0.1 * springProgress(lt, 0.04, spring, 1.0);
    const rot = -0.75 * (1 - ease("expo-out", clamp01((lt - 0.04) / 0.95)));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    // Track.
    ctx.save();
    ctx.globalAlpha = clamp01(lt / 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = trackColor(theme);
    ctx.lineWidth = thickness;
    ctx.stroke();
    ctx.restore();

    // Segments.
    ctx.save();
    ctx.rotate(rot);
    const gap = n > 1 ? gapSize : 0;
    let angle = (startDeg * Math.PI) / 180;
    for (let i = 0; i < n; i++) {
      const frac = values[i] / total;
      const full = frac * Math.PI * 2;
      if (full <= 0.0001) continue;
      const anim = clamp(springProgress(lt, 0.16 + i * 0.09, spring, 1.0), 0, 1);
      if (anim > 0.001) {
        const sweep = n > 1 ? Math.max(0.0005, (full - gap * 2) * anim) : full * anim;
        const a0 = angle + (n > 1 ? gap : 0);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, a0, a0 + sweep);
        ctx.strokeStyle = palette[i % palette.length];
        ctx.lineWidth = thickness;
        ctx.lineCap = "butt";
        ctx.stroke();
      }
      angle += full;
    }
    ctx.restore();

    // Center number + caption.
    const centerAlpha = clamp01((lt - 0.05) / 0.3);
    if (centerAlpha > 0.01) {
      const countP = ease("expo-out", segment(lt, 0.14, 1.3));
      const displayTotal = total * countP;
      const isInt = Math.abs(total - Math.round(total)) < 0.001;
      const numSize = clamp(R * 0.38, 26 * u, 104 * u) * fs;
      const capSize = clamp(R * 0.125, 15 * u, 26 * u) * fs;
      const numText = `${formatNum(displayTotal, isInt ? 0 : 1)}${suffix}`;
      const hasCap = centerLabel.length > 0;
      drawText(ctx, numText, 0, hasCap ? -R * 0.07 : 0, {
        size: numSize,
        weight: 700,
        color: textCol,
        align: "center",
        baseline: "middle",
        maxWidth: R * 1.32,
        alpha: centerAlpha,
        tracking: -1.5 * fs,
      });
      if (hasCap) {
        drawText(ctx, centerLabel, 0, R * 0.19, {
          size: capSize,
          weight: 500,
          color: theme.muted,
          align: "center",
          baseline: "middle",
          maxWidth: R * 1.3,
          alpha: centerAlpha,
        });
      }
    }
    ctx.restore();

    // Legend.
    if (showLegend) {
      const dot = clamp(14 * u * Math.max(0.9, fs), 10 * u, 20 * u);
      const labelSize = clamp(23 * u * fs, 14 * u, 30 * u);
      const valueSize = clamp(23 * u * fs, 14 * u, 30 * u);
      for (let i = 0; i < n; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const rx = legendX + col * colW;
        const rcy = legendY + row * rowH + rowH / 2;
        const p = ease("expo-out", clamp01((lt - 0.24 - i * 0.07) / 0.34));
        if (p <= 0.001) continue;
        const shift = (1 - p) * 14 * u;
        const label = labels[i] ?? `Item ${i + 1}`;
        const valText = `${formatNum(values[i], Number.isInteger(values[i]) ? 0 : 1)}${suffix}`;
        const innerW = colW - (cols > 1 ? 28 * u : 0);
        const valW = measureWidth(ctx, valText, valueSize, 700);
        const tx = rx + shift;
        ctx.save();
        ctx.globalAlpha = p;
        fillRR(ctx, tx, rcy - dot / 2, dot, dot, dot * 0.34, palette[i % palette.length]);
        drawText(ctx, label, tx + dot + 14 * u, rcy, {
          size: labelSize,
          weight: 500,
          color: withAlpha(textCol, 0.92),
          baseline: "middle",
          maxWidth: Math.max(20 * u, innerW - dot - 14 * u - valW - 14 * u),
        });
        drawText(ctx, valText, tx + innerW, rcy, {
          size: valueSize,
          weight: 700,
          color: textCol,
          align: "right",
          baseline: "middle",
        });
        ctx.restore();
      }
    }
  },
});
