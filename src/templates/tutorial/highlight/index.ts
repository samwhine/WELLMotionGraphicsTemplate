import { clamp01, ease } from "../../../engine/easing";
import {
  drawText,
  fillRR,
  measureWidth,
  roundRectPath,
  strokeRR,
  withAlpha,
} from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, openScene, timeScale } from "../../_shared/social-kit";

interface Word {
  text: string;
  hl: boolean;
  w: number;
  x: number;
  line: number;
}

export const highlight: TemplateDef = defineTemplate({
  id: "highlight",
  name: "Highlights",
  category: "tutorial",
  categoryLabel: "Tutorial",
  description: "The highlighter moves to highlight key words in sentences, with small labels on top of the cards.",
  schema: [
    { key: "label", label: "Card label", type: "text", group: "Content" },
    { key: "before", label: "Text before highlight", type: "text", group: "Content" },
    { key: "highlight", label: "Highlighted text", type: "text", group: "Content" },
    { key: "after", label: "Text after highlight", type: "text", group: "Content" },
    { key: "center", label: "Center the text", type: "boolean", group: "Style" },
    { key: "markerHeight", label: "Marker thickness", type: "slider", group: "Style", min: 0.6, max: 1.2, step: 0.01 },
  ],
  defaults: {
    label: "Quick tip",
    before: "Save your work by pressing",
    highlight: "Ctrl + S",
    after: "so that no changes are lost.",
    center: false,
    markerHeight: 0.96,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.42 : 0.86, { panel: true, maxW: 0.92, maxH: 0.88, radius: 40 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, spring } = sc;
    void fontScale;
    const ts = timeScale(avail, 3.0);
    const at = (s: number) => s * ts;
    const label = str(c.params, "label", "");
    const before = str(c.params, "before", "");
    const hlText = str(c.params, "highlight", "");
    const after = str(c.params, "after", "");
    const centered = bool(c.params, "center", false);
    const markerHeight = Math.max(0.6, Math.min(1.2, num(c.params, "markerHeight", 0.96)));

    // Build the word list; highlight words carry the marker flag.
    const tokens: { text: string; hl: boolean }[] = [];
    const pushWords = (text: string, hl: boolean) => {
      for (const w of text.trim().split(/\s+/).filter(Boolean)) tokens.push({ text: w, hl });
    };
    pushWords(before, false);
    pushWords(hlText, true);
    pushWords(after, false);
    if (tokens.length === 0) {
      closeScene(sc);
      return;
    }

    const padX = 76;
    const maxW = W - padX * 2;
    const weight = 600;
    const spaceW = measureWidth(ctx, " ", 100, weight) / 100;

    // Pick a size that fits the text comfortably (max 6 lines).
    const layoutAt = (size: number): { lines: Word[][]; h: number } => {
      const lines: Word[][] = [];
      let line: Word[] = [];
      let x = 0;
      const sp = size * 0.26;
      for (const tok of tokens) {
        const w = measureWidth(ctx, tok.text, size, weight);
        if (line.length > 0 && x + w > maxW) {
          lines.push(line);
          line = [];
          x = 0;
        }
        line.push({ text: tok.text, hl: tok.hl, w, x, line: lines.length });
        x += w + sp;
      }
      if (line.length > 0) lines.push(line);
      const lh = size * 1.48;
      return { lines, h: lines.length * lh };
    };

    let size = 46 * S;
    let layout = layoutAt(size);
    const labelH = label ? 72 * S : 0;
    for (let guard = 0; guard < 12 && (layout.lines.length > 6 || layout.h > H - 260); guard++) {
      size *= 0.92;
      layout = layoutAt(size);
    }
    const lineH = size * 1.48;
    const blockH = layout.lines.length * lineH;
    const top = Math.max(64 + labelH, (H - blockH) / 2 + 14);
    const space = size * 0.26;
    const lineWidths = layout.lines.map((line) => {
      const last = line[line.length - 1];
      return last ? last.x + last.w : 0;
    });

    // Label pill.
    if (label) {
      const lp = clamp01((t - at(0.06)) / 0.4);
      if (lp > 0.002) {
        const lSize = 22 * S;
        const lw = measureWidth(ctx, label, lSize, 650) + 66 * S;
        const lh = 46 * S;
        ctx.save();
        ctx.globalAlpha *= ease("expo-out", lp);
        ctx.translate(0, (1 - ease("expo-out", lp)) * 12);
        fillRR(ctx, padX, 62 * S, lw, lh, lh / 2, withAlpha(accent, 0.14));
        strokeRR(ctx, padX + 1, 62 * S + 1, lw - 2, lh - 2, lh / 2 - 1, withAlpha(accent, 0.4), 1.5);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(padX + 25 * S, 62 * S + lh / 2, 7 * S, 0, Math.PI * 2);
        ctx.fill();
        drawText(ctx, label, padX + 44 * S, 62 * S + lh / 2 + 1, {
          size: lSize,
          weight: 650,
          color: primary,
          baseline: "middle",
          maxWidth: lw - 58 * S,
        });
        ctx.restore();
      }
    }

    // Lines of text with the marker behind the highlighted words.
    for (let li = 0; li < layout.lines.length; li++) {
      const line = layout.lines[li];
      const lineIn = ease("expo-out", clamp01((t - at(0.1 + li * 0.07)) / 0.42));
      if (lineIn <= 0.002) continue;
      const yTop = top + li * lineH;
      const baseMid = yTop + lineH / 2;
      const lineOffset = centered ? Math.max(0, (maxW - lineWidths[li]) / 2) : 0;
      const startX = padX + lineOffset + (1 - lineIn) * 12;

      // Marker rect for contiguous highlighted words on this line.
      const hls = line.filter((w) => w.hl);
      if (hls.length > 0) {
        const first = hls[0];
        const last = hls[hls.length - 1];
        const mx = startX + first.x - 8 * S;
        const mw = last.x + last.w - first.x + 16 * S;
        const mh = size * markerHeight;
        const my = baseMid - mh * 0.52;
        const sweep = clamp01((t - at(0.66 + li * 0.14)) / 0.5);
        if (sweep > 0.001) {
          const e = ease("expo-out", sweep);
          ctx.save();
          ctx.beginPath();
          roundRectPath(ctx, mx - 6, my - 4, (mw + 12) * e, mh + 8, size * 0.28);
          ctx.clip();
          ctx.globalAlpha *= 0.9;
          fillRR(ctx, mx, my, mw, mh, size * 0.24, withAlpha(accent, 0.5));
          fillRR(ctx, mx + mw * 0.04, my + mh * 0.14, mw * 0.78, mh * 0.24, mh * 0.12, "rgba(255,255,255,0.2)");
          ctx.restore();
        }
      }

      ctx.save();
      ctx.globalAlpha *= lineIn;
      for (const w of line) {
        const wx = startX + w.x;
        drawText(ctx, w.text, wx, baseMid + 1, {
          size,
          weight,
          color: w.hl ? primary : withAlpha(primary, 0.82),
          baseline: "middle",
        });
      }
      ctx.restore();
      void space;
      void spaceW;
    }
    void muted;
    void spring;
    closeScene(sc);
  },
});
