import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillRR, linearGradient, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  brandBadge,
  clipCard,
  closeScene,
  countValue,
  drawRefPhoto,
  formatCompact,
  mixHex,
  openScene,
  photoAt,
  pop,
  reveal,
  socialAvatar,
  timeScale,
  tonePanel,
  verifiedBadge,
} from "../../_shared/social-kit";

const TABS = ["Video", "Shorts", "Live", "Playlist"];

export const ytChannelCard: TemplateDef = defineTemplate({
  id: "yt-channel-card",
  name: "YouTube channel card",
  category: "social",
  categoryLabel: "Social",
  description: "YouTube channel card complete with banner, avatar, count-up statistics, tabs, and video thumbnail grid.",
  schema: [
    { key: "avatar", label: "Channel photo", type: "image", group: "Content" },
    { key: "channel", label: "Channel name", type: "text", group: "Content" },
    { key: "handle", label: "Handles", type: "text", group: "Content" },
    { key: "bio", label: "Description", type: "textarea", group: "Content" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "subscribers", label: "Subscribers", type: "number", group: "Content", min: 0, max: 999999999, step: 100 },
    { key: "videos", label: "Number of videos", type: "number", group: "Content", min: 0, max: 99999, step: 1 },
    { key: "views", label: "Total impressions", type: "number", group: "Content", min: 0, max: 9999999999, step: 1000 },
    { key: "photos", label: "Video thumbnails (3 photos)", type: "photos", group: "Content", maxPhotos: 3, minPhotos: 1 },
    { key: "showTabs", label: "Show channel tabs", type: "boolean", group: "Content" },
    { key: "showThumbnails", label: "Show video thumbnails", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#FF0000",
    avatar: "",
    channel: "Motion Studio",
    handle: "@studiogerak",
    bio: "Motion graphics tutorials, project breakdowns, and motion design tips every week.",
    verified: true,
    subscribers: 184000,
    videos: 96,
    views: 12800000,
    showTabs: true,
    showThumbnails: true,
    photos: [
      { src: "sample:13", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:14", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:15", zoom: 1, panX: 0, panY: 0 },
    ],
    duration: 6,
    enter: "slide-up",
    enterDur: 0.55,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.86);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.4);
    const at = (sec: number) => sec * ts;
    const channel = str(c.params, "channel", "Motion Studio");
    const handle = str(c.params, "handle", "@studiogerak");
    const bio = str(c.params, "bio", "");
    const verified = bool(c.params, "verified", true);
    const subscribers = num(c.params, "subscribers", 184000);
    const videos = num(c.params, "videos", 96);
    const views = num(c.params, "views", 12800000);
    const showTabs = bool(c.params, "showTabs", true);
    const showThumbnails = bool(c.params, "showThumbnails", true);

    // Banner.
    const bannerH = 304;
    ctx.save();
    clipCard(sc, 44);
    ctx.fillStyle = linearGradient(ctx, 0, 0, W, bannerH, [
      [0, mixHex(accent, "#0b0d14", 0.78)],
      [0.5, mixHex(accent, "#141826", 0.5)],
      [1, "#0b0e17"],
    ]);
    ctx.fillRect(0, 0, W, bannerH);
    ctx.save();
    ctx.globalAlpha *= 0.12;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(790, 150, 70 + i * 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // diagonal sheen
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath();
    ctx.moveTo(0, bannerH);
    ctx.lineTo(260, 0);
    ctx.lineTo(430, 0);
    ctx.lineTo(170, bannerH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    brandBadge(sc, "youtube", 86, 82, 26);
    drawText(ctx, "YouTube", 126, 83, { size: 27 * S, weight: 650, color: "rgba(255,255,255,0.94)", baseline: "middle", maxWidth: 260 });
    drawText(ctx, "Channel", 954, 83, { size: 23 * S, weight: 550, color: "rgba(255,255,255,0.7)", align: "right", baseline: "middle", maxWidth: 220 });
    // Play mark in banner.
    const playIn = pop(sc, at(0.16), 0.9, "memantul");
    if (playIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(playIn * 2.2);
      ctx.translate(838, 160);
      ctx.scale(0.7 + 0.3 * Math.min(1.08, playIn), 0.7 + 0.3 * Math.min(1.08, playIn));
      fillRR(ctx, -62, -44, 124, 88, 26, accent);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-16, -20);
      ctx.lineTo(24, 0);
      ctx.lineTo(-16, 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Avatar overlapping banner.
    const aIn = pop(sc, at(0.06), 0.9, "memantul");
    if (aIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(aIn * 2.2);
      ctx.translate(146, 306);
      const s = 0.68 + 0.32 * Math.min(1.1, aIn);
      ctx.scale(s, s);
      ctx.translate(-146, -306);
      socialAvatar(ctx, 146, 306, 84, {
        img: avatarImg(sc),
        name: channel,
        accent,
        ring: sc.light ? "#ffffff" : "#15161b",
        ringWidth: 9,
      });
      ctx.restore();
    }

    // Name, handle, bio.
    const nameIn = reveal(t, at(0.2), 0.42);
    ctx.save();
    ctx.globalAlpha *= nameIn;
    ctx.translate((1 - nameIn) * 22, 0);
    const nw = drawText(ctx, channel, 262, 278, { size: 43 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 560 });
    if (verified) verifiedBadge(ctx, 262 + nw + 24 * S, 278, 15 * S, "#8f96a3");
    drawText(ctx, handle, 262, 330, { size: 25 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 520 });
    ctx.restore();
    const bioIn = reveal(t, at(0.28), 0.42);
    if (bioIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= bioIn;
      drawParagraph(ctx, bio, 60, 382, { size: 25 * S, weight: 450, color: muted, maxWidth: 880, lineHeight: 34 * S, maxLines: 2 });
      ctx.restore();
    }

    // Stats panel.
    const statIn = pop(sc, at(0.34), 0.85, "lembut");
    if (statIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(statIn * 2);
      ctx.translate(0, (1 - ease("expo-out", clamp01(statIn))) * 20);
      tonePanel(sc, 48, 486, 904, 128, 32);
      const stats: [number, string, (v: number) => string][] = [
        [subscribers, "subscriber", (v) => formatCompact(v)],
        [videos, "video", (v) => formatCompact(v)],
        [views, "tayangan", (v) => formatCompact(v)],
      ];
      for (let i = 0; i < 3; i++) {
        const cx = 48 + 904 / 6 + (i * 904) / 3;
        const v = countValue(t, 0, stats[i][0], at(0.36) + i * 0.08 * ts, 1.0 * ts);
        drawText(ctx, stats[i][2](v), cx, 532, { size: 38 * S, weight: 700, color: primary, align: "center", baseline: "middle", maxWidth: 260 });
        drawText(ctx, stats[i][1], cx, 582, { size: 22 * S, weight: 500, color: muted, align: "center", baseline: "middle", maxWidth: 260 });
        if (i > 0) fillRR(ctx, 48 + (i * 904) / 3, 514, 1.5, 72, 1, theme.border);
      }
      ctx.restore();
    }

    // Tabs.
    if (showTabs) {
      const tabIn = reveal(t, at(0.46), 0.4);
      ctx.save();
      ctx.globalAlpha *= tabIn;
      fillRR(ctx, 48, 642, 904, 1.5, 1, theme.border);
      let tx = 60;
      for (let i = 0; i < TABS.length; i++) {
        const label = TABS[i];
        const size = 25 * S;
        const tw = Math.max(64, label.length * size * 0.58);
        if (i === 0) {
          drawText(ctx, label, tx, 668, { size, weight: 650, color: primary, baseline: "middle", maxWidth: tw + 20 });
          fillRR(ctx, tx - 4, 688, tw + 8, 4.5, 2.25, accent);
        } else {
          drawText(ctx, label, tx, 668, { size, weight: 500, color: muted, baseline: "middle", maxWidth: tw + 20 });
        }
        tx += tw + 44;
      }
      ctx.restore();
    }

    // Thumbnails.
    const gridY = 716;
    const gridH = 332;
    const gap = 14;
    const tileW = (904 - gap * 2) / 3;
    if (showThumbnails) {
      for (let i = 0; i < 3; i++) {
        const p = pop(sc, at(0.54 + i * 0.1), 0.9, "memantul");
        if (p <= 0.002) continue;
        const x = 48 + i * (tileW + gap);
        const tcx = x + tileW / 2;
        const tcy = gridY + gridH / 2;
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 2.2);
        ctx.translate(tcx, tcy);
        const s = 0.76 + 0.24 * p;
        ctx.scale(s, s);
        ctx.translate(-tcx, -tcy);
        drawRefPhoto(ctx, photoAt(sc, i, i + 13), x, gridY, tileW, gridH, { radius: 24 });
        strokeRR(ctx, x + 1, gridY + 1, tileW - 2, gridH - 2, 23, "rgba(255,255,255,0.14)", 1.5);
        // duration badge
        const dw = 74;
        fillRR(ctx, x + tileW - dw - 12, gridY + gridH - 42, dw, 30, 8, "rgba(0,0,0,0.78)");
        drawText(ctx, ["08:24", "12:10", "05:47"][i], x + tileW - dw / 2 - 12, gridY + gridH - 26, { size: 18 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: dw - 10 });
        // video title skeleton lines
        fillRR(ctx, x, gridY + gridH + 14, tileW * 0.86, 13, 6.5, "rgba(255,255,255,0.28)");
        fillRR(ctx, x, gridY + gridH + 36, tileW * 0.52, 11, 5.5, "rgba(255,255,255,0.16)");
        ctx.restore();
      }
    }

    void H;
    void drawGlyph;
    ctx.restore();
    closeScene(sc);
  },
});
