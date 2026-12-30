import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { tsFormatInt } from "../../_shared/textsocial-ui";

export const counter: TemplateDef = defineTemplate({
  id: "counter",
  name: "Counter",
  category: "text-social",
  categoryLabel: "Teks & sosial",
  description: "Angka berjalan (odometer rolling) dari nilai awal ke nilai akhir dengan prefix, suffix, pemisah ribuan, dan label.",
  schema: [
    { key: "label", label: "Label", type: "text", group: "Konten", placeholder: "Pengikut baru" },
    { key: "from", label: "Nilai awal", type: "number", group: "Konten", min: 0, max: 1000000000, step: 1 },
    { key: "to", label: "Nilai akhir", type: "number", group: "Konten", min: 0, max: 1000000000, step: 1 },
    { key: "prefix", label: "Prefix", type: "text", group: "Konten", placeholder: "Rp" },
    { key: "suffix", label: "Suffix", type: "text", group: "Konten", placeholder: "+" },
    { key: "separator", label: "Pemisah ribuan (titik)", type: "boolean", group: "Konten" },
    { key: "showCard", label: "Tampilkan kartu", type: "boolean", group: "Gaya" },
    { key: "speed", label: "Kecepatan hitung", type: "slider", group: "Gerak", min: 0.5, max: 2, step: 0.05 },
  ],
  defaults: {
    style: "dark",
    accent: "#0a84ff",
    label: "Pengikut baru",
    from: 0,
    to: 12480,
    prefix: "",
    suffix: "+",
    separator: true,
    showCard: true,
    speed: 1,
    duration: 4.5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, theme, u } = c;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;
    const fs = num(params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const muted = theme.muted;
    const label = str(params, "label", "");
    const prefix = str(params, "prefix", "");
    const suffix = str(params, "suffix", "");
    const separator = bool(params, "separator", true);
    const showCard = bool(params, "showCard", true);
    const speed = Math.max(0.5, num(params, "speed", 1));
    const from = num(params, "from", 0);
    const to = num(params, "to", 12480);
    const isGlass = theme.isGlass;

    const cardW = Math.min(safe.w * 0.84, safe.h * (safe.w < safe.h ? 1.15 : 1.55), 1080 * u);
    const cardH = Math.min(safe.h * 0.62, cardW * 0.52, 540 * u);
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    // Card
    const enterP = clamp01(local / 0.45);
    const enterEase = ease("expo-out", enterP);
    ctx.save();
    ctx.globalAlpha *= clamp01(enterP * 2.2);
    ctx.translate(cx, cy);
    ctx.scale(0.94 + 0.06 * enterEase, 0.94 + 0.06 * enterEase);
    ctx.translate(-cx, -cy);

    if (showCard) {
      ctx.save();
      ctx.shadowColor = theme.dark ? "rgba(0,0,0,0.42)" : "rgba(20,24,40,0.14)";
      ctx.shadowBlur = 54 * u;
      ctx.shadowOffsetY = 24 * u;
      fillRR(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, Math.min(cardW, cardH) * 0.14, isGlass ? "rgba(18,20,28,0.4)" : theme.surface);
      ctx.restore();
      fillRR(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, Math.min(cardW, cardH) * 0.14, isGlass ? "rgba(18,20,28,0.4)" : theme.surface);
      if (isGlass) {
        const g = ctx.createLinearGradient(cx - cardW / 2, cy - cardH / 2, cx + cardW * 0.2, cy + cardH / 2);
        g.addColorStop(0, "rgba(255,255,255,0.24)");
        g.addColorStop(0.4, "rgba(255,255,255,0.05)");
        g.addColorStop(1, "rgba(255,255,255,0.02)");
        fillRR(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, Math.min(cardW, cardH) * 0.14, g);
        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        ctx.lineWidth = Math.max(1.2, 2 * u);
        ctx.beginPath();
        ctx.roundRect(cx - cardW / 2 + 1, cy - cardH / 2 + 1, cardW - 2, cardH - 2, Math.min(cardW, cardH) * 0.14);
        ctx.stroke();
      } else {
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.beginPath();
        ctx.roundRect(cx - cardW / 2 + 0.75, cy - cardH / 2 + 0.75, cardW - 1.5, cardH - 1.5, Math.min(cardW, cardH) * 0.14);
        ctx.stroke();
      }
      // Accent glow arc at the bottom of the card
      const glow = ctx.createRadialGradient(cx, cy + cardH * 0.46, 0, cx, cy + cardH * 0.46, cardW * 0.55);
      glow.addColorStop(0, withAlpha(accent, theme.dark ? 0.22 : 0.12));
      glow.addColorStop(1, withAlpha(accent, 0));
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, Math.min(cardW, cardH) * 0.14);
      ctx.clip();
      ctx.fillStyle = glow;
      ctx.fillRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
      ctx.restore();
    }

    // Label
    const labelSize = Math.max(18 * u, Math.min(cardW * 0.036, 34 * u)) * fs;
    const numberSize = Math.max(56 * u, Math.min(cardW * 0.145, cardH * 0.36, 200 * u)) * fs;
    const labelY = cy - numberSize * 0.62;
    if (label) {
      drawText(ctx, label.toUpperCase(), cx, labelY, {
        size: labelSize,
        weight: 600,
        color: muted,
        align: "center",
        baseline: "middle",
        maxWidth: cardW * 0.78,
      });
    }

    // Count progress
    const dur = Math.max(0.5, Math.min(avail * 0.72, 2.6 / speed));
    const rawP = clamp01((local - 0.25) / dur);
    const eased = ease("expo-out", rawP);
    const value = from + (to - from) * eased;
    const targetText = tsFormatInt(to, separator);
    const prefixW = prefix ? measureWidth(ctx, prefix, numberSize, 700) : 0;
    const suffixW = suffix ? measureWidth(ctx, suffix, numberSize, 700) : 0;
    const digitW = numberSize * 0.6;
    const sepW = numberSize * 0.3;
    const chars = targetText.split("");
    const totalNumW = chars.reduce((acc, ch) => acc + (ch === "." ? sepW : digitW), 0);
    const gap = numberSize * 0.08;
    const startX = cx - (prefixW + (prefix ? gap : 0) + totalNumW + (suffix ? gap : 0) + suffixW) / 2;
    const baseY = cy + numberSize * 0.2;

    // Prefix / suffix fade in with the card
    if (prefix) {
      drawText(ctx, prefix, startX, baseY, {
        size: numberSize * 0.62,
        weight: 700,
        color: muted,
        baseline: "alphabetic",
      });
    }
    if (suffix) {
      drawText(ctx, suffix, startX + prefixW + (prefix ? gap : 0) + totalNumW + gap, baseY, {
        size: numberSize * 0.62,
        weight: 700,
        color: accent,
        baseline: "alphabetic",
      });
    }

    // Odometer digits
    const digitsRight = chars.filter((ch) => ch !== ".");
    const places = digitsRight.length;
    let x = startX + prefixW + (prefix ? gap : 0);
    const cellH = numberSize * 1.02;
    const goingUp = to >= from;
    let placeIndex = places - 1;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ch of chars) {
      if (ch === ".") {
        drawText(ctx, ".", x + sepW * 0.5, baseY - numberSize * 0.02, {
          size: numberSize,
          weight: 700,
          color: muted,
          align: "center",
          baseline: "alphabetic",
        });
        x += sepW;
        continue;
      }
      const place = Math.pow(10, placeIndex);
      placeIndex -= 1;
      const scaled = Math.abs(value) / place;
      const dir = goingUp === value >= from ? 1 : -1;
      const whole = Math.floor(scaled + 1e-9);
      const fracRaw = scaled - Math.floor(scaled);
      // Roll only while animating; settle exactly on the final digit at the end.
      const animating = rawP < 1;
      const shifted = animating ? (dir > 0 ? scaled : scaled) : Math.round(scaled);
      const cur = ((Math.floor(shifted) % 10) + 10) % 10;
      const frac = animating ? (dir > 0 ? shifted - Math.floor(shifted) : 1 - (shifted - Math.floor(shifted))) : 0;
      const next = (cur + (dir > 0 ? 1 : 9)) % 10;
      const prev = (cur + (dir > 0 ? 9 : 1)) % 10;
      void whole;
      void prev;
      const cellX = x + digitW / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 2, baseY - cellH * 0.56, digitW + 4, cellH * 1.06);
      ctx.clip();
      const rollDir = rawP >= 1 ? 0 : goingUp ? 1 : -1;
      const fade = 1 - Math.min(0.55, Math.max(0, frac - 0.5) * 1.1);
      const yCur = baseY - cellH * 0.03 - frac * rollDir * cellH;
      const yNext = yCur + rollDir * cellH;
      const colorTop = rawP >= 1 ? primary : withAlpha(primary.startsWith("#") ? primary : "#ffffff", 1);
      ctx.font = `700 ${numberSize}px "Inter Variable", Inter, sans-serif`;
      ctx.fillStyle = colorTop;
      ctx.globalAlpha *= rawP >= 1 ? 1 : fade;
      ctx.fillText(String(cur), cellX, yCur);
      if (rawP < 1 && frac > 0.001) {
        ctx.globalAlpha /= fade;
        ctx.globalAlpha *= 1 - fade + 0.42;
        ctx.fillText(String(rawP >= 1 ? cur : next), cellX, yNext);
      }
      ctx.restore();
      x += digitW;
    }
    ctx.restore();

    // Accent underline growing after the label
    const lineP = ease("expo-out", clamp01((local - 0.2) / 0.6));
    const lineW = Math.min(cardW * 0.2, 150 * u * fs) * lineP;
    if (lineW > 1) {
      fillRR(ctx, cx - lineW / 2, cy + cardH * 0.3, lineW, Math.max(3, 6 * u), Math.max(1.5, 3 * u), accent);
    }
    ctx.restore();
    void isGlass;
  },
});
