/**
 * iOS / HIG design language primitives for template visuals.
 * System palette matches Apple's Human Interface Guidelines and follows the template theme mode.
 */
import { drawText, fillCircle, fillRR, roundRectPath, strokeRR, withAlpha } from "../../engine/draw";
import type { Theme } from "../../engine/types";

export interface IosPalette {
  blue: string;
  green: string;
  indigo: string;
  orange: string;
  pink: string;
  purple: string;
  red: string;
  teal: string;
  yellow: string;
  gray: string;
  gray2: string;
  gray3: string;
  gray4: string;
  gray5: string;
  gray6: string;
  background: string;
  grouped: string;
  cell: string;
  label: string;
  label2: string;
  label3: string;
  separator: string;
  fill: string;
  fill2: string;
  material: string;
  shadow: string;
}

const LIGHT: IosPalette = {
  blue: "#007aff",
  green: "#34c759",
  indigo: "#5856d6",
  orange: "#ff9500",
  pink: "#ff2d55",
  purple: "#af52de",
  red: "#ff3b30",
  teal: "#30b0c7",
  yellow: "#ffcc00",
  gray: "#8e8e93",
  gray2: "#aeaeb2",
  gray3: "#c7c7cc",
  gray4: "#d1d1d6",
  gray5: "#e5e5ea",
  gray6: "#f2f2f7",
  background: "#ffffff",
  grouped: "#f2f2f7",
  cell: "#ffffff",
  label: "#000000",
  label2: "rgba(60,60,67,0.62)",
  label3: "rgba(60,60,67,0.34)",
  separator: "rgba(60,60,67,0.29)",
  fill: "rgba(120,120,128,0.2)",
  fill2: "rgba(120,120,128,0.12)",
  material: "rgba(249,249,249,0.92)",
  shadow: "rgba(0,0,0,0.14)",
};

const DARK: IosPalette = {
  blue: "#0a84ff",
  green: "#30d158",
  indigo: "#5e5ce6",
  orange: "#ff9f0a",
  pink: "#ff375f",
  purple: "#bf5af2",
  red: "#ff453a",
  teal: "#40cbe0",
  yellow: "#ffd60a",
  gray: "#8e8e93",
  gray2: "#636366",
  gray3: "#48484a",
  gray4: "#3a3a3c",
  gray5: "#2c2c2e",
  gray6: "#1c1c1e",
  background: "#000000",
  grouped: "#000000",
  cell: "#1c1c1e",
  label: "#ffffff",
  label2: "rgba(235,235,245,0.62)",
  label3: "rgba(235,235,245,0.32)",
  separator: "rgba(84,84,88,0.65)",
  fill: "rgba(120,120,128,0.36)",
  fill2: "rgba(120,120,128,0.24)",
  material: "rgba(28,28,30,0.9)",
  shadow: "rgba(0,0,0,0.5)",
};

/** iOS system colours for the active theme. */
export function iosPalette(theme: Theme): IosPalette {
  return theme.dark ? DARK : LIGHT;
}

/** Ordered iOS system colours for charts, ring segments and accents. */
export const IOS_CHART_COLORS = [
  "#007aff",
  "#34c759",
  "#ff9500",
  "#ff2d55",
  "#5856d6",
  "#30b0c7",
  "#af52de",
  "#ffcc00",
  "#ff3b30",
];

/** iOS grouped inset card: rounded continuous-corner cell with hairline separator and soft shadow. */
export function iosCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: Theme,
  opts: { radius?: number; fill?: string; border?: boolean; shadow?: boolean; alpha?: number } = {},
): void {
  const p = iosPalette(theme);
  const r = opts.radius ?? Math.min(w, h) * 0.14;
  const fill = opts.fill ?? (theme.isGlass ? "rgba(255,255,255,0.18)" : p.cell);
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  if (opts.shadow !== false) {
    ctx.save();
    ctx.shadowColor = p.shadow;
    ctx.shadowBlur = Math.min(w, h) * 0.14;
    ctx.shadowOffsetY = Math.min(w, h) * 0.03;
    fillRR(ctx, x, y, w, h, r, fill);
    ctx.restore();
  }
  fillRR(ctx, x, y, w, h, r, fill);
  if (opts.border !== false) strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r, p.separator, Math.max(1, Math.min(w, h) * 0.003));
  ctx.restore();
}

/** iOS capsule pill (button, chip, segmented selection). */
export function iosPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  opts: { stroke?: string; strokeWidth?: number; shadow?: boolean; shadowColor?: string } = {},
): void {
  ctx.save();
  if (opts.shadow) {
    ctx.shadowColor = opts.shadowColor ?? "rgba(0,0,0,0.18)";
    ctx.shadowBlur = h * 0.35;
    ctx.shadowOffsetY = h * 0.12;
  }
  fillRR(ctx, x, y, w, h, h / 2, fill);
  ctx.restore();
  if (opts.stroke) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = opts.strokeWidth ?? Math.max(1, h * 0.04);
    ctx.stroke();
    ctx.restore();
  }
}

/** iOS status-bar-safe clock text (e.g. "9:41"). */
export const IOS_CLOCK = "9:41";

/**
 * iPhone status bar + Dynamic Island, measured from a 393pt-wide screen (1179px @3x):
 * clock left, 4 signal bars, Wi-Fi crescents, battery pill, and the 126x37pt island.
 * Coordinates are in the 1000-wide design space (1000 units = 393pt).
 */
export function drawIphoneChrome(
  ctx: CanvasRenderingContext2D,
  W: number,
  opts: { clock?: string; color?: string; island?: boolean; islandWidth?: number } = {},
): void {
  const color = opts.color ?? "#ffffff";
  const clock = opts.clock ?? "9:41";
  // Clock (50pt from the left, 17pt semibold).
  drawText(ctx, clock, 127, 60, { size: 44, weight: 600, color, baseline: "middle", maxWidth: 200 });
  // Signal: 4 bars, 3.3pt wide, 2pt apart, heights 4.7/7/9.7/12.3pt.
  const sx = 718;
  const baseY = 90;
  const heights = [12, 18, 25, 32];
  for (let i = 0; i < 4; i++) {
    const bh = heights[i];
    fillRR(ctx, sx + i * 14, baseY - bh, 9, bh, 2.5, color);
  }
  // Wi-Fi: two arcs + dot.
  const wx = 806;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (const r of [17, 31]) {
    ctx.beginPath();
    ctx.arc(wx, baseY - 4, r, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }
  ctx.restore();
  fillCircle(ctx, wx, baseY - 4, 5.5, color);
  // Battery: 64x35 pill outline + fill + cap.
  const bx = 846;
  const by = 72;
  ctx.save();
  ctx.globalAlpha *= 0.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, bx, by, 64, 35, 11);
  ctx.stroke();
  ctx.restore();
  fillRR(ctx, bx + 5, by + 5, 50, 25, 7, color);
  fillRR(ctx, bx + 68, by + 11, 4.5, 13, 2.25, withAlpha(color, 0.5));
  // Dynamic Island (126 x 37pt = 320 x 94 units).
  if (opts.island !== false) {
    // iPhone 18 Pro: 94 x 36pt at 30pt from the top (1pt = 2.4876 units).
    const iw = opts.islandWidth ?? 234;
    fillRR(ctx, W / 2 - iw / 2, 72, iw, 90, 45, "#000000");
  }
}
