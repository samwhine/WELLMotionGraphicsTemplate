import { fillRR, withAlpha } from "../../../engine/draw";
import { clamp01, ease, segment } from "../../../engine/easing";
import { bool, num, str, defineTemplate, simpleDuration } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  drawNotifCard,
  layoutNotifCard,
  NOTIF_GLYPH_OPTIONS,
  notifClipRR,
  notifGlyph,
  type NotifData,
} from "../../_shared/notif-ui";

export const notificationBanner: TemplateDef = defineTemplate({
  id: "banner",
  name: "Notification banners",
  category: "notification",
  categoryLabel: "Notification",
  description: "Phone style notification banner: down from the top, hold for a moment, then up again.",
  schema: [
    { key: "appName", label: "App name", type: "text", group: "Content", placeholder: "Application name" },
    { key: "glyph", label: "Application icon", type: "select", group: "Content", options: NOTIF_GLYPH_OPTIONS },
    { key: "title", label: "Title", type: "text", group: "Content", placeholder: "Notification title" },
    { key: "body", label: "Contents", type: "textarea", group: "Content", placeholder: "Fill in the notification" },
    { key: "time", label: "Hours", type: "text", group: "Content", placeholder: "09:41" },
    { key: "accentBar", label: "Accent line on the left", type: "boolean", group: "Style" },
    { key: "countdown", label: "Auto-dismiss line", type: "boolean", group: "Motion" },
  ],
  defaults: {
    appName: "Drive",
    glyph: "upload",
    title: "Upload is complete",
    body: "4 files successfully uploaded to Project folder.",
    time: "09:41",
    duration: 4.5,
    enter: "none",
    exit: "slide-down",
    enterDur: 0.3,
    exitDur: 0.45,
    delay: 0.15,
    easing: "spring",
    accentBar: false,
    countdown: false,
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, u } = c;
    const fs = num(c.params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(c.params, theme);
    const muted = theme.muted;
    const { local, avail } = contentTiming(c);
    const springPreset = str(c.params, "spring", "lembut");
    const accentBar = bool(c.params, "accentBar", false);
    const countdown = bool(c.params, "countdown", false);

    const cardW = Math.min(safe.w * 0.9, 820 * u);
    const data: NotifData = {
      appName: str(c.params, "appName", "Drive"),
      title: str(c.params, "title", "Upload is complete"),
      body: str(c.params, "body", ""),
      time: str(c.params, "time", ""),
      glyph: notifGlyph(c.params, "glyph", "upload"),
    };
    const lay = layoutNotifCard(ctx, cardW, fs, u, data, 2);

    const restX = safe.x + (safe.w - cardW) / 2;
    const restY = safe.y + Math.max(24 * u, safe.h * 0.075);
    const hiddenOffset = -(restY - safe.y + lay.h + 40 * u);

    // Entrance: slide down from above with a soft spring settle.
    const sp = springProgress(local, 0, springPreset, 0.85);
    const inEase = clamp01(sp);
    const overshoot = sp - 1; // small positive overshoot once settled past 1
    const inAlpha = clamp01(ease("expo-out", segment(local, 0, 0.3)));
    const enterOffset = hiddenOffset * (1 - inEase) - overshoot * lay.h * 0.035;

    // Keluar (naik kembali ke atas) ditangani exit effect mesin pada jendela exitDur.
    if (local < 0) return;

    const cardY = restY + enterOffset;
    ctx.save();
    ctx.globalAlpha *= inAlpha;
    drawNotifCard(ctx, restX, cardY, data, lay, theme, accent, primary, muted, u);
    if (accentBar || countdown) {
      ctx.save();
      notifClipRR(ctx, restX, cardY, cardW, lay.h, 30 * u);
      if (accentBar) fillRR(ctx, restX, cardY, 7 * u, lay.h, 0, accent);
      if (countdown) {
        const remain = 1 - clamp01(local / Math.max(0.3, avail));
        fillRR(ctx, restX, cardY + lay.h - 5 * u, cardW * remain, 5 * u, 0, withAlpha(accent, 0.9));
      }
      ctx.restore();
    }
    ctx.restore();
  },
});
