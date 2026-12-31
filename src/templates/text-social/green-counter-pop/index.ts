import { clamp01, ease } from "../../../engine/easing";
import { fillRR, fontString, measureWidth } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { counterValueAt } from "../../_shared/counter-motion";
import { drawCounterNumber } from "../../_shared/counter-ui";
import { drawBurst, drawSpark } from "../../_shared/design-kit";
import { inkOn } from "../../_shared/social-kit";
import {
  DEFAULT_CHROMA,
  layoutGreenNumber,
  paintGreenScreen,
} from "../../_shared/green-counter";

const INK = "#ffffff";
const POP = "#ffe14d";
const OUTLINE = "#063d1d";

export const greenCounterPop: TemplateDef = defineTemplate({
  id: "green-counter-pop",
  name: "Green screen counter pops",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "Energetic number counter over a green screen: yellow pill labels, digits bouncing and changing color as they spin, accent lines and particle explosions when numbers land.",
  schema: [
    { key: "label", label: "Labels", type: "text", group: "Content", placeholder: "New followers" },
    { key: "from", label: "Initial value", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "to", label: "Final value", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "prefix", label: "Prefix", type: "text", group: "Content", placeholder: "Rp" },
    { key: "suffix", label: "Suffix", type: "text", group: "Content", placeholder: "+" },
    { key: "separator", label: "Thousands separator (dot)", type: "boolean", group: "Content" },
    { key: "speed", label: "Calculation speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "chroma", label: "Chroma color", type: "color", group: "Style", help: "Default #00B140. The background is always full solid so it's easy to key." },
    { key: "popColor", label: "Pop accent color", type: "color", group: "Style" },
    { key: "showRays", label: "Rotating ray ring", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    bg: "solid",
    bg1: DEFAULT_CHROMA,
    bg2: DEFAULT_CHROMA,
    chroma: DEFAULT_CHROMA,
    popColor: POP,
    showRays: true,
    label: "New followers",
    from: 0,
    to: 12480,
    prefix: "",
    suffix: "+",
    separator: true,
    speed: 1.25,
    duration: 4.5,
    enter: "none",
    exit: "none",
    enterDur: 0.1,
    exitDur: 0.1,
    delay: 0.15,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  omitFields: ["style", "color", "accent", "bg2"],
  fieldOverrides: {
    bg: {
      label: "Background",
      options: [
        { value: "solid", label: "Solid green (chroma)" },
        { value: "transparent", label: "Transparent (alpha)" },
      ],
    },
    bg1: { visibleWhen: { key: "bg", in: ["solid"] } },
  },
  render(c) {
    paintGreenScreen(c);
    const { ctx, safe, u } = c;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;

    const fs = num(c.params, "fontSize", 100) / 100;
    const label = str(c.params, "label", "").trim().toUpperCase();
    const prefix = str(c.params, "prefix", "");
    const suffix = str(c.params, "suffix", "");
    const separator = bool(c.params, "separator", true);
    const speed = Math.max(0.5, num(c.params, "speed", 1.25));
    const showRays = bool(c.params, "showRays", true);
    const popRaw = str(c.params, "popColor", POP).trim();
    const pop = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(popRaw) ? popRaw : POP;
    const pillInk = inkOn(pop);
    const from = Math.round(num(c.params, "from", 0));
    const to = Math.round(num(c.params, "to", 12480));
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;
    const minSide = Math.min(safe.w, safe.h);

    const lay = layoutGreenNumber(ctx, {
      cx,
      cy: 0,
      maxW: safe.w * 0.86,
      maxSize: Math.min(safe.h * 0.33, safe.w * 0.28, 400 * u) * fs,
      prefix,
      suffix,
      from,
      to,
      separator,
      weight: 800,
      auxScale: 0.44,
      gapScale: 0.07,
    });
    const pillH = Math.max(44 * u, lay.size * 0.19);
    const pillSize = pillH * 0.52;
    const numberCy = cy + (label ? lay.size * 0.12 : 0);
    const pillY = numberCy - lay.size * 0.72 - pillH / 2;
    const barH = Math.max(5 * u, lay.size * 0.038);
    const barY = numberCy + lay.size * 0.6;
    const maxLineW = Math.min(lay.totalW * 0.5, safe.w * 0.46);

    const dur = Math.max(0.55, Math.min(Math.max(0.4, avail - 0.24), 2.5 / speed));
    const rawP = clamp01((local - 0.08) / dur);
    const value = counterValueAt(from, to, ease("ease-out", rawP));
    const completeAt = 0.08 + dur;
    const done = local >= completeAt;

    // Rotating ray ring behind the block (foreground decoration over pure chroma).
    const rot = c.t * 0.22;
    const longLen = minSide * 0.075;
    const shortLen = longLen * 0.48;
    const rayThick = minSide * 0.013;
    const rayR = Math.min(
      minSide * 0.48 - longLen,
      Math.max(lay.totalW / 2, lay.size * 0.74) + lay.size * 0.28,
    );
    const rayAlpha = clamp01(local / 0.3) * 0.42;
    if (showRays && rayAlpha > 0.01) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const rays = 22;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const len = i % 2 === 0 ? longLen : shortLen;
        ctx.save();
        ctx.rotate(a);
        fillRR(ctx, rayR, -rayThick / 2, len, rayThick, rayThick / 2, `rgba(255,255,255,${rayAlpha.toFixed(3)})`);
        ctx.restore();
      }
      ctx.restore();
    }

    // Content entrance: quick fade + gentle scale pop, centred on the number block.
    const inP = clamp01(local / 0.34);
    const inScale = 0.86 + 0.14 * ease("back-out", inP);
    const inAlpha = ease("ease-out", clamp01(local / 0.2));

    // Damped bounce right after the counter lands on its target.
    let bounce = 0;
    if (done) {
      const dt = local - completeAt;
      bounce = Math.exp(-dt * 5.2) * Math.sin(dt * 23) * 0.075;
    }
    const blockScale = inScale * (1 + bounce);

    ctx.save();
    ctx.globalAlpha *= inAlpha;
    ctx.translate(cx, numberCy);
    ctx.scale(blockScale, blockScale);
    ctx.translate(-cx, -numberCy);

    // Label pill.
    if (label) {
      const textW = measureWidth(ctx, label, pillSize, 800);
      const pillW = Math.min(safe.w * 0.84, textW + pillSize * 1.5);
      const pillPop = springProgress(local, 0.02, "memantul", 0.5);
      const ps = pillPop > 0.002 ? 1 : 0;
      if (ps) {
        const fit = Math.min(1, (pillW - pillSize * 1.2) / Math.max(1, textW));
        const shownSize = pillSize * fit;
        ctx.save();
        ctx.translate(cx, pillY);
        ctx.scale(Math.min(1.08, pillPop), Math.min(1.08, pillPop));
        ctx.translate(-cx, -pillY);
        const pw = Math.min(safe.w * 0.84, measureWidth(ctx, label, shownSize, 800) + pillSize * 1.5);
        fillRR(ctx, cx - pw / 2, pillY - pillH / 2, pw, pillH, pillH / 2, pop);
        ctx.save();
        ctx.font = fontString(shownSize, 800);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = pillInk;
        ctx.fillText(label, cx, pillY + shownSize * 0.04);
        ctx.restore();
        ctx.restore();
      }
    }

    // Rolling digits.
    drawCounterNumber(ctx, {
      slots: lay.slots,
      value,
      cx: lay.numberCx,
      cy: numberCy,
      size: lay.size,
      digitW: lay.digitW,
      sepW: lay.sepW,
      direction: to >= from ? 1 : -1,
      style: {
        color: INK,
        rollColor: pop,
        separatorColor: pop,
        strokeColor: OUTLINE,
        strokeWidth: lay.size * 0.095,
        shadowColor: "rgba(0,0,0,0.28)",
        shadowOffsetY: lay.size * 0.045,
        weight: 800,
        pop: 0.16,
      },
    });

    // Prefix / suffix in yellow with the same dark outline.
    const auxStroke = lay.auxSize * 0.095;
    const paintAux = (text: string, x: number): void => {
      if (!text) return;
      ctx.save();
      ctx.font = fontString(lay.auxSize, 800);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = auxStroke;
      ctx.strokeText(text, x, numberCy);
      ctx.fillStyle = pop;
      ctx.fillText(text, x, numberCy);
      ctx.restore();
    };
    paintAux(prefix, lay.prefixX + lay.prefixW / 2);
    paintAux(suffix, lay.suffixX + lay.suffixW / 2);

    // Underline bar grows with the count, flanked by pulsing sparks.
    const lineP = ease("ease-out", rawP);
    if (lineP > 0.002) {
      const lineW = Math.max(barH * 2, maxLineW * lineP);
      fillRR(ctx, cx - lineW / 2, barY - barH / 2, lineW, barH, barH / 2, INK);
      const starR = barH * 2.3;
      const tw = 0.78 + 0.22 * Math.sin(c.t * 9);
      drawSpark(ctx, cx - maxLineW / 2 - starR * 1.4, barY, starR * tw * clamp01(lineP * 3), pop, 4);
      drawSpark(ctx, cx + maxLineW / 2 + starR * 1.4, barY, starR * (1.56 - tw) * clamp01(lineP * 3), INK, 4);
    }
    ctx.restore();

    // Completion burst and a pair of spark flashes outside the block.
    const burstSize = lay.size * 1.45;
    drawBurst(ctx, cx, numberCy, local, completeAt, pop, burstSize, 18);
    drawBurst(ctx, cx, numberCy, local, completeAt + 0.1, INK, burstSize * 0.8, 12);

    if (done) {
      const dt = local - completeAt;
      const flash = clamp01(1 - dt / 0.55);
      if (flash > 0.01) {
        const sr = lay.size * 0.32 * flash;
        const edge = Math.min(safe.w * 0.46, lay.totalW / 2 + lay.size * 0.42);
        drawSpark(ctx, cx - edge, numberCy - lay.size * 0.34, sr, pop, 4);
        drawSpark(ctx, cx + edge, numberCy + lay.size * 0.26, sr * 0.85, INK, 5);
      }
    }
  },
});
