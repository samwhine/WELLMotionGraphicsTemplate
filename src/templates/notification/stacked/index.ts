import { clamp01, ease, segment } from "../../../engine/easing";
import { defineTemplate, num, recordList, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { GlyphName } from "../../../engine/draw";
import type { TemplateDef } from "../../../engine/types";
import {
  drawNotifCard,
  layoutNotifCard,
  type NotifData,
  type NotifLayout,
} from "../../_shared/notif-ui";

const ITEM_GLYPHS: GlyphName[] = ["comment", "star", "upload", "check", "heart", "bell", "bookmark", "send"];

const DEFAULT_ITEMS = [
  { appName: "Pesan", title: "Sinta", body: "Preview-nya sudah aku cek, bagus banget!" },
  { appName: "Kalender", title: "Rapat pukul 13.00", body: "Review desain campaign di ruang Meeting 2." },
  { appName: "Drive", title: "Upload selesai", body: "4 file berhasil diunggah ke folder Proyek." },
  { appName: "Bank", title: "Pembayaran diterima", body: "Rp 2.500.000 masuk ke rekening utama." },
];

function readItems(c: { params: Record<string, unknown> }): { appName: string; title: string; body: string }[] {
  const raw = recordList(c.params, "items").slice(0, 8);
  const out: { appName: string; title: string; body: string }[] = [];
  for (const item of raw) {
    const title = str(item, "title", "").trim();
    const body = str(item, "body", "").trim();
    if (!title && !body) continue;
    out.push({
      appName: str(item, "appName", "Notifikasi"),
      title: title || "Notifikasi baru",
      body,
    });
  }
  return out.length > 0 ? out : DEFAULT_ITEMS;
}

export const notificationStacked: TemplateDef = defineTemplate({
  id: "bertumpuk",
  name: "Notifikasi bertumpuk",
  category: "notification",
  categoryLabel: "Notifikasi",
  description: "2–8 notifikasi masuk berurutan lalu menumpuk seperti tumpukan notifikasi ponsel.",
  schema: [
    {
      key: "items",
      label: "Daftar notifikasi",
      type: "list",
      group: "Konten",
      itemLabelKey: "title",
      minItems: 2,
      maxItems: 8,
      defaultItem: { appName: "Notifikasi", title: "Judul notifikasi", body: "Isi singkat notifikasi." },
      itemFields: [
        { key: "appName", label: "Nama app", type: "text", placeholder: "Nama aplikasi" },
        { key: "title", label: "Judul", type: "text", placeholder: "Judul notifikasi" },
        { key: "body", label: "Isi", type: "textarea", placeholder: "Isi notifikasi" },
      ],
    },
  ],
  defaults: {
    items: DEFAULT_ITEMS.map((it) => ({ ...it })),
    duration: 6.5,
    enter: "none",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.4,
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
    const springPreset = str(c.params, "spring", "lembut");

    const items = readItems(c).slice(0, 8);
    const n = items.length;
    if (n === 0 || local < 0) return;

    const datas: NotifData[] = items.map((it, i) => ({
      appName: it.appName,
      title: it.title,
      body: it.body,
      time: "",
      glyph: ITEM_GLYPHS[i % ITEM_GLYPHS.length],
    }));

    const cardW = Math.min(safe.w * 0.9, 780 * u);
    const measured = datas.map((d) => layoutNotifCard(ctx, cardW, fs, u, d, 2));
    let maxH = 0;
    for (const m of measured) maxH = Math.max(maxH, m.h);
    const lays: NotifLayout[] = measured.map((m) => ({ ...m, h: maxH }));
    const cardH = maxH;
    const peek = cardH * 0.115;

    const start = 0.12;
    const gap = Math.max(0.16, Math.min(0.52, (avail * 0.42) / Math.max(1, n)));
    const enterAt = (i: number): number => start + i * gap;

    let k = -1;
    for (let i = 0; i < n; i++) if (local >= enterAt(i)) k = i;
    if (k < 0) return;

    const regionH = cardH * 0.94 + (n - 1) * peek;
    const y0 = safe.y + Math.max(12 * u, (safe.h - regionH) / 2 - cardH * 0.04);
    const cxCard = safe.x + safe.w / 2;

    ctx.save();
    for (let i = 0; i <= k; i++) {
      const at = enterAt(i);
      const sp = springProgress(local, at, springPreset, 0.85);
      const appear = clamp01(sp);
      if (appear <= 0) continue;

      // Cards that arrived after i push card i further back in the stack.
      let depth = 0;
      for (let j = i + 1; j <= k; j++) {
        depth += clamp01(springProgress(local, enterAt(j), springPreset, 0.85));
      }
      const scale = Math.max(0.78, 1 - depth * 0.045);
      const baseTop = y0 + depth * peek;
      const centerY = baseTop + cardH / 2;
      const ownEnter = clamp01(springProgress(local, at, springPreset, 0.7));
      const overshoot = sp - 1;
      const enterY = -(1 - ownEnter) * cardH * 1.15 - overshoot * cardH * 0.025;
      const alpha = clamp01(ease("expo-out", segment(local, at, at + 0.3)));

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(cxCard, centerY + enterY);
      ctx.scale(scale, scale);
      ctx.translate(-cxCard, -centerY);
      drawNotifCard(ctx, cxCard - cardW / 2, baseTop, datas[i], lays[i], theme, accent, primary, muted, u);
      ctx.restore();
    }
    ctx.restore();
  },
});
