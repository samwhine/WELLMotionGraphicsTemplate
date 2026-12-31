import { drawText, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { clamp, clamp01, ease, lerp, segment } from "../../../engine/easing";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  chartFrame,
  drawEmptyState,
  formatNum,
  gridColor,
  hueOf,
  parseCandles,
} from "../../_shared/chart-utils";

const DEFAULT_DATA =
  "9550,9600,9480,9525; 9525,9580,9440,9460; 9460,9500,9380,9420; 9420,9490,9370,9475; " +
  "9475,9560,9450,9535; 9535,9600,9500,9580; 9580,9640,9520,9550; 9550,9610,9470,9490; " +
  "9490,9560,9430,9540; 9540,9625,9510,9610; 9610,9680,9560,9600; 9600,9720,9580,9705";

export const candlestickChart: TemplateDef = defineTemplate({
  id: "candlestick-chart",
  name: "Candlestick charts",
  category: "chart",
  categoryLabel: "Chart",
  description: "Candlestick chart with gradually appearing candles, simple price axis, optional MA line, and final price label.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "pair", label: "Pairs/timeframes", type: "text", group: "Content", help: "Example: BBCA · 1D" },
    {
      key: "data",
      label: "Candle data (open, high, low, close; ...)",
      type: "textarea",
      group: "Content",
      help: "Separate each candle with a semicolon, value with a comma.",
    },
    { key: "showMA", label: "Display MA line", type: "boolean", group: "Content" },
    { key: "maPeriod", label: "MA line period", type: "slider", group: "Content", min: 3, max: 12, step: 1, visibleWhen: { key: "showMA", in: ["true"] } },
    { key: "ticks", label: "Price axis line count", type: "slider", group: "Content", min: 2, max: 8, step: 1 },
  ],
  defaults: {
    title: "Stock Movement",
    pair: "BBCA · 1D",
    data: DEFAULT_DATA,
    showMA: true,
    maPeriod: 5,
    ticks: 4,
    duration: 5.5,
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
    const NOMINAL = 2.25;
    const frame = chartFrame(c, timing, NOMINAL, "");
    const { panel, pad, titleSize, lt, textCol } = frame;
    const accent = theme.accent;

    // Header: title + pair pill (drawn manually so both share the row cleanly).
    const title = str(c.params, "title", "").trim();
    const pair = str(c.params, "pair", "").trim();
    const pairSize = clamp(19 * u * fs, 12 * u, 26 * u);
    const headerAlpha = clamp01(lt / 0.3);
    const tIn = ease("expo-out", clamp01(lt / 0.45));
    let reservedRight = 0;
    ctx.save();
    ctx.globalAlpha = headerAlpha;
    if (pair) {
      const maxPill = panel.w * 0.42;
      const pw = Math.min(measureWidth(ctx, pair, pairSize, 600) + 30 * u, maxPill);
      const ph = pairSize * 1.9;
      const px = panel.x + panel.w - pad - pw;
      const pcy = panel.y + pad + (title ? titleSize * 0.56 : ph / 2);
      fillRR(ctx, px, pcy - ph / 2, pw, ph, ph / 2, withAlpha(accent, theme.dark ? 0.24 : 0.12));
      drawText(ctx, pair, px + pw / 2, pcy + pairSize * 0.03, {
        size: pairSize,
        weight: 600,
        color: accent,
        align: "center",
        baseline: "middle",
        maxWidth: pw - 22 * u,
      });
      reservedRight = pw + 18 * u;
    }
    ctx.restore();
    if (title) {
      drawText(ctx, title, panel.x + pad, panel.y + pad + (1 - tIn) * 12 * u, {
        size: titleSize,
        weight: 700,
        color: textCol,
        maxWidth: Math.max(60 * u, panel.w - pad * 2 - reservedRight),
        baseline: "top",
        alpha: headerAlpha,
        tracking: -0.4 * fs,
      });
    }

    const headerH = title ? titleSize * 1.12 + pad * 0.5 : pair ? pairSize * 1.9 + pad * 0.55 : 0;
    const bodyTop = panel.y + pad + headerH;
    const body = {
      x: panel.x + pad,
      y: bodyTop,
      w: panel.w - pad * 2,
      h: Math.max(40 * u, panel.y + panel.h - pad - bodyTop),
    };

    const candles = parseCandles(str(c.params, "data", "")).slice(0, 40);
    if (candles.length === 0) {
      drawEmptyState(ctx, body, theme, u);
      return;
    }
    const showMA = bool(c.params, "showMA", true);
    const n = candles.length;
    const last = candles[n - 1];
    const rawHi = Math.max(...candles.map((k) => k.high));
    const rawLo = Math.min(...candles.map((k) => k.low));
    const span = Math.max(1e-6, rawHi - rawLo);
    const loPad = span * 0.09;
    const lo = rawLo - loPad;
    const hi = rawHi + loPad;
    const range = hi - lo;
    const dec = span < 10 ? 2 : 0;

    const axisSize = clamp(18 * u * fs, 11 * u, 24 * u);
    const tagSize = clamp(18 * u * fs, 11 * u, 24 * u);

    const yAxisW = measureWidth(ctx, formatNum(hi, dec), axisSize, 500) + 16 * u;
    const tagW = Math.min(measureWidth(ctx, formatNum(rawHi, dec), tagSize, 700) + 24 * u, body.w * 0.24);
    const rightW = tagW + 12 * u;
    const plotLeft = body.x + yAxisW;
    const plotRight = body.x + body.w - rightW;
    const plotW = Math.max(50 * u, plotRight - plotLeft);
    const plotTop = body.y + 6 * u;
    const plotBottom = body.y + body.h - 8 * u;
    const plotH = Math.max(40 * u, plotBottom - plotTop);
    const priceY = (p: number) => plotBottom - ((p - lo) / range) * plotH;

    // Grid + price labels.
    const axisAlpha = clamp01(lt / 0.4);
    const ticks = clamp(Math.round(num(c.params, "ticks", 4)), 2, 8);
    ctx.save();
    ctx.lineWidth = Math.max(1, 1.4 * u);
    for (let k = 0; k <= ticks; k++) {
      const v = lo + (range * k) / ticks;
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
      drawText(ctx, formatNum(v, dec), plotLeft - 12 * u, y, {
        size: axisSize,
        weight: 500,
        color: theme.muted,
        align: "right",
        baseline: "middle",
      });
    }
    ctx.restore();

    // Down colour stays clearly distinct from the accent.
    const hue = hueOf(accent);
    const accentIsRed = hue !== null && (hue >= 330 || hue <= 35);
    const downColor = accentIsRed ? "#22c55e" : "#f04452";
    const upColor = accent;

    // Candles.
    const slot = plotW / n;
    const bodyW = Math.min(slot * 0.58, 40 * u);
    const wickW = Math.max(2 * u, 2.5 * u);
    for (let i = 0; i < n; i++) {
      const k = candles[i];
      const delay = 0.1 + i * 0.055;
      const s = Math.max(0, Math.min(1.06, springProgress(lt, delay, spring, 0.85)));
      if (s <= 0.002) continue;
      const cx = plotLeft + slot * (i + 0.5);
      const up = k.close >= k.open;
      const col = up ? upColor : downColor;
      const yLow = priceY(k.low);
      const yHigh = priceY(k.high);
      const yOpen = priceY(k.open);
      const yClose = priceY(k.close);
      const a = clamp01(s * 4);
      ctx.save();
      ctx.globalAlpha = a;
      // Wick grows upward from the low.
      ctx.beginPath();
      ctx.moveTo(cx, yLow);
      ctx.lineTo(cx, lerp(yLow, yHigh, Math.min(s, 1.02)));
      ctx.strokeStyle = withAlpha(col, 0.9);
      ctx.lineWidth = wickW;
      ctx.lineCap = "round";
      ctx.stroke();
      // Body.
      const topBase = Math.min(yOpen, yClose);
      const botBase = Math.max(yOpen, yClose);
      const yA = lerp(yLow, topBase, Math.min(s, 1.02));
      const yB = lerp(yLow, botBase, Math.min(s, 1.02));
      const bh = Math.max(2.5 * u, yB - yA);
      if (i === n - 1) {
        ctx.shadowColor = withAlpha(col, 0.4);
        ctx.shadowBlur = 20 * u;
        ctx.shadowOffsetY = 4 * u;
      }
      fillRR(ctx, cx - bodyW / 2, yA, bodyW, bh, Math.min(4 * u, bodyW * 0.22), col);
      ctx.restore();
    }

    // Moving average line.
    if (showMA && n >= 3) {
      const period = Math.min(clamp(Math.round(num(c.params, "maPeriod", 5)), 2, 20), n);
      const pts: { x: number; y: number }[] = [];
      for (let i = period - 1; i < n; i++) {
        let sum = 0;
        for (let j = 0; j < period; j++) sum += candles[i - j].close;
        pts.push({ x: plotLeft + slot * (i + 0.5), y: priceY(sum / period) });
      }
      const p = ease("ease-out", segment(lt, 0.55, 1.5));
      if (pts.length >= 2 && p > 0.002) {
        const maColor = theme.mode === "light" ? "#d97706" : "#ffd166";
        const x0 = pts[0].x;
        const x1 = pts[pts.length - 1].x;
        const clipRight = x0 + (x1 - x0) * p + 2 * u;
        ctx.save();
        ctx.beginPath();
        ctx.rect(plotLeft - 10 * u, body.y - 10 * u, clipRight - plotLeft + 10 * u, body.h + 20 * u);
        ctx.clip();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = maColor;
        ctx.lineWidth = 3 * u;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
        // Label near the line end.
        const lAlpha = clamp01((lt - 1.35) / 0.3);
        if (lAlpha > 0.01) {
          const end = pts[pts.length - 1];
          drawText(ctx, `MA ${period}`, Math.min(plotRight, end.x + 6 * u), clamp(end.y - 16 * u, body.y, body.y + body.h - 20 * u), {
            size: clamp(16 * u * fs, 11 * u, 22 * u),
            weight: 600,
            color: maColor,
            align: "right",
            baseline: "bottom",
            alpha: lAlpha,
          });
        }
      }
    }

    // Last price dashed line + tag on the right gutter.
    const lpH = clamp01((lt - 1.25) / 0.3);
    if (lpH > 0.01) {
      const lastUp = last.close >= last.open;
      const col = lastUp ? upColor : downColor;
      const y = priceY(last.close);
      ctx.save();
      ctx.globalAlpha = lpH;
      ctx.setLineDash([7 * u, 7 * u]);
      ctx.strokeStyle = withAlpha(col, 0.55);
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotRight, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const tagH = tagSize * 1.95;
      const ty = clamp(y - tagH / 2, body.y, body.y + body.h - tagH);
      ctx.shadowColor = withAlpha(col, 0.4);
      ctx.shadowBlur = 22 * u;
      ctx.shadowOffsetY = 6 * u;
      fillRR(ctx, plotRight + 12 * u, ty, tagW, tagH, tagH * 0.32, col);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      drawText(ctx, formatNum(last.close, dec), plotRight + 12 * u + tagW / 2, ty + tagH / 2 + tagSize * 0.03, {
        size: tagSize,
        weight: 700,
        color: "#ffffff",
        align: "center",
        baseline: "middle",
        maxWidth: tagW - 14 * u,
      });
      ctx.restore();
    }
  },
});
