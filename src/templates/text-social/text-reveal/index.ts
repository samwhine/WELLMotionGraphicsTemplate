import { clamp, clamp01, ease, segment } from "../../../engine/easing";
import { drawText, fillRR, fontString, withAlpha, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";

interface Unit {
  text: string;
  x: number;
  y: number;
  w: number;
  accent: boolean;
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

function measureText(ctx: CanvasRenderingContext2D, text: string, size: number, weight: number): number {
  ctx.save();
  ctx.font = fontString(size, weight);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

export interface RevealSchedule {
  fadeDur: number;
  starts: number[];
  /** Local time at which the last unit has fully landed (alpha 1, no rise/blur left). */
  lastEnd: number;
}

/**
 * Staggers every unit so the whole reveal finishes inside `windowEnd`, never after
 * the available pre-exit window. No floor on the stagger step: long texts compress
 * the cadence instead of letting trailing units animate during the exit.
 */
export function revealSchedule(unitCount: number, avail: number): RevealSchedule {
  const n = Math.max(1, Math.floor(unitCount));
  const windowEnd = Math.max(0.1, Math.min(avail * 0.58, 2.8));
  const fadeDur = Math.max(0.08, Math.min(0.6, windowEnd * 0.55));
  const lastStart = Math.max(0, windowEnd - fadeDur);
  const step = n > 1 ? Math.min(0.09, lastStart / (n - 1)) : 0;
  const starts: number[] = [];
  for (let i = 0; i < n; i++) starts.push(0.02 + i * step);
  const lastEnd = starts[n - 1] + fadeDur;
  return { fadeDur, starts, lastEnd };
}

export const textReveal: TemplateDef = defineTemplate({
  id: "text-reveal",
  name: "Text reveal",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "Text appears incrementally per letter, word, or line: rising gently with sharpening blur.",
  schema: [
    { key: "text", label: "Text", type: "textarea", group: "Content", placeholder: "Write the main text" },
    {
      key: "mode",
      label: "Reveal mode",
      type: "select",
      group: "Content",
      options: [
        { value: "letters", label: "Per letter" },
        { value: "words", label: "Per say" },
        { value: "lines", label: "Per line" },
      ],
    },
    { key: "highlight", label: "Accent words (optional)", type: "text", group: "Content", placeholder: "Words are given an accent color" },
    { key: "underline", label: "Underline the accent words", type: "boolean", group: "Style" },
    { key: "lineHeight", label: "Line spacing", type: "slider", group: "Style", min: 1, max: 1.5, step: 0.01 },
  ],
  defaults: {
    text: "Every idea deserves to move.",
    mode: "words",
    highlight: "move",
    underline: true,
    lineHeight: 1.14,
    duration: 4,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, u } = c;
    const fs = num(c.params, "fontSize", 100) / 100;
    const primary = textColor(c.params, theme);
    const accent = theme.accent;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;

    const text = str(c.params, "text", "Every idea deserves to move.").trim();
    if (!text) return;
    const modeRaw = str(c.params, "mode", "words");
    const mode = modeRaw === "letters" || modeRaw === "lines" ? modeRaw : "words";
    const highlightSet = new Set(
      str(c.params, "highlight", "")
        .split(/\s+/)
        .map(normalizeWord)
        .filter((w) => w.length > 0),
    );

    const landscape = safe.w > safe.h;
    const maxWidth = landscape ? Math.min(safe.w * 0.82, 1500 * u) : safe.w * 0.84;
    const maxHeight = safe.h * 0.78;
    let size = (landscape ? 132 : 104) * u * fs;
    const weight = 760;
    const lineFactor = clamp(num(c.params, "lineHeight", 1.14), 1, 1.5);
    const underline = bool(c.params, "underline", true);

    let lines: string[] = [];
    // Shrink until every wrapped line fits horizontally and the block fits vertically.
    for (let iter = 0; iter < 18; iter++) {
      lines = wrapLines(ctx, text, maxWidth, size, weight);
      const widest = Math.max(0, ...lines.map((l) => measureText(ctx, l, size, weight)));
      const totalH = lines.length * size * lineFactor;
      if (widest <= maxWidth + 0.5 && totalH <= maxHeight) break;
      size *= 0.91;
      if (size < 24 * u) break;
    }
    lines = wrapLines(ctx, text, maxWidth, size, weight);
    const lineH = size * lineFactor;
    const totalH = lines.length * lineH;
    const cx = safe.x + safe.w / 2;
    const firstLineMid = safe.y + safe.h / 2 - totalH / 2 + lineH / 2;

    const units: Unit[] = [];
    const spaceW = measureText(ctx, " ", size, weight);

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const y = firstLineMid + li * lineH;
      if (!line.trim()) continue;

      if (mode === "lines") {
        const w = measureText(ctx, line, size, weight);
        const words = line.split(/\s+/).filter(Boolean);
        const lineAccent = words.some((w0) => highlightSet.has(normalizeWord(w0)));
        units.push({ text: line, x: cx - w / 2, y, w, accent: lineAccent });
        continue;
      }

      const words = line.split(/\s+/).filter(Boolean);
      let lineW = 0;
      const wordWidths: number[] = [];
      for (const word of words) {
        const w = measureText(ctx, word, size, weight);
        wordWidths.push(w);
        lineW += w;
      }
      lineW += spaceW * Math.max(0, words.length - 1);
      let cursor = cx - lineW / 2;

      for (let wi = 0; wi < words.length; wi++) {
        const word = words[wi];
        const wordAccent = highlightSet.has(normalizeWord(word));
        if (mode === "words") {
          units.push({ text: word, x: cursor, y, w: wordWidths[wi], accent: wordAccent });
          cursor += wordWidths[wi] + spaceW;
        } else {
          const chars = Array.from(word);
          let charX = cursor;
          for (const ch of chars) {
            const cw = measureText(ctx, ch, size, weight);
            units.push({ text: ch, x: charX, y, w: cw, accent: wordAccent });
            charX += cw;
          }
          cursor += wordWidths[wi] + spaceW;
        }
      }
    }
    if (units.length === 0) return;

    const schedule = revealSchedule(units.length, avail);

    const blurOn = typeof ctx.filter === "string";

    for (let i = 0; i < units.length; i++) {
      const unit = units[i];
      const start = schedule.starts[i];
      const raw = segment(local, start, start + schedule.fadeDur);
      if (raw <= 0) continue;
      const p = ease("expo-out", raw);
      const alpha = clamp01(p * 1.8);
      const rise = (1 - p) * size * 0.62;
      const blur = (1 - p) * (1 - p) * size * 0.13;
      ctx.save();
      ctx.globalAlpha *= alpha;
      if (blurOn && blur > 0.25) ctx.filter = `blur(${blur.toFixed(2)}px)`;
      if (underline && unit.accent) {
        const uw = Math.max(unit.w * 0.94, 4);
        const uh = Math.max(3 * u, size * 0.07);
        const uy = unit.y + rise + size * 0.44;
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 1.5);
        fillRR(ctx, unit.x + (unit.w - uw) / 2, uy, uw, uh, uh / 2, withAlpha(accent, 0.5));
        ctx.restore();
      }
      drawText(ctx, unit.text, unit.x, unit.y + rise, {
        size,
        weight,
        color: unit.accent ? accent : primary,
        align: "left",
        baseline: "middle",
        maxWidth: Math.max(unit.w + 4, 8),
      });
      ctx.restore();
    }
  },
});
