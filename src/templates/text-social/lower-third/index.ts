import { clamp01, ease, segment } from "../../../engine/easing";
import {
  drawGlyph,
  drawPanel,
  drawText,
  fillCircle,
  fillRR,
  withAlpha,
  type GlyphName,
} from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { tsRoundClip } from "../../_shared/textsocial-ui";

const GLYPHS: GlyphName[] = ["user", "star", "mic", "camera", "play", "heart", "check", "bell", "send", "video"];

const GLYPH_OPTIONS = [
  { value: "user", label: "Pengguna" },
  { value: "star", label: "Bintang" },
  { value: "mic", label: "Mikrofon" },
  { value: "camera", label: "Kamera" },
  { value: "play", label: "Play" },
  { value: "heart", label: "Hati" },
  { value: "check", label: "Centang" },
  { value: "bell", label: "Lonceng" },
  { value: "send", label: "Kirim" },
  { value: "video", label: "Video" },
];

function readGlyph(value: unknown): GlyphName {
  const v = typeof value === "string" ? value : "";
  return (GLYPHS as string[]).includes(v) ? (v as GlyphName) : "star";
}

export const lowerThird: TemplateDef = defineTemplate({
  id: "lower-third",
  name: "Lower third",
  category: "text-social",
  categoryLabel: "Teks & sosmed",
  description: "Lower third bersih dengan garis aksen yang tumbuh lalu nama dan subjudul muncul dengan wipe.",
  schema: [
    { key: "name", label: "Nama", type: "text", group: "Konten", placeholder: "Nama" },
    { key: "subtitle", label: "Subjudul", type: "text", group: "Konten", placeholder: "Jabatan atau keterangan" },
    { key: "glyph", label: "Ikon", type: "select", group: "Konten", options: GLYPH_OPTIONS },
    { key: "position", label: "Posisi", type: "select", group: "Transform", options: [
      { value: "left", label: "Kiri bawah" },
      { value: "center", label: "Tengah bawah" },
      { value: "right", label: "Kanan bawah" },
    ] },
  ],
  defaults: {
    name: "Raka Pratama",
    subtitle: "Kreator Konten · Jakarta",
    glyph: "star",
    position: "left",
    duration: 4,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, u } = c;
    const fs = num(c.params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(c.params, theme);
    const muted = theme.muted;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;
    const springPreset = str(c.params, "spring", "lembut");
    const k = Math.max(0.45, Math.min(1.3, avail / 3.5));

    const name = str(c.params, "name", "Raka Pratama");
    const subtitle = str(c.params, "subtitle", "");
    const glyph = readGlyph(c.params.glyph);
    const position = str(c.params, "position", "left");

    const barW = 9 * u;
    const barGap = 16 * u;
    const blockH = 152 * u;
    const sideMargin = Math.max(safe.w * 0.06, safe.x + 16 * u);
    const maxPanelW = Math.min(safe.w - sideMargin * 2 - barW - barGap, 760 * u);
    const panelW = Math.max(260 * u, maxPanelW);

    let x: number;
    if (position === "center") x = safe.x + (safe.w - (panelW + barW + barGap)) / 2;
    else if (position === "right") x = safe.x + safe.w - sideMargin - (panelW + barW + barGap);
    else x = safe.x + sideMargin;

    const bottom = safe.y + safe.h * 0.88;
    const top = bottom - blockH;
    const panelX = x + barW + barGap;
    const panelY = top;

    const pBar = ease("expo-out", segment(local, 0.06 * k, 0.5 * k));
    const pPanel = ease("expo-out", segment(local, 0.18 * k, 0.62 * k));
    const pText = ease("expo-out", segment(local, 0.36 * k, 1.02 * k));
    const pSub = ease("expo-out", segment(local, 0.52 * k, 1.18 * k));
    const pIcon = springProgress(local, 0.26 * k, springPreset, 0.7);
    const showSubtitle = subtitle.trim().length > 0;

    // Accent bar grows from the top first.
    if (pBar > 0) {
      const h = Math.max(barW, blockH * pBar);
      ctx.save();
      ctx.shadowColor = withAlpha(accent, 0.35);
      ctx.shadowBlur = 14 * u;
      ctx.shadowOffsetY = 4 * u;
      fillRR(ctx, x, top, barW, h, barW / 2, accent);
      ctx.restore();
    }

    // Panel slides in gently from the bar.
    if (pPanel > 0) {
      ctx.save();
      ctx.globalAlpha *= pPanel;
      ctx.translate(-(1 - pPanel) * 22 * u, 0);
      drawPanel(ctx, panelX, panelY, panelW, blockH, theme, {
        radius: 28 * u,
        shadow: true,
        border: true,
        tone: theme.isGlass ? "glass" : "surface",
      });

      const padX = 26 * u;
      const iconR = 30 * u;
      const iconCx = panelX + padX + iconR;
      const centerY = panelY + blockH / 2;
      if (pIcon > 0) {
        ctx.save();
        ctx.globalAlpha *= clamp01(pIcon * 2);
        ctx.translate(iconCx, centerY);
        const s = 0.6 + 0.4 * pIcon;
        ctx.scale(s, s);
        fillCircle(ctx, 0, 0, iconR, withAlpha(accent, 0.18));
        drawGlyph(ctx, glyph, 0, 0, 28 * u, accent, 2.3 * u);
        ctx.restore();
      }

      const textX = iconCx + iconR + 22 * u;
      const textW = Math.max(60 * u, panelX + panelW - padX - textX);
      const nameSize = 44 * u * fs;
      const subSize = 23 * u * fs;
      const nameMid = centerY - (showSubtitle ? 18 * u : 0);
      const subMid = centerY + 25 * u;

      if (pText > 0) {
        ctx.save();
        tsRoundClip(ctx, textX - 6 * u, nameMid - nameSize * 0.85, textW + 12 * u, nameSize * 1.7, 0);
        ctx.globalAlpha *= clamp01(pText * 3);
        ctx.translate(-(1 - pText) * 18 * u, 0);
        drawText(ctx, name, textX, nameMid, {
          size: nameSize,
          weight: 700,
          color: primary,
          baseline: "middle",
          maxWidth: textW,
        });
        ctx.restore();
      }

      if (showSubtitle && pSub > 0) {
        ctx.save();
        tsRoundClip(ctx, textX - 6 * u, subMid - subSize * 0.9, textW + 12 * u, subSize * 1.9, 0);
        ctx.globalAlpha *= clamp01(pSub * 3);
        ctx.translate(-(1 - pSub) * 14 * u, 0);
        drawText(ctx, subtitle, textX, subMid, {
          size: subSize,
          weight: 500,
          color: muted,
          baseline: "middle",
          maxWidth: textW,
        });
        ctx.restore();
      }
      ctx.restore();
    }
  },
});
