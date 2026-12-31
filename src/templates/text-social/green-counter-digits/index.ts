import { clamp01, ease } from "../../../engine/easing";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { counterValueAt } from "../../_shared/counter-motion";
import { drawCounterNumber } from "../../_shared/counter-ui";
import { DEFAULT_CHROMA, layoutGreenNumber, paintGreenScreen } from "../../_shared/green-counter";

const INK = "#ffffff";
const OUTLINE = "#063d1d";

export const greenCounterDigits: TemplateDef = defineTemplate({
  id: "green-counter-digits",
  name: "Green screen number (digits only)",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "A bare rolling number on a chroma-key green screen, no label, no bar, just digits. Chroma color, separator, range, and speed are all adjustable.",
  schema: [
    { key: "from", label: "Initial value", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "to", label: "Final value", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "separator", label: "Thousands separator (dot)", type: "boolean", group: "Content" },
    { key: "speed", label: "Calculation speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "chroma", label: "Chroma color", type: "color", group: "Style", help: "Default #00B140. The background is always full solid so it's easy to key." },
    { key: "outlineColor", label: "Outline color", type: "color", group: "Style" },
    { key: "showShadow", label: "Drop shadow on digits", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    bg: "solid",
    bg1: DEFAULT_CHROMA,
    bg2: DEFAULT_CHROMA,
    chroma: DEFAULT_CHROMA,
    outlineColor: OUTLINE,
    showShadow: true,
    from: 0,
    to: 12480,
    separator: true,
    speed: 1,
    duration: 4.2,
    enter: "none",
    exit: "none",
    enterDur: 0.1,
    exitDur: 0.1,
    delay: 0.15,
    spring: "lembut",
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
    const separator = bool(c.params, "separator", true);
    const speed = Math.max(0.5, num(c.params, "speed", 1));
    const showShadow = bool(c.params, "showShadow", true);
    const outlineRaw = str(c.params, "outlineColor", OUTLINE).trim();
    const outline = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(outlineRaw) ? outlineRaw : OUTLINE;
    const from = Math.round(num(c.params, "from", 0));
    const to = Math.round(num(c.params, "to", 12480));
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const lay = layoutGreenNumber(ctx, {
      cx,
      cy: 0,
      maxW: safe.w * 0.9,
      maxSize: Math.min(safe.h * 0.44, safe.w * 0.36, 560 * u) * fs,
      prefix: "",
      suffix: "",
      from,
      to,
      separator,
      weight: 800,
      auxScale: 0.46,
      gapScale: 0.08,
    });

    const dur = Math.max(0.6, Math.min(Math.max(0.4, avail - 0.2), 2.8 / speed));
    const rawP = clamp01((local - 0.1) / dur);
    const value = counterValueAt(from, to, ease("ease-out", rawP));
    const fadeIn = ease("expo-out", clamp01(local / 0.3));

    ctx.save();
    ctx.globalAlpha *= fadeIn;
    drawCounterNumber(ctx, {
      slots: lay.slots,
      value,
      cx: lay.numberCx,
      cy,
      size: lay.size,
      digitW: lay.digitW,
      sepW: lay.sepW,
      direction: to >= from ? 1 : -1,
      style: {
        color: INK,
        separatorColor: INK,
        strokeColor: outline,
        strokeWidth: lay.size * 0.085,
        shadowColor: showShadow ? "rgba(0,0,0,0.26)" : undefined,
        shadowOffsetY: showShadow ? lay.size * 0.04 : 0,
        weight: 800,
      },
    });
    ctx.restore();
  },
});
