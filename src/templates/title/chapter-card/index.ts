import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, withAlpha, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";

export const chapterCard: TemplateDef = defineTemplate({
  id: "chapter-card",
  name: "Chapter cards",
  category: "title",
  categoryLabel: "Title",
  description: "Chapter opening cards with giant transparent numbers on the back, titles that appear by line, accent lines, and subtitles.",
  schema: [
    { key: "kicker", label: "Kicker", type: "text", group: "Content", placeholder: "CHAPTER" },
    { key: "number", label: "Chapter number", type: "text", group: "Content", placeholder: "01" },
    { key: "title", label: "Chapter title", type: "text", group: "Content", placeholder: "Title" },
    { key: "subtitle", label: "Subtitle", type: "text", group: "Content" },
    { key: "showGhost", label: "Giant number behind", type: "boolean", group: "Style" },
    { key: "barScale", label: "Accent line length", type: "slider", group: "Style", min: 0.5, max: 1.5, step: 0.05 },
  ],
  defaults: {
    style: "light",
    accent: "#f97316",
    kicker: "CHAPTER",
    number: "01",
    title: "The Beginning",
    subtitle: "How it all started from one small idea.",
    showGhost: true,
    barScale: 1,
    duration: 4.6,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme } = c;
    const local = timing.local;
    const fs = fontScale(params);
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const custom = str(params, "color", "").trim() !== "";
    const muted = custom ? withAlpha(primary, 0.66) : theme.muted;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const kicker = str(params, "kicker", "CHAPTER").trim().toUpperCase();
    const number = str(params, "number", "01").trim();
    const title = str(params, "title", "").trim();
    const subtitle = str(params, "subtitle", "").trim();
    const showGhost = bool(params, "showGhost", true);
    const barScale = Math.min(1.5, Math.max(0.5, num(params, "barScale", 1)));

    // Ghost chapter number drifting slowly behind the text.
    if (number && showGhost) {
      const gSize = Math.min(safe.w * 0.62, safe.h * 0.95, 760 * u) * fs;
      const drift = ease("ease-out", clamp01(local / Math.max(1, timing.avail)));
      const gScale = 1.07 - 0.07 * drift;
      const gAlpha = 0.16 * ease("ease-out", clamp01(local / 0.6));
      ctx.save();
      ctx.translate(cx, cy + gSize * 0.04 - drift * gSize * 0.04);
      ctx.scale(gScale, gScale);
      drawText(ctx, number, 0, 0, {
        size: gSize,
        weight: 900,
        color: withAlpha(accent, gAlpha),
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.9,
      });
      ctx.restore();
    }

    // Title lines (auto-fit to two lines).
    let tSize = Math.min(safe.w * 0.1, safe.h * 0.15, 140 * u) * fs;
    const maxTitleW = safe.w * 0.78;
    let lines: string[] = title ? wrapLines(ctx, title, maxTitleW, tSize, 800) : [];
    for (let guard = 0; guard < 12 && lines.length > 2; guard++) {
      tSize *= 0.9;
      lines = wrapLines(ctx, title, maxTitleW, tSize, 800);
    }
    lines = lines.slice(0, 2);
    const tLH = tSize * 1.08;
    const titleH = lines.length * tLH;

    const kickText = [kicker, number].filter(Boolean).join(" ");
    const kickSize = Math.max(18 * u * fs, Math.min(30 * u * fs, safe.w * 0.026));
    const kickH = kickText ? kickSize * 1.4 : 0;
    const gap1 = kickText && titleH > 0 ? kickSize * 0.9 : 0;
    const barW = Math.min(safe.w * 0.09, 110 * u) * barScale;
    const barH = Math.max(4, 6 * u);
    const gap2 = titleH > 0 ? tSize * 0.32 : 0;
    const hasBar = titleH > 0 || subtitle.length > 0;
    const gap3 = subtitle && hasBar ? 24 * u : 0;

    const subSize = Math.max(20 * u * fs, Math.min(34 * u * fs, safe.w * 0.032));
    const subLines = subtitle ? wrapLines(ctx, subtitle, safe.w * 0.66, subSize, 500).slice(0, 2) : [];
    const subLH = subSize * 1.32;
    const subH = subLines.length * subLH;

    const totalH = kickH + gap1 + titleH + gap2 + (hasBar ? barH : 0) + gap3 + subH;
    const top = Math.max(safe.y + 20 * u, cy - totalH / 2);

    // Kicker.
    if (kickText) {
      const kIn = ease("expo-out", clamp01((local - 0.04) / 0.4));
      drawText(ctx, kickText, cx, top + kickH / 2, {
        size: kickSize,
        weight: 700,
        color: accent,
        align: "center",
        baseline: "middle",
        alpha: kIn,
        tracking: kickSize * 0.16,
        maxWidth: safe.w * 0.8,
      });
    }

    // Title lines masked reveal.
    let y = top + kickH + gap1;
    for (let i = 0; i < lines.length; i++) {
      const lp = ease("expo-out", clamp01((local - 0.12 - i * 0.1) / 0.55));
      if (lp > 0.002) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(safe.x, y - tLH * 0.08, safe.w, tLH * 1.16);
        ctx.clip();
        drawText(ctx, lines[i], cx, y + (1 - lp) * tLH, {
          size: tSize,
          weight: 800,
          color: primary,
          align: "center",
          baseline: "top",
          alpha: clamp01(lp * 1.5),
          maxWidth: maxTitleW,
        });
        ctx.restore();
      }
      y += tLH;
    }

    // Accent bar grows from the centre.
    y += gap2;
    if (hasBar) {
      const bp = ease("expo-out", clamp01((local - 0.42) / 0.45));
      const w = barW * bp;
      if (w > 1) fillRR(ctx, cx - w / 2, y, w, barH, barH / 2, accent);
      y += barH;
    }
    y += gap3;

    // Subtitle.
    if (subLines.length > 0) {
      const sp = ease("expo-out", clamp01((local - 0.5) / 0.5));
      if (sp > 0.002) {
        for (let i = 0; i < subLines.length; i++) {
          drawText(ctx, subLines[i], cx, y + i * subLH + (1 - sp) * 16 * u, {
            size: subSize,
            weight: 500,
            color: muted,
            align: "center",
            baseline: "top",
            alpha: sp,
            maxWidth: safe.w * 0.72,
          });
        }
      }
    }
  },
});
