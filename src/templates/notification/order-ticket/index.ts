import { clamp01 } from "../../../engine/easing";
import { drawText, fillCircle, fillRR, measureWidth, withAlpha, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  NOTIF_GLYPH_OPTIONS,
  drawNotifAppIcon,
  notifCardPanel,
  notifGlyph,
} from "../../_shared/notif-ui";

export const orderTicket: TemplateDef = defineTemplate({
  id: "order-ticket",
  name: "Order tickets",
  category: "notification",
  categoryLabel: "Notification",
  description: "The notification card is in the form of a ticket with a perforated line, order number, total, and status pill that appears bouncing.",
  schema: [
    { key: "appName", label: "App/store name", type: "text", group: "Content" },
    { key: "glyph", label: "Application icon", type: "select", group: "Content", options: NOTIF_GLYPH_OPTIONS },
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "body", label: "Contents", type: "textarea", group: "Content" },
    { key: "time", label: "Time", type: "text", group: "Content" },
    { key: "orderId", label: "Order number", type: "text", group: "Content", placeholder: "#KS-2048" },
    { key: "total", label: "Total", type: "text", group: "Content", placeholder: "IDR 48,000" },
    { key: "status", label: "Status", type: "text", group: "Content", placeholder: "DIKONFIRMASI" },
    { key: "eta", label: "Time information", type: "text", group: "Content", placeholder: "Ready in 8 minutes" },
    { key: "radius", label: "Corner radius", type: "slider", group: "Style", min: 16, max: 48, step: 1 },
    { key: "showPerforation", label: "Perforation line", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#22c55e",
    appName: "Dusk Coffee",
    glyph: "check",
    title: "Order accepted",
    body: "Barista is preparing your order. We'll let you know when it's ready to be picked up.",
    time: "Now",
    orderId: "#KS-2048",
    total: "Rp 48.000",
    status: "DIKONFIRMASI",
    eta: "Ready in 8 minutes",
    duration: 5,
    enter: "none",
    exit: "fade",
    enterDur: 0.25,
    exitDur: 0.35,
    delay: 0.15,
    spring: "memantul",
    radius: 32,
    showPerforation: true,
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
    const muted = theme.muted;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const appName = str(params, "appName", "Kopi Senja");
    const glyph = notifGlyph(params, "glyph", "check");
    const title = str(params, "title", "");
    const body = str(params, "body", "");
    const time = str(params, "time", "").trim();
    const orderId = str(params, "orderId", "").trim();
    const total = str(params, "total", "").trim();
    const status = str(params, "status", "").trim().toUpperCase();
    const eta = str(params, "eta", "").trim();
    const showPerforation = bool(params, "showPerforation", true);

    const cardW = Math.min(safe.w * 0.88, 820 * u);
    const pad = 28 * u;
    const radius = Math.max(16, num(params, "radius", 32)) * u;
    const innerW = cardW - pad * 2;
    const icon = 56 * u;
    const appSize = 22 * u * fs;
    const headerH = Math.max(icon, appSize * 1.4);
    const titleSize = 32 * u * fs;
    const titleH = title ? titleSize * 1.26 : 0;
    const bodySize = 23 * u * fs;
    const bodyLH = bodySize * 1.36;
    const bodyLines = body.trim() ? Math.min(2, wrapLines(ctx, body, innerW, bodySize, 450).length) : 0;
    const gapHeader = 12 * u;
    const gapTitle = 6 * u;

    // Top section height.
    const topPad = 24 * u;
    const topBottom = 22 * u;
    const topH = topPad + headerH + gapHeader + titleH + (bodyLines > 0 ? gapTitle + bodyLines * bodyLH : 0) + topBottom;

    // Stub section height.
    const labelSize = 17 * u * fs;
    const valueSize = 29 * u * fs;
    const row1H = labelSize * 1.4 + valueSize * 1.28;
    const pillH = 40 * u;
    const pillSize = 19 * u * fs;
    const statusText = status || eta;
    const statusW = status ? Math.max(pillH * 1.8, measureWidth(ctx, status, pillSize, 800) + status.length * pillSize * 0.08 + 32 * u) : 0;
    const row2H = statusText || eta ? pillH : 0;
    const stubPadTop = 20 * u;
    const stubPadBottom = 26 * u;
    const stubH = stubPadTop + row1H + (row2H > 0 ? 16 * u + row2H : 0) + stubPadBottom;
    const perfH = 2 * u;
    const cardH = topH + perfH + stubH;

    const restX = cx - cardW / 2;
    const restY = Math.max(safe.y + 16 * u, cy - cardH / 2);

    const sp = springProgress(local, 0.03, str(params, "spring", "memantul"), 0.75);
    const alpha = clamp01(sp * 2.6);
    if (alpha <= 0.002) return;
    const cardY = restY + (1 - clamp01(sp)) * 26 * u + Math.max(0, sp - 1) * 6 * u;
    const scale = 0.9 + 0.1 * Math.min(1.05, Math.max(0, sp));
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, restY + cardH / 2);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -(restY + cardH / 2));

    notifCardPanel(ctx, restX, cardY, cardW, cardH, radius, theme);

    // ---- Top: notification content ----
    const iconCx = restX + pad + icon / 2;
    const iconCy = cardY + topPad + headerH / 2;
    drawNotifAppIcon(ctx, iconCx, iconCy, icon, glyph, accent);
    const appRow = [appName, time].filter(Boolean).join("  ·  ");
    drawText(ctx, appRow, restX + pad + icon + 16 * u, iconCy, {
      size: appSize,
      weight: 600,
      color: muted,
      baseline: "middle",
      maxWidth: innerW - icon - 16 * u,
    });

    let ty = cardY + topPad + headerH + gapHeader;
    if (title) {
      drawText(ctx, title, restX + pad, ty + titleH * 0.5, {
        size: titleSize,
        weight: 700,
        color: primary,
        baseline: "middle",
        maxWidth: innerW,
      });
      ty += titleH;
    }
    if (bodyLines > 0) {
      ty += gapTitle;
      const lines = wrapLines(ctx, body, innerW, bodySize, 450).slice(0, 2);
      for (let i = 0; i < lines.length; i++) {
        drawText(ctx, lines[i], restX + pad, ty + i * bodyLH + bodyLH * 0.5, {
          size: bodySize,
          weight: 450,
          color: muted,
          baseline: "middle",
          maxWidth: innerW,
        });
      }
    }

    // ---- Perforation line ----
    const perfY = cardY + topH + perfH / 2;
    if (showPerforation) {
      ctx.save();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = Math.max(1.5, 2 * u);
      ctx.setLineDash([10 * u, 9 * u]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(restX + pad + 14 * u, perfY);
      ctx.lineTo(restX + cardW - pad - 14 * u, perfY);
      ctx.stroke();
      ctx.restore();
      fillCircle(ctx, restX + pad, perfY, 6 * u, accent);
      fillCircle(ctx, restX + cardW - pad, perfY, 6 * u, accent);
    }

    // ---- Stub ----
    let sy = cardY + topH + perfH + stubPadTop;
    const colRight = restX + cardW - pad;
    if (orderId) {
      drawText(ctx, "NO. PESANAN", restX + pad, sy + labelSize * 0.5, {
        size: labelSize,
        weight: 700,
        color: muted,
        baseline: "middle",
        tracking: labelSize * 0.1,
      });
      drawText(ctx, orderId, restX + pad, sy + labelSize * 1.4 + valueSize * 0.45, {
        size: valueSize,
        weight: 800,
        color: primary,
        baseline: "middle",
        maxWidth: innerW * 0.56,
      });
    }
    if (total) {
      drawText(ctx, "TOTAL", colRight, sy + labelSize * 0.5, {
        size: labelSize,
        weight: 700,
        color: muted,
        align: "right",
        baseline: "middle",
        tracking: labelSize * 0.1,
      });
      drawText(ctx, total, colRight, sy + labelSize * 1.4 + valueSize * 0.45, {
        size: valueSize,
        weight: 800,
        color: accent,
        align: "right",
        baseline: "middle",
        maxWidth: innerW * 0.42,
      });
    }
    sy += row1H;

    if (row2H > 0) {
      sy += 16 * u;
      const pillCy = sy + pillH / 2;
      if (status) {
        const pp = springProgress(local, 0.46, "memantul", 0.42);
        if (pp > 0.002) {
          ctx.save();
          ctx.translate(restX + pad + statusW / 2, pillCy);
          const s = 0.66 + 0.34 * Math.min(1.08, pp);
          ctx.scale(s, s);
          ctx.translate(-(restX + pad + statusW / 2), -pillCy);
          ctx.globalAlpha *= clamp01(pp * 2.4);
          fillRR(ctx, restX + pad, pillCy - pillH / 2, statusW, pillH, pillH / 2, withAlpha(accent, 0.18));
          drawText(ctx, status, restX + pad + statusW / 2, pillCy + pillSize * 0.04, {
            size: pillSize,
            weight: 800,
            color: accent,
            align: "center",
            baseline: "middle",
            tracking: pillSize * 0.08,
            maxWidth: statusW - 24 * u,
          });
          ctx.restore();
        }
      }
      if (eta) {
        const etaSize = 21 * u * fs;
        const etaX = status ? restX + pad + statusW + 14 * u : restX + pad;
        const etaAlpha = clamp01((local - 0.5) / 0.35);
        drawText(ctx, eta, etaX, pillCy + 2 * u, {
          size: etaSize,
          weight: 550,
          color: muted,
          baseline: "middle",
          alpha: etaAlpha,
          maxWidth: colRight - etaX,
        });
      }
    }
    ctx.restore();
  },
});
