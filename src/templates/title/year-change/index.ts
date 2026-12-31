import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, linearGradient, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { drawSpark } from "../../_shared/design-kit";

export const yearChange: TemplateDef = defineTemplate({
  id: "year-change",
  omitFields: ["fontSize"],
  name: "New year",
  category: "title",
  categoryLabel: "Title",
  description: "The old year's numbers roll out and the new year rolls in with spring, labels, and glitter.",
  schema: [
    { key: "fromYear", label: "Old year", type: "text", group: "Content", placeholder: "2025" },
    { key: "toYear", label: "New year", type: "text", group: "Content", placeholder: "2026" },
    { key: "label", label: "Top label", type: "text", group: "Content" },
    { key: "sublabel", label: "Bottom label", type: "text", group: "Content" },
    { key: "sparkles", label: "Sparkles around the year", type: "boolean", group: "Style" },
    { key: "underline", label: "Underline bar", type: "boolean", group: "Style" },
  ],
  defaults: {
    fromYear: "2025",
    toYear: "2026",
    label: "Happy New Year",
    sublabel: "New chapter, new work",
    sparkles: true,
    underline: true,
    duration: 4.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme } = c;
    const local = timing.local;
    const avail = timing.avail;
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const fromYear = str(params, "fromYear", "2025") || "2025";
    const toYear = str(params, "toYear", "2026") || "2026";
    const label = str(params, "label", "");
    const sublabel = str(params, "sublabel", "");
    const sparkles = bool(params, "sparkles", true);
    const underline = bool(params, "underline", true);

    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;
    const yearSize = Math.min(safe.w * 0.3, safe.h * 0.42, 380 * u);
    const labelSize = Math.max(18 * u, Math.min(safe.w * 0.03, 40 * u));
    const subSize = Math.max(16 * u, Math.min(safe.w * 0.022, 30 * u));

    const switchAt = avail * 0.3;

    // Decorative glow behind the new year.
    const glowP = ease("expo-out", clamp01((local - switchAt + 0.12) / 0.7));
    if (glowP > 0.01) {
      ctx.save();
      ctx.globalAlpha *= 0.55 * glowP;
      const g = ctx.createRadialGradient(cx, cy, yearSize * 0.1, cx, cy, yearSize * 1.5);
      g.addColorStop(0, withAlpha(accent, 0.55));
      g.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(safe.x, safe.y, safe.w, safe.h);
      ctx.restore();
    }

    // Label top.
    if (label) {
      const lp = ease("expo-out", clamp01((local - 0.08) / 0.45));
      drawText(ctx, label.toUpperCase(), cx, cy - yearSize * 0.66 - labelSize * 1.25 + (1 - lp) * 14, {
        size: labelSize,
        weight: 650,
        color: mutedColor(theme.muted, primary, params),
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.86,
        alpha: lp,
        tracking: labelSize * 0.18,
      });
    }

    // Old year: arrives, then slides up + blurs out at switchAt.
    const oldIn = ease("expo-out", clamp01(local / (switchAt * 0.55)));
    const oldOut = ease("ease-in", clamp01((local - switchAt + 0.2) / 0.34));
    if (oldOut < 1) {
      ctx.save();
      ctx.globalAlpha *= oldIn * (1 - oldOut);
      ctx.translate(cx, cy - oldOut * yearSize * 0.42);
      ctx.scale(1 - 0.08 * oldOut, 1 - 0.08 * oldOut);
      drawText(ctx, fromYear, 0, 2 * u, {
        size: yearSize,
        weight: 750,
        color: primary,
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.82,
        tracking: -yearSize * 0.035,
      });
      ctx.restore();
    }

    // New year: springs in with an accent gradient.
    const newP = clamp01((local - switchAt) / (avail * 0.36));
    if (newP > 0) {
      const sp = 1 - Math.pow(1 - newP, 3);
      const overshoot = 1 + Math.sin(newP * Math.PI) * 0.09;
      const sc = (0.55 + 0.45 * sp) * overshoot;
      ctx.save();
      ctx.globalAlpha *= clamp01(newP * 4);
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      const grad = linearGradient(ctx, 0, -yearSize * 0.45, 0, yearSize * 0.45, [
        [0, accent],
        [0.55, accent],
        [1, withAlpha(accent, 0.62)],
      ]);
      ctx.save();
      ctx.shadowColor = withAlpha(accent, 0.4);
      ctx.shadowBlur = 44 * u;
      ctx.shadowOffsetY = 14 * u;
      drawText(ctx, toYear, 0, 2 * u, {
        size: yearSize,
        weight: 750,
        color: grad as unknown as string,
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.84,
        tracking: -yearSize * 0.035,
      });
      ctx.restore();
      ctx.restore();
    }

    // Underline bar under the year.
    const barP = ease("expo-out", clamp01((local - switchAt - 0.16) / 0.45));
    if (barP > 0.001 && underline) {
      const bw = Math.min(safe.w * 0.3, 260 * u) * barP;
      const bh = Math.max(5, 9 * u);
      fillRR(ctx, cx - bw / 2, cy + yearSize * 0.5, bw, bh, bh / 2, accent);
    }

    // Sublabel.
    if (sublabel) {
      const sp = ease("expo-out", clamp01((local - switchAt - 0.3) / 0.45));
      drawText(ctx, sublabel, cx, cy + yearSize * 0.5 + subSize * 1.8 + (1 - sp) * 12, {
        size: subSize,
        weight: 500,
        color: mutedColor(theme.muted, primary, params),
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.84,
        alpha: sp,
      });
    }

    // Sparkles around the new year.
    const sparks = [
      [0.16, 0.2, 1.1],
      [0.86, 0.26, 0.9],
      [0.08, 0.66, 0.8],
      [0.9, 0.68, 1.2],
      [0.24, 0.84, 0.7],
      [0.74, 0.1, 0.85],
    ];
    if (sparkles) {
      for (let i = 0; i < sparks.length; i++) {
        const life = local - (switchAt + 0.08 + i * 0.07);
        if (life < 0) continue;
        const p = clamp01(life / 0.9);
        const tw = Math.pow(Math.sin(p * Math.PI), 0.7);
        const r = Math.min(safe.w, safe.h) * 0.035 * sparks[i][2] * (0.5 + 0.5 * tw);
        drawSpark(ctx, safe.x + safe.w * sparks[i][0], safe.y + safe.h * sparks[i][1], r * tw, i % 2 === 0 ? accent : "#ffffff");
      }
    }
    void u;
  },
});

function mutedColor(muted: string, primary: string, params: Record<string, unknown>): string {
  return typeof params.color === "string" && params.color.trim() !== "" ? primary : muted;
}
