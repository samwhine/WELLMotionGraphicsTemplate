import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, strokeRR, withAlpha } from "../../../engine/draw";
import { defineTemplate, recordList, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { brandBadge, clipCard, closeScene, mixHex, openScene, pop, timeScale } from "../../_shared/social-kit";
import type { PlatformId } from "../../../engine/icons";

const APP_IDS: PlatformId[] = ["imessage", "whatsapp", "instagram", "youtube", "x", "tiktok", "discord", "reddit"];

interface NotifItem {
  app: PlatformId;
  title: string;
  body: string;
  time: string;
}

export const iosNotification: TemplateDef = defineTemplate({
  id: "ios-notification",
  omitFields: ["color"],
  name: "iOS Notifications",
  category: "social",
  categoryLabel: "Social",
  description: "A lock screen with a big clock, date, and a stack of iOS-style notifications that come in one by one.",
  schema: [
    { key: "timeLabel", label: "Hours", type: "text", group: "Content", placeholder: "09.41" },
    { key: "dateLabel", label: "Date", type: "text", group: "Content" },
    {
      key: "notifications",
      label: "Notification list",
      type: "list",
      group: "Content",
      minItems: 1,
      maxItems: 4,
      itemLabelKey: "title",
      itemFields: [
        {
          key: "app",
          label: "Application",
          type: "select",
          options: [
            { value: "imessage", label: "iMessage" },
            { value: "whatsapp", label: "WhatsApp" },
            { value: "instagram", label: "Instagram" },
            { value: "youtube", label: "YouTube" },
            { value: "x", label: "X" },
            { value: "tiktok", label: "TikTok" },
            { value: "discord", label: "Discord" },
            { value: "reddit", label: "Reddit" },
          ],
        },
        { key: "title", label: "Title", type: "text" },
        { key: "body", label: "Contents", type: "textarea" },
        { key: "time", label: "Time", type: "text", placeholder: "now" },
      ],
      defaultItem: { app: "imessage", title: "New message", body: "Let's start a new project today!", time: "now" },
    },
    { key: "wallpaper", label: "Wallpaper display", type: "select", group: "Style", options: [{ value: "gelap", label: "Dark" }, { value: "terang", label: "Bright" }] },
    { key: "hintLabel", label: "Bottom hint chip", type: "text", group: "Content" },
    { key: "showShortcuts", label: "Show lock screen shortcuts", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#5e5ce6",
    timeLabel: "09.41",
    dateLabel: "Thursday, December 25",
    notifications: [
      { app: "imessage", title: "Raka Mahendra", body: "I've sent the new preview, check it out!", time: "now" },
      { app: "instagram", title: "nadia.motion", body: "start following you.", time: "1 min ago" },
      { app: "whatsapp", title: "Creative Team", body: "Meeting at 10.00, don't forget to bring a moodboard.", time: "5 min ago" },
    ],
    wallpaper: "gelap",
    hintLabel: "Swipe up",
    showShortcuts: true,
    duration: 6,
    enter: "fade",
    enterDur: 0.4,
    exit: "fade",
    exitDur: 0.4,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const ts = timeScale(avail, 3.6);
    const at = (sec: number) => sec * ts;
    const timeLabel = str(c.params, "timeLabel", "09.41");
    const dateLabel = str(c.params, "dateLabel", "Kamis, 25 Desember");
    const lightWp = str(c.params, "wallpaper", "gelap") === "terang";
    const hintLabel = str(c.params, "hintLabel", "Swipe up").trim();
    const showShortcuts = c.params.showShortcuts !== false;
    const items: NotifItem[] = recordList(c.params, "notifications")
      .map((r) => {
        const raw = str(r, "app", "imessage") as PlatformId;
        return {
          app: APP_IDS.includes(raw) ? raw : "imessage",
          title: str(r, "title", ""),
          body: str(r, "body", ""),
          time: str(r, "time", "now"),
        };
      })
      .slice(0, 4);

    clipCard(sc, 44);
    // Wallpaper.
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, 44);
    ctx.clip();
    const g = linearGradient(ctx, 0, 0, W, H, lightWp
      ? [
          [0, "#c9d6ff"],
          [0.45, mixHex(accent, "#ffffff", 0.35)],
          [1, "#2b2a55"],
        ]
      : [
          [0, "#070b1c"],
          [0.45, mixHex(accent, "#0a0f24", 0.52)],
          [1, "#05060f"],
        ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Soft light blobs.
    const blob = ctx.createRadialGradient(220, 300, 0, 220, 300, 440);
    blob.addColorStop(0, withAlpha("#ffffff", lightWp ? 0.34 : 0.18));
    blob.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = blob;
    ctx.fillRect(0, 0, W, H);
    const blob2 = ctx.createRadialGradient(820, 1180, 0, 820, 1180, 520);
    blob2.addColorStop(0, withAlpha(accent, 0.55));
    blob2.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = blob2;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Lock + clock.
    const lockIn = ease("expo-out", clamp01((t - at(0.04)) / 0.45));
    drawGlyph(ctx, "lock", W / 2, 68, 34, "rgba(255,255,255,0.82)", 3.2);
    const clockSize = 168 * S;
    drawText(ctx, timeLabel, W / 2, 190, {
      size: clockSize,
      weight: 700,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: W - 90,
      alpha: lockIn,
      tracking: -clockSize * 0.035,
    });
    drawText(ctx, dateLabel, W / 2, 300, {
      size: 33 * S,
      weight: 600,
      color: "rgba(255,255,255,0.86)",
      align: "center",
      baseline: "middle",
      maxWidth: W - 110,
      alpha: lockIn,
    });

    // Notification cards.
    const startY = 384;
    const cardH = 164;
    const gap = 18;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const p = pop(sc, at(0.34 + i * 0.2), 0.85, spring);
      if (p <= 0.002) continue;
      const y = startY + i * (cardH + gap);
      const cx = W / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 2.2);
      ctx.translate(cx, y + cardH / 2);
      const s = 0.86 + 0.14 * Math.min(1.05, p);
      ctx.scale(s, s);
      ctx.translate(-cx, -(y + cardH / 2));
      ctx.translate(0, (1 - ease("expo-out", clamp01(p))) * -34);

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      fillRR(ctx, 44, y, W - 88, cardH, 36, "rgba(255,255,255,0.2)");
      ctx.restore();
      fillRR(ctx, 44, y, W - 88, cardH, 36, sc.glass ? "rgba(30,34,52,0.74)" : "rgba(255,255,255,0.17)");
      strokeRR(ctx, 45, y + 1, W - 90, cardH - 2, 35, "rgba(255,255,255,0.26)", 1.6);

      brandBadge(sc, it.app, 112, y + 62, 34, { squircle: true });
      drawText(ctx, it.title, 164, y + 48, { size: 27 * S, weight: 650, color: "#ffffff", baseline: "middle", maxWidth: 540 });
      drawText(ctx, it.time, W - 78, y + 48, { size: 21 * S, weight: 500, color: "rgba(255,255,255,0.66)", align: "right", baseline: "middle", maxWidth: 180 });
      drawParagraph(ctx, it.body, 164, y + 82, {
        size: 25 * S,
        weight: 450,
        color: "rgba(255,255,255,0.9)",
        maxWidth: W - 78 - 164,
        lineHeight: 34 * S,
        maxLines: 2,
      });
      ctx.restore();
    }

    // Bottom shortcuts + home indicator.
    const bottomIn = ease("expo-out", clamp01((t - at(0.2)) / 0.5));
    const by = H - 156;
    if (showShortcuts) {
      fillCircle(ctx, 140, by, 52, "rgba(255,255,255,0.14)");
      drawGlyph(ctx, "camera", 140, by, 42, "#ffffff", 3.5);
      fillCircle(ctx, W - 140, by, 52, "rgba(255,255,255,0.14)");
      drawGlyph(ctx, "mic", W - 140, by, 42, "#ffffff", 3.5);
    }
    fillRR(ctx, W / 2 - 150, H - 44, 300, 10, 5, withAlpha("#ffffff", 0.82 * bottomIn));
    // Bottom hint chip.
    if (hintLabel) {
      fillRR(ctx, W / 2 - 96, 1008, 192, 52, 26, "rgba(255,255,255,0.18)");
      drawText(ctx, hintLabel, W / 2, 1035, { size: 22 * S, weight: 600, color: "rgba(255,255,255,0.9)", align: "center", baseline: "middle", maxWidth: 170 });
    }
    ctx.restore();
    closeScene(sc);
  },
});
