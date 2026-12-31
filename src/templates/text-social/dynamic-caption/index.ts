import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, inkOn, openScene, reveal, timeScale } from "../../_shared/social-kit";

interface Chip {
  word: string;
  relX: number;
  w: number;
  line: number;
  emph: boolean;
}

function cleanToken(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function markEmphasis(words: string[], emphasis: string): boolean[] {
  const flags = words.map(() => false);
  const targets = emphasis
    .split(/\s+/)
    .map(cleanToken)
    .filter(Boolean);
  if (targets.length === 0) return flags;
  const cleaned = words.map(cleanToken);
  for (let i = 0; i + targets.length <= words.length; i++) {
    let ok = true;
    for (let j = 0; j < targets.length; j++) {
      if (cleaned[i + j] !== targets[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      for (let j = 0; j < targets.length; j++) flags[i + j] = true;
    }
  }
  return flags;
}

function layoutChips(
  ctx: CanvasRenderingContext2D,
  words: string[],
  flags: boolean[],
  maxW: number,
  size: number,
  weight: number,
): { chips: Chip[]; lineCount: number; lineWidths: number[]; lineH: number; gapY: number; blockH: number } {
  const padX = size * 0.34;
  const gapX = size * 0.2;
  const lineH = size * 1.36;
  const gapY = size * 0.2;
  const chips: Chip[] = [];
  const lineWidths: number[] = [];
  let line = 0;
  let curX = 0;
  let curLineW = 0;
  for (let i = 0; i < words.length; i++) {
    const w = Math.min(maxW, measureWidth(ctx, words[i], size, weight) + padX * 2);
    const needed = curX === 0 ? w : curX + gapX + w;
    if (curX > 0 && needed > maxW) {
      lineWidths.push(curLineW);
      line++;
      curX = 0;
      curLineW = 0;
    }
    const relX = curX === 0 ? 0 : curX + gapX;
    chips.push({ word: words[i], relX, w, line, emph: flags[i] ?? false });
    curX = relX + w;
    curLineW = curX;
  }
  lineWidths.push(curLineW);
  const lineCount = lineWidths.length;
  const blockH = lineCount * lineH + Math.max(0, lineCount - 1) * gapY;
  return { chips, lineCount, lineWidths, lineH, gapY, blockH };
}

export const dynamicCaption: TemplateDef = defineTemplate({
  id: "dynamic-caption",
  name: "Dynamic captions",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "Short video style captions: words appear one by one as chips, the currently spoken word and keywords are highlighted in accent color, with a progress bar.",
  schema: [
    { key: "text", label: "Caption text", type: "textarea", group: "Content" },
    { key: "emphasis", label: "Keywords are always highlighted", type: "text", group: "Content", help: "Maybe a few words; matched with the words in the caption text." },
    { key: "position", label: "Position", type: "select", group: "Transform", options: [
      { value: "center", label: "Middle" },
      { value: "bottom", label: "Bottom" },
    ] },
    { key: "showProgress", label: "Progress bar", type: "boolean", group: "Content" },
    {
      key: "textCase",
      label: "Letter case",
      type: "select",
      group: "Content",
      options: [
        { value: "none", label: "As written" },
        { value: "upper", label: "ALL CAPS" },
        { value: "lower", label: "lowercase" },
      ],
    },
    { key: "progressColor", label: "Progress bar color (blank = accent)", type: "color", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#ffd23f",
    text: "This is the secret to captions that make people watch until the last word. Try imitating the rhythm!",
    emphasis: "rahasia",
    position: "center",
    showProgress: true,
    textCase: "none",
    progressColor: "",
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1);
    const { ctx, W, H, fs: S, t, avail, accent, primary } = sc;
    const ts = timeScale(avail, 3.4);
    const at = (sec: number) => sec * ts;
    const cx = W / 2;

    const rawText = str(c.params, "text", "").trim() || "Write your caption here.";
    const caseRaw = str(c.params, "textCase", "none");
    let words = rawText.split(/\s+/).filter(Boolean).slice(0, 36);
    if (caseRaw === "upper") words = words.map((w) => w.toUpperCase());
    else if (caseRaw === "lower") words = words.map((w) => w.toLowerCase());
    const flags = markEmphasis(words, str(c.params, "emphasis", ""));
    const bottom = str(c.params, "position", "center") === "bottom";
    const showProgress = bool(c.params, "showProgress", true);
    const barRaw = str(c.params, "progressColor", "").trim();
    const barColor = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(barRaw) ? barRaw : accent;

    // Fit the caption block: start big, shrink until it fits in at most 4 lines.
    const maxW = W - 110;
    const baseSize = Math.min(74 * S, W * 0.08);
    let size = baseSize;
    let lay = layoutChips(ctx, words, flags, maxW, size, 800);
    for (let guard = 0; guard < 14 && lay.lineCount > 4 && size > 24 * S; guard++) {
      size *= 0.92;
      lay = layoutChips(ctx, words, flags, maxW, size, 800);
    }
    // Hard cap on block height (very small canvases / huge font scale).
    const maxBlockH = H * (bottom ? 0.46 : 0.62);
    for (let guard = 0; guard < 14 && lay.blockH > maxBlockH && size > 18 * S; guard++) {
      size *= 0.92;
      lay = layoutChips(ctx, words, flags, maxW, size, 800);
    }

    const centerY = bottom ? H * 0.66 : H * 0.5;
    const blockTop = centerY - lay.blockH / 2;
    const chipH = size * 1.12;
    const radius = size * 0.3;

    // Speaking schedule.
    const n = words.length;
    const START = 0.16;
    const step = 1.7 / Math.max(1, n);
    const elapsed = t / ts;
    const lastWordEnd = START + step * n + 0.5;
    const activeIdx = elapsed >= START && elapsed <= lastWordEnd ? Math.min(n - 1, Math.floor((elapsed - START) / step)) : -1;

    ctx.save();
    ctx.globalAlpha *= reveal(t, 0, 0.25);
    for (let i = 0; i < lay.chips.length; i++) {
      const chip = lay.chips[i];
      const appearAt = at(START + i * step);
      if (t < appearAt) continue;
      const local = t - appearAt;
      const popP = ease("back-out", clamp01(local / 0.34));
      const beat = i === activeIdx ? Math.sin(clamp01((elapsed - START - i * step) / step) * Math.PI) * 0.055 : 0;
      const scale = 0.55 + 0.45 * popP + beat;
      const alpha = clamp01(local / 0.08);
      const lineW = lay.lineWidths[chip.line] ?? 0;
      const lineStartX = cx - lineW / 2;
      const chipCx = lineStartX + chip.relX + chip.w / 2;
      const chipCy = blockTop + chip.line * (lay.lineH + lay.gapY) + lay.lineH / 2;
      const hot = chip.emph || i === activeIdx;

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(chipCx, chipCy);
      ctx.scale(scale, scale);

      if (hot) {
        ctx.save();
        ctx.shadowColor = withAlpha(accent, 0.42);
        ctx.shadowBlur = size * 0.3;
        ctx.shadowOffsetY = size * 0.08;
        fillRR(ctx, -chip.w / 2, -chipH / 2, chip.w, chipH, radius, accent);
        ctx.restore();
        fillRR(ctx, -chip.w / 2, -chipH / 2, chip.w, chipH, radius, accent);
        drawText(ctx, chip.word, 0, size * 0.035, {
          size,
          weight: 800,
          color: inkOn(accent),
          align: "center",
          baseline: "middle",
        });
      } else {
        fillRR(ctx, -chip.w / 2, -chipH / 2, chip.w, chipH, radius, withAlpha(primary, 0.11));
        drawText(ctx, chip.word, 0, size * 0.035, {
          size,
          weight: 800,
          color: primary,
          align: "center",
          baseline: "middle",
        });
      }
      ctx.restore();
    }
    ctx.restore();

    // Progress bar.
    if (showProgress) {
      const barW = W - 180;
      const barH = 9;
      const barX = cx - barW / 2;
      const barY = H - 64;
      const pIn = reveal(t, at(0.08), 0.4);
      fillRR(ctx, barX, barY - barH / 2, barW, barH, barH / 2, withAlpha(primary, 0.14));
      const p = clamp01(t / Math.max(0.2, avail)) * pIn;
      if (p > 0.004) {
        fillRR(ctx, barX, barY - barH / 2, Math.max(barH, barW * p), barH, barH / 2, barColor);
        ctx.beginPath();
        ctx.arc(barX + Math.max(barH, barW * p), barY, barH * 0.95, 0, Math.PI * 2);
        ctx.fillStyle = barColor;
        ctx.fill();
      }
    }
    closeScene(sc);
  },
});
