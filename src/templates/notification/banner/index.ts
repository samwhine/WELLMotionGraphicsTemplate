import { clamp01, ease, segment } from "../../../engine/easing";
import { num, str, defineTemplate, simpleDuration } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  drawNotifCard,
  layoutNotifCard,
  NOTIF_GLYPH_OPTIONS,
  notifGlyph,
  type NotifData,
} from "../../_shared/notif-ui";

export const notificationBanner: TemplateDef = defineTemplate({
  id: "banner",
  name: "Banner notifikasi",
  category: "notification",
  categoryLabel: "Notifikasi",
  description: "Banner notifikasi gaya ponsel: turun dari atas, tahan sejenak, lalu naik kembali.",
  schema: [
    { key: "appName", label: "Nama app", type: "text", group: "Konten", placeholder: "Nama aplikasi" },
    { key: "glyph", label: "Ikon aplikasi", type: "select", group: "Konten", options: NOTIF_GLYPH_OPTIONS },
    { key: "title", label: "Judul", type: "text", group: "Konten", placeholder: "Judul notifikasi" },
    { key: "body", label: "Isi", type: "textarea", group: "Konten", placeholder: "Isi notifikasi" },
    { key: "time", label: "Jam", type: "text", group: "Konten", placeholder: "09:41" },
  ],
  defaults: {
    appName: "Drive",
    glyph: "upload",
    title: "Upload selesai",
    body: "4 file berhasil diunggah ke folder Proyek.",
    time: "09:41",
    duration: 4.5,
    enter: "none",
    exit: "slide-down",
    enterDur: 0.3,
    exitDur: 0.45,
    delay: 0.15,
    easing: "spring",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, u } = c;
    const fs = num(c.params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(c.params, theme);
    const muted = theme.muted;
    const { local } = contentTiming(c);
    const springPreset = str(c.params, "spring", "lembut");

    const cardW = Math.min(safe.w * 0.9, 820 * u);
    const data: NotifData = {
      appName: str(c.params, "appName", "Drive"),
      title: str(c.params, "title", "Upload selesai"),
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

    ctx.save();
    ctx.globalAlpha *= inAlpha;
    drawNotifCard(ctx, restX, restY + enterOffset, data, lay, theme, accent, primary, muted, u);
    ctx.restore();
  },
});
