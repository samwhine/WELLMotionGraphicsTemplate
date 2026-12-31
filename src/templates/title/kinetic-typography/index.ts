import { clamp01, ease } from "../../../engine/easing";
import {
  drawText,
  fillRR,
  linearGradient,
  measureWidth,
  withAlpha,
} from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";

export const kineticTypography: TemplateDef = defineTemplate({
  id: "kinetic-typography",
  name: "Kinetic typography",
  category: "title",
  categoryLabel: "Title",
  description: "Words appear one by one with spring, emphasis words are accent colored and underlined.",
  schema: [
    { key: "text", label: "Text", type: "textarea", group: "Content", placeholder: "Make movement, not just appear" },
    { key: "emphasis", label: "Emphasis word (number, 0 = none)", type: "number", group: "Content", min: 0, max: 12, step: 1 },
    { key: "subtext", label: "Subtext", type: "text", group: "Content" },
    { key: "uppercase", label: "All capital letters", type: "boolean", group: "Style" },
    { key: "underline", label: "Underline the emphasized word", type: "boolean", group: "Style" },
    { key: "stagger", label: "Delay between words", type: "slider", group: "Motion", min: 0.02, max: 0.2, step: 0.01 },
  ],
  defaults: {
    text: "Make movement, not just appear",
    emphasis: 2,
    subtext: "Motion graphics for all screens",
    uppercase: true,
    underline: true,
    stagger: 0.07,
    duration: 4.5,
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
    const { ctx, safe, u, params, theme } = c;
    const fs = fontScale(params);
    const local = timing.local;
    const spring = str(params, "spring", "lembut");
    const raw = str(params, "text", "").trim();
    if (!raw) return;
    const display = bool(params, "uppercase", true) ? raw.toUpperCase() : raw;
    const words = display.split(/\s+/).filter(Boolean).slice(0, 18);
    const emphasis = num(params, "emphasis", 0) - 1;
    const subtext = str(params, "subtext", "").trim();
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const muted = theme.muted;
    const underline = bool(params, "underline", true);
    const stagger = Math.min(0.2, Math.max(0.02, num(params, "stagger", 0.07)));

    const maxW = safe.w * 0.86;
    const subSize = Math.max(18 * u, Math.min(safe.w * 0.026, 34 * u)) * fs;
    const subBlock = subtext ? subSize * 2.2 : 0;

    // Choose the largest size (up to a cap) that fits within 4 lines and the safe width.
    let size = Math.min(safe.h * 0.19, safe.w * 0.105) * fs;
    const enterDur = 0.62;
    const gapPerWord = stagger * Math.min(1, Math.max(0.35, (timing.avail - enterDur) / (words.length * stagger + 0.5)));
    const solve = (s: number) => {
      const space = s * 0.28;
      const lines: { tokens: { w: number; idx: number }[]; width: number }[] = [];
      let cur: { w: number; idx: number }[] = [];
      let curW = 0;
      let tooWide = false;
      for (let i = 0; i < words.length; i++) {
        const w = measureWidth(ctx, words[i], s, 700);
        if (w > maxW) tooWide = true;
        const add = cur.length === 0 ? w : space + w;
        if (cur.length > 0 && curW + add > maxW) {
          lines.push({ tokens: cur, width: curW });
          cur = [{ w, idx: i }];
          curW = w;
        } else {
          cur.push({ w, idx: i });
          curW += add;
        }
      }
      if (cur.length > 0) lines.push({ tokens: cur, width: curW });
      return { lines, tooWide };
    };
    let layout = solve(size);
    for (let guard = 0; guard < 14 && (layout.lines.length > 4 || layout.tooWide); guard++) {
      size *= 0.9;
      layout = solve(size);
    }
    const lineH = size * 1.08;
    const space = size * 0.28;
    const blockH = layout.lines.length * lineH;
    const totalH = blockH + subBlock;
    const top = safe.y + (safe.h - totalH) / 2 - 6 * u;
    const cx = safe.x + safe.w / 2;

    layout.lines.forEach((line, li) => {
      let x = cx - line.width / 2;
      const baseY = top + li * lineH + lineH * 0.5;
      for (const tok of line.tokens) {
        const at = 0.02 + tok.idx * gapPerWord;
        const p = springProgress(local, at, spring, enterDur);
        if (p > 0.001) {
          const isEm = tok.idx === emphasis;
          const sc = Math.min(1.08, 0.62 + 0.38 * p);
          const alpha = clamp01(p * 2.6);
          const yy = baseY + (1 - ease("expo-out", clamp01(p))) * size * 0.42;
          const wx = x + tok.w / 2;
          ctx.save();
          ctx.globalAlpha *= alpha;
          ctx.translate(wx, yy);
          ctx.scale(sc, sc);
          if (isEm) {
            const grad = linearGradient(ctx, -tok.w / 2, -size / 2, tok.w / 2, size / 2, [
              [0, accent],
              [0.55, accent],
              [1, withAlpha(accent, 0.72)],
            ]);
            drawText(ctx, words[tok.idx], 0, 0, {
              size,
              weight: 700,
              color: grad as unknown as string,
              align: "center",
              baseline: "middle",
              tracking: -0.03 * size,
            });
          } else {
            drawText(ctx, words[tok.idx], 0, 0, {
              size,
              weight: 700,
              color: primary,
              align: "center",
              baseline: "middle",
              tracking: -0.03 * size,
            });
          }
          ctx.restore();
        }
        if (tok.idx === emphasis && underline) {
          // Underline grows after the emphasised word lands.
          const up = ease("expo-out", clamp01((local - at - 0.22) / 0.4));
          if (up > 0.001) {
            const barH = Math.max(4, size * 0.075);
            const barY = baseY + size * 0.54;
            fillRR(ctx, x, barY, tok.w * up, barH, barH / 2, accent);
          }
        }
        x += tok.w + space;
      }
    });

    if (subtext) {
      const sp = ease("expo-out", clamp01((local - 0.55) / 0.5));
      if (sp > 0.001) {
        drawText(ctx, subtext, cx, top + blockH + 30 * u + subSize * 0.2 + (1 - sp) * 14 * u, {
          size: subSize,
          weight: 500,
          color: muted,
          align: "center",
          baseline: "top",
          maxWidth: maxW,
          alpha: sp,
        });
      }
    }
  },
});
