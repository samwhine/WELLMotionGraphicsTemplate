import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawText, fillRR, fontString, withAlpha, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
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
  name: "Toast alert below",
  category: "notification",
  categoryLabel: "Notification",
  description: "Android-style alert toast at the bottom of the screen: sliding up with springs, app icons, action buttons, and a shrinking time bar.",
  schema: [
    { key: "appName", label: "App name", type: "text", group: "Content" },
    { key: "glyph", label: "Application icon", type: "select", group: "Content", options: NOTIF_GLYPH_OPTIONS },
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "body", label: "Contents", type: "textarea", group: "Content" },
    { key: "action", label: "Action button", type: "text", group: "Content", placeholder: "Manage" },
    { key: "time", label: "Time", type: "text", group: "Content", placeholder: "Now" },
    { key: "radius", label: "Corner radius", type: "slider", group: "Style", min: 16, max: 44, step: 1 },
    { key: "showProgress", label: "Countdown line", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#f59e0b",
    appName: "Penyimpanan",
    glyph: "bell",
    title: "Storage is almost full",
    body: "Remaining space 512 MB. Delete some large files to keep the device running smoothly.",
    action: "Kelola",
    time: "Now",
    duration: 4.8,
    enter: "none",
    exit: "none",
    enterDur: 0.25,
    exitDur: 0.35,
    delay: 0.15,
    spring: "memantul",
    radius: 30,
    showProgress: true,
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
    const showProgress = bool(params, "showProgress", true);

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
    const radius = Math.max(12, num(params, "radius", 30)) * u;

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
    if (showProgress) {
      const remain = 1 - clamp01(local / Math.max(0.3, avail));
      ctx.save();
      notifClipRR(ctx, restX, cardY, cardW, cardH, radius);
      fillRR(ctx, restX, cardY + cardH - 5 * u, cardW * remain, 5 * u, 0, withAlpha(accent, 0.9));
      ctx.restore();
    }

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
  ctx.font = fontString(size, weight);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}
