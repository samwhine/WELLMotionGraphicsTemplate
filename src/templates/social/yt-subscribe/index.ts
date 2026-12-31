import { clamp01, ease } from "../../../engine/easing";
import { drawCheck, drawGlyph, drawText, fillCircle, fillRR, linearGradient, measureWidth, roundRectPath, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  brandBadge,
  clipCard,
  closeScene,
  countValue,
  drawClickCursor,
  drawRefPhoto,
  formatCompact,
  inkOn,
  openScene,
  photoAt,
  pop,
  pressAmount,
  reveal,
  socialAvatar,
  timeScale,
  verifiedBadge,
} from "../../_shared/social-kit";

export const ytSubscribe: TemplateDef = defineTemplate({
  id: "yt-subscribe",
  name: "YouTube subscribe + bell",
  category: "social",
  categoryLabel: "Social",
  description: "Click the YouTube Subscribe button with the cursor, change to Subscribed, then the notification bell sounds.",
  schema: [
    { key: "avatar", label: "Channel photo", type: "image", group: "Content" },
    { key: "channel", label: "Channel name", type: "text", group: "Content" },
    { key: "handle", label: "Handles", type: "text", group: "Content" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "subscribers", label: "Number of subscribers", type: "number", group: "Content", min: 0, max: 999999999, step: 100 },
    { key: "subscribeLabel", label: "Button text", type: "text", group: "Content" },
    { key: "subscribedLabel", label: "Text after click", type: "text", group: "Content" },
    { key: "bellToast", label: "Bell text is on", type: "text", group: "Content" },
    { key: "clickDemo", label: "The cursor clicks the button", type: "boolean", group: "Motion" },
    { key: "photos", label: "Video thumbnails (3 photos)", type: "photos", group: "Content", maxPhotos: 3, minPhotos: 1 },
    { key: "showBanner", label: "Show the top banner strip", type: "boolean", group: "Style" },
    { key: "showThumbnails", label: "Show video thumbnails", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#FF0000",
    avatar: "",
    channel: "Motion Studio",
    handle: "@studiogerak",
    verified: true,
    subscribers: 184000,
    subscribeLabel: "Subscribe",
    subscribedLabel: "Subscribed",
    bellToast: "The bell is on. You will get new video notifications",
    clickDemo: true,
    showBanner: true,
    showThumbnails: true,
    photos: [
      { src: "sample:10", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:11", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:12", zoom: 1, panX: 0, panY: 0 },
    ],
    duration: 5.5,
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
    const ts = timeScale(avail, 3.0);
    const at = (sec: number) => sec * ts;
    const channel = str(c.params, "channel", "Motion Studio");
    const handle = str(c.params, "handle", "@studiogerak");
    const verified = bool(c.params, "verified", true);
    const subscribers = num(c.params, "subscribers", 184000);
    const subscribeLabel = str(c.params, "subscribeLabel", "Subscribe");
    const subscribedLabel = str(c.params, "subscribedLabel", "Subscribed");
    const bellToast = str(c.params, "bellToast", "");
    const clickDemo = c.params.clickDemo !== false;
    const showBanner = c.params.showBanner !== false;
    const showThumbnails = c.params.showThumbnails !== false;

    // Banner strip.
    if (showBanner) {
      ctx.save();
      clipCard(sc, 44);
      ctx.fillStyle = linearGradient(ctx, 0, 0, W, 300, [
        [0, "#16090b"],
        [0.5, mixDark(accent)],
        [1, "#0c0d12"],
      ]);
      ctx.fillRect(0, 0, W, 300);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(760 + i * 58, 80 + (i % 2) * 60, 120 - i * 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    brandBadge(sc, "youtube", 90, 84, 26);
    drawText(ctx, "YouTube", 130, 85, { size: 27 * S, weight: 650, color: showBanner ? "rgba(255,255,255,0.94)" : primary, baseline: "middle", maxWidth: 260 });

    // Avatar + names.
    const aIn = pop(sc, at(0.06), 0.9, "memantul");
    if (aIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(aIn * 2.2);
      ctx.translate(148, 266);
      const s = 0.7 + 0.3 * Math.min(1.1, aIn);
      ctx.scale(s, s);
      ctx.translate(-148, -266);
      socialAvatar(ctx, 148, 266, 78, {
        img: avatarImg(sc),
        name: channel,
        accent,
        ring: sc.light ? "#ffffff" : "#131417",
        ringWidth: 8,
      });
      ctx.restore();
    }
    const textIn = reveal(t, at(0.2), 0.42);
    ctx.save();
    ctx.globalAlpha *= textIn;
    ctx.translate((1 - textIn) * 24, 0);
    const cw = drawText(ctx, channel, 254, 226, { size: 42 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 580 });
    if (verified) verifiedBadge(ctx, 254 + cw + 24 * S, 226, 15 * S, "#8f96a3");
    drawText(ctx, handle, 254, 276, { size: 25 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 520 });
    const subsNow = countValue(t, 0, subscribers, at(0.16), 1.1 * ts);
    drawText(ctx, `${formatCompact(subsNow)} subscriber`, 254, 318, { size: 25 * S, weight: 600, color: muted, baseline: "middle", maxWidth: 520 });
    ctx.restore();

    // Subscribe button.
    const clickAt = at(1.05);
    const clicked = clickDemo && t >= clickAt;
    const fp = clickDemo ? ease("expo-out", clamp01((t - clickAt) / 0.26)) : 0;
    const press = pressAmount(t, clickAt);
    const bx = 48;
    const by = 408;
    const bw = 904;
    const bh = 94;
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    const btnIn = ease("expo-out", clamp01((t - at(0.3)) / 0.45));
    ctx.save();
    ctx.globalAlpha *= clamp01(btnIn * 1.6);
    ctx.translate(cx, cy);
    ctx.scale(0.84 + 0.16 * Math.min(1.03, btnIn), 0.84 + 0.16 * Math.min(1.03, btnIn));
    const bounce = clicked ? 0.035 * Math.max(0, 1 - Math.abs(t - clickAt - 0.14) / 0.16) : 0;
    const bs = 1 - 0.045 * press + bounce;
    ctx.scale(bs, bs);
    ctx.translate(-cx, -cy);

    // Base (unsubscribed) red button.
    ctx.save();
    ctx.globalAlpha *= 1 - fp;
    fillRR(ctx, bx, by, bw, bh, 47, accent);
    drawText(ctx, subscribeLabel, cx, cy + 1, { size: 32 * S, weight: 700, color: inkOn(accent), align: "center", baseline: "middle", maxWidth: bw - 100 });
    ctx.restore();
    // Subscribed state.
    if (fp > 0) {
      ctx.save();
      ctx.globalAlpha *= fp;
      fillRR(ctx, bx, by, bw, bh, 47, sc.light ? "#e8e8ea" : theme.isGlass ? "rgba(255,255,255,0.12)" : "#25262b");
      strokeRR(ctx, bx + 1, by + 1, bw - 2, bh - 2, 46, theme.border, 1.8);
      const tw = Math.min(measureWidth(ctx, subscribedLabel, 32 * S, 650), bw - 250);
      const total = 30 * S + 16 * S + tw;
      const sx = cx - total / 2 - 20 * S;
      ctx.save();
      ctx.globalAlpha *= clamp01((fp - 0.3) / 0.5);
      drawCheck(ctx, sx + 15 * S, cy, 30 * S, primary, 4.5 * S);
      drawText(ctx, subscribedLabel, sx + 30 * S + 16 * S, cy + 1, { size: 32 * S, weight: 650, color: primary, baseline: "middle", maxWidth: tw + 10 });
      // Divider + bell.
      fillRR(ctx, bx + bw - 168, by + 20, 2, bh - 40, 1, theme.border);
      ctx.restore();
      // Bell rings.
      const ring = clicked ? Math.max(0, Math.sin((t - clickAt) * 16) * Math.exp(-(t - clickAt) * 3.2)) : 0;
      ctx.save();
      ctx.translate(bx + bw - 92, cy);
      ctx.rotate(Math.sin((t - clickAt) * 22) * 0.24 * (ring + 0.12) * (clicked ? 1 : 0));
      drawGlyph(ctx, "bell", 0, 0, 42 * S, primary, 4.2 * S);
      ctx.restore();
      // Ripple rings from the bell at click.
      if (clicked) {
        const rp = clamp01((t - clickAt) / 0.8);
        if (rp < 1) {
          ctx.save();
          ctx.globalAlpha *= (1 - rp) * 0.7;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(bx + bw - 92, cy, 26 + rp * 58, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }
    ctx.restore();

    // Bell toast.
    if (clicked && bellToast) {
      const tp = pop(sc, clickAt + 0.16, 0.85, "memantul");
      if (tp > 0.002) {
        const ty = 534;
        const th = 84;
        ctx.save();
        ctx.globalAlpha *= clamp01(tp * 2.2);
        ctx.translate(0, (1 - ease("expo-out", clamp01(tp))) * 18);
        fillRR(ctx, 72, ty, W - 144, th, 26, sc.light ? "#f2f2f4" : "#1b1d23");
        strokeRR(ctx, 73, ty + 1, W - 146, th - 2, 25, theme.border, 1.6);
        fillCircle(ctx, 118, ty + th / 2, 22, accent);
        drawGlyph(ctx, "bell", 118, ty + th / 2, 26, "#ffffff", 2.8);
        drawText(ctx, bellToast, 154, ty + th / 2 + 1, { size: 24 * S, weight: 550, color: primary, baseline: "middle", maxWidth: W - 144 - 110 });
        ctx.restore();
      }
    }

    // Video thumbnails.
    const gridY = 662;
    const gridH = 430;
    const gap = 14;
    const tileW = (904 - gap * 2) / 3;
    if (showThumbnails) {
      for (let i = 0; i < 3; i++) {
        const p = pop(sc, at(0.5 + i * 0.09), 0.9, "memantul");
        if (p <= 0.002) continue;
        const x = 48 + i * (tileW + gap);
        const tcx = x + tileW / 2;
        const tcy = gridY + gridH / 2;
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 2.2);
        ctx.translate(tcx, tcy);
        const s = 0.78 + 0.22 * p;
        ctx.scale(s, s);
        ctx.translate(-tcx, -tcy);
        drawRefPhoto(ctx, photoAt(sc, i, i + 10), x, gridY, tileW, gridH, { radius: 24 });
        ctx.fillStyle = linearGradient(ctx, 0, gridY + gridH * 0.6, 0, gridY + gridH, [
          [0, "rgba(0,0,0,0)"],
          [1, "rgba(0,0,0,0.7)"],
        ]);
        ctx.save();
        roundRectPath(ctx, x, gridY, tileW, gridH, 24);
        ctx.clip();
        ctx.fillRect(x, gridY + gridH * 0.5, tileW, gridH * 0.5);
        ctx.restore();
        // duration badge
        const dw = 74;
        fillRR(ctx, x + tileW - dw - 12, gridY + gridH - 44, dw, 30, 8, "rgba(0,0,0,0.78)");
        drawText(ctx, ["08:24", "12:10", "05:47"][i], x + tileW - dw / 2 - 12, gridY + gridH - 28, { size: 18 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: dw - 10 });
        // tiny play triangle
        const pcx = x + 36;
        const pcy = gridY + 38;
        fillCircle(ctx, pcx, pcy, 18, "rgba(0,0,0,0.55)");
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(pcx - 5, pcy - 8);
        ctx.lineTo(pcx + 8, pcy);
        ctx.lineTo(pcx - 5, pcy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    if (clickDemo) drawClickCursor(sc, bx + bw * 0.66, cy + 8, clickAt, { from: [760, 640], size: 64, tint: "#ffffff" });
    void H;
    ctx.restore();
    closeScene(sc);
  },
});

function mixDark(accent: string): string {
  // Blend accent toward near-black without importing the full kit helper twice.
  return darken(accent, 0.62);
}

function darken(hex: string, amount: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((ch) => ch + ch).join("") : h.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return "#1a0b0d";
  const r = Math.round(((n >> 16) & 255) * (1 - amount));
  const g = Math.round(((n >> 8) & 255) * (1 - amount));
  const b = Math.round((n & 255) * (1 - amount));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
