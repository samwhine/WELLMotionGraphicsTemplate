import { clamp01, ease } from "../../../engine/easing";
import { fontString } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { counterValueAt } from "../../_shared/counter-motion";
import { drawCounterNumber } from "../../_shared/counter-ui";
import {
  DEFAULT_CHROMA,
  layoutGreenNumber,
  outlinedLabel,
  paintGreenScreen,
} from "../../_shared/green-counter";

const INK = "#ffffff";
const OUTLINE = "#063d1d";

export const greenCounter: TemplateDef = defineTemplate({
  id: "green-counter",
  name: "Green screen counter (polos)",
  category: "text-social",
  categoryLabel: "Teks & sosial",
  description: "Penghitung angka polos di atas layar hijau chroma-key: angka besar bergulir mulus, label opsional, warna chroma bisa diatur.",
  schema: [
    { key: "label", label: "Label", type: "text", group: "Konten", placeholder: "Pengikut baru" },
    { key: "from", label: "Nilai awal", type: "number", group: "Konten", min: 0, max: 1000000000, step: 1 },
    { key: "to", label: "Nilai akhir", type: "number", group: "Konten", min: 0, max: 1000000000, step: 1 },
    { key: "prefix", label: "Prefix", type: "text", group: "Konten", placeholder: "Rp" },
    { key: "suffix", label: "Suffix", type: "text", group: "Konten", placeholder: "+" },
    { key: "separator", label: "Pemisah ribuan (titik)", type: "boolean", group: "Konten" },
    { key: "speed", label: "Kecepatan hitung", type: "slider", group: "Gerak", min: 0.5, max: 2, step: 0.05 },
    { key: "chroma", label: "Warna chroma", type: "color", group: "Gaya", help: "Default #00B140. Latar selalu solid penuh agar mudah di-key." },
  ],
  defaults: {
    style: "light",
    bg: "solid",
    bg1: DEFAULT_CHROMA,
    bg2: DEFAULT_CHROMA,
    chroma: DEFAULT_CHROMA,
    label: "Pengikut baru",
    from: 0,
    to: 12480,
    prefix: "",
    suffix: "+",
    separator: true,
    speed: 1,
    duration: 4.5,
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
      label: "Latar",
      options: [
        { value: "solid", label: "Hijau solid (chroma)" },
        { value: "transparent", label: "Transparan (alpha)" },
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
    const speed = Math.max(0.5, num(c.params, "speed", 1));
    const from = Math.round(num(c.params, "from", 0));
    const to = Math.round(num(c.params, "to", 12480));
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const lay = layoutGreenNumber(ctx, {
      cx,
      cy: 0,
      maxW: safe.w * 0.88,
      maxSize: Math.min(safe.h * 0.36, safe.w * 0.3, 430 * u) * fs,
      prefix,
      suffix,
      from,
      to,
      separator,
      weight: 800,
      auxScale: 0.46,
      gapScale: 0.08,
    });
    const numberCy = cy + (label ? lay.size * 0.1 : 0);
    const labelSize = Math.max(20 * u * fs, Math.min(lay.size * 0.24, 64 * u * fs));
    const labelY = numberCy - lay.size * 0.74;
    const barH = Math.max(4 * u, lay.size * 0.035);
    const barY = numberCy + lay.size * 0.62;

    const dur = Math.max(0.6, Math.min(Math.max(0.4, avail - 0.2), 2.8 / speed));
    const rawP = clamp01((local - 0.1) / dur);
    const value = counterValueAt(from, to, ease("ease-out", rawP));

    const fadeIn = ease("expo-out", clamp01(local / 0.35));
    ctx.save();
    ctx.globalAlpha *= fadeIn;

    if (label) {
      outlinedLabel(ctx, label, cx, labelY, labelSize, INK, OUTLINE, labelSize * 0.18, 800, safe.w * 0.84);
    }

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
        separatorColor: INK,
        strokeColor: OUTLINE,
        strokeWidth: lay.size * 0.085,
        shadowColor: "rgba(0,0,0,0.26)",
        shadowOffsetY: lay.size * 0.04,
        weight: 800,
      },
    });

    // Prefix/suffix in the same outlined style, centred on the digits.
    const auxStroke = lay.auxSize * 0.085;
    const paintAux = (text: string, x: number, fill: string): void => {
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
      ctx.fillStyle = fill;
      ctx.fillText(text, x, numberCy);
      ctx.restore();
    };
    paintAux(prefix, lay.prefixX + lay.prefixW / 2, INK);
    paintAux(suffix, lay.suffixX + lay.suffixW / 2, INK);

    // Thin underline grows with the count so the bar visibly fills to 100%.
    const lineP = ease("ease-out", rawP);
    const maxLineW = Math.min(lay.totalW * 0.42, safe.w * 0.42);
    const lineW = Math.max(barH * 2, maxLineW * lineP);
    if (lineP > 0.002) {
      const g = ctx.createLinearGradient(cx - lineW / 2, 0, cx + lineW / 2, 0);
      g.addColorStop(0, INK);
      g.addColorStop(0.5, "#ffe14d");
      g.addColorStop(1, INK);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(cx - lineW / 2, barY - barH / 2, lineW, barH, barH / 2);
      ctx.fill();
    }
    ctx.restore();
  },
});
