import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawText, fillRR, withAlpha, wrapLines } from "../../../engine/draw";
import { defineTemplate, fontScale, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  NOTIF_GLYPH_OPTIONS,
  drawNotifAppIcon,
  notifCardPanel,
  notifClipRR,
  notifGlyph,
  notifInk,
} from "../../_shared/notif-ui";

export const toastAlert: TemplateDef = defineTemplate({
  id: "toast-alert",
  name: "Toast alert bawah",
  category: "notification",
  categoryLabel: "Notifikasi",
  description: "Toast peringatan bergaya Android di bagian bawah layar: meluncur naik dengan spring, ikon aplikasi, tombol aksi, dan bilah waktu yang menyusut.",
  schema: [
    { key: "appName", label: "Nama app", type: "text", group: "Konten" },
    { key: "glyph", label: "Ikon aplikasi", type: "select", group: "Konten", options: NOTIF_GLYPH_OPTIONS },
    { key: "title", label: "Judul", type: "text", group: "Konten" },
    { key: "body", label: "Isi", type: "textarea", group: "Konten" },
    { key: "action", label: "Tombol aksi", type: "text", group: "Konten", placeholder: "Kelola" },
    { key: "time", label: "Waktu", type: "text", group: "Konten", placeholder: "Sekarang" },
  ],
  defaults: {
    style: "dark",
    accent: "#f59e0b",
    appName: "Penyimpanan",
    glyph: "bell",
    title: "Penyimpanan hampir penuh",
    body: "Sisa ruang 512 MB. Hapus beberapa file besar agar perangkat tetap lancar.",
    action: "Kelola",
    time: "Sekarang",
    duration: 4.8,
    enter: "none",
    exit: "none",
    enterDur: 0.25,
    exitDur: 0.35,
    delay: 0.15,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme } = c;
    const local = timing.local;
    const avail = timing.avail;
    const fs = fontScale(params);
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const muted = theme.muted;

    const appName = str(params, "appName", "Penyimpanan");
    const glyph = notifGlyph(params, "glyph", "bell");
    const title = str(params, "title", "");
    const body = str(params, "body", "");
    const action = str(params, "action", "").trim();
    const time = str(params, "time", "").trim();

    const cardW = Math.min(safe.w * 0.88, 880 * u);
    const pad = 26 * u;
    const icon = 64 * u;
    const gap = 18 * u;
    const actionSize = 23 * u * fs;
    const actionH = 56 * u;
    const actionW = action ? Math.min(cardW * 0.32, Math.max(actionH * 1.5, measureAction(ctx, action, actionSize, 750) + 46 * u)) : 0;
    const textW = Math.max(60 * u, cardW - pad * 2 - icon - gap - (action ? actionW + gap * 1.3 : 0));

    const appSize = 21 * u * fs;
    const appRow = [appName, time].filter(Boolean).join("  ·  ");
    const appH = appRow ? appSize * 1.32 : 0;
    const titleSize = 29 * u * fs;
    const titleH = title ? titleSize * 1.26 : 0;
    const bodySize = 23 * u * fs;
    const bodyLH = bodySize * 1.34;
    const bodyLines = body.trim() ? Math.min(2, wrapLines(ctx, body, textW, bodySize, 450).length) : 0;
    const gap1 = appH > 0 && titleH > 0 ? 4 * u : 0;
    const gap2 = titleH > 0 && bodyLines > 0 ? 4 * u : 0;
    const contentH = appH + gap1 + titleH + gap2 + bodyLines * bodyLH;
    const cardH = Math.max(icon, contentH, action ? actionH : 0) + pad * 2;
    const radius = 30 * u;

    // Rest position near the bottom of the safe rect.
    const margin = Math.min(safe.w, safe.h) * 0.065;
    const restX = safe.x + (safe.w - cardW) / 2;
    const restY = safe.y + safe.h - margin - cardH;

    const sp = springProgress(local, 0.04, str(params, "spring", "memantul"), 0.72);
    const slide = clamp01(sp);
    const cardY = restY + (1 - slide) * (cardH + margin + 48 * u) + Math.max(0, sp - 1) * 8 * u;
    const alpha = clamp01(sp * 2.4);

    ctx.save();
    ctx.globalAlpha *= alpha;
    notifCardPanel(ctx, restX, cardY, cardW, cardH, radius, theme);

    // Auto-dismiss countdown bar clipped to the card.
    const remain = 1 - clamp01(local / Math.max(0.3, avail));
    ctx.save();
    notifClipRR(ctx, restX, cardY, cardW, cardH, radius);
    fillRR(ctx, restX, cardY + cardH - 5 * u, cardW * remain, 5 * u, 0, withAlpha(accent, 0.9));
    ctx.restore();

    const iconCx = restX + pad + icon / 2;
    const iconCy = cardY + cardH / 2;
    drawNotifAppIcon(ctx, iconCx, iconCy, icon, glyph, accent);

    const tx = restX + pad + icon + gap;
    const textTop = cardY + (cardH - contentH) / 2;
    if (appRow) {
      drawText(ctx, appRow, tx, textTop + appSize * 0.66, {
        size: appSize,
        weight: 600,
        color: muted,
        baseline: "middle",
        maxWidth: textW,
      });
    }
    if (title) {
      drawText(ctx, title, tx, textTop + appH + gap1 + titleH * 0.5, {
        size: titleSize,
        weight: 700,
        color: primary,
        baseline: "middle",
        maxWidth: textW,
      });
    }
    if (bodyLines > 0) {
      drawParagraph(ctx, body, tx, textTop + appH + gap1 + titleH + gap2, {
        size: bodySize,
        weight: 450,
        color: muted,
        maxWidth: textW,
        lineHeight: bodyLH,
        maxLines: 2,
      });
    }

    // Action pill on the right.
    if (action && actionW > 0) {
      const ap = springProgress(local, 0.34, "memantul", 0.4);
      if (ap > 0.002) {
        const ax = restX + cardW - pad - actionW;
        const ay = cardY + (cardH - actionH) / 2;
        ctx.save();
        ctx.translate(ax + actionW / 2, ay + actionH / 2);
        const s = 0.8 + 0.2 * Math.min(1.06, ap);
        ctx.scale(s, s);
        ctx.translate(-(ax + actionW / 2), -(ay + actionH / 2));
        fillRR(ctx, ax, ay, actionW, actionH, actionH / 2, accent);
        drawText(ctx, action, ax + actionW / 2, ay + actionH / 2 + actionSize * 0.03, {
          size: actionSize,
          weight: 750,
          color: notifInk(accent),
          align: "center",
          baseline: "middle",
          maxWidth: actionW - 28 * u,
        });
        ctx.restore();
      }
    }
    ctx.restore();
  },
});

function measureAction(ctx: CanvasRenderingContext2D, text: string, size: number, weight: number): number {
  ctx.save();
  ctx.font = `${weight} ${size}px "Inter Variable", Inter, sans-serif`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}
