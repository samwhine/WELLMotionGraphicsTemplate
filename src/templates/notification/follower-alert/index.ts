import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, measureWidth } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import {
  drawNotifAppIcon,
  notifCardPanel,
  notifInk,
} from "../../_shared/notif-ui";
import { socialAvatar } from "../../_shared/social-kit";

export const followerAlert: TemplateDef = defineTemplate({
  id: "follower-alert",
  name: "New followers",
  category: "notification",
  categoryLabel: "Notification",
  description: "New follower notification: a card drops from the top with a ringing avatar, a bouncing plus badge, and a Follow back button.",
  schema: [
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "appName", label: "App name / header", type: "text", group: "Content" },
    { key: "name", label: "Follower name", type: "text", group: "Content" },
    { key: "handle", label: "Username", type: "text", group: "Content", placeholder: "@username" },
    { key: "action", label: "Action button", type: "text", group: "Content", placeholder: "Follow back" },
    { key: "time", label: "Time", type: "text", group: "Content", placeholder: "Now" },
    { key: "subtitle", label: "Subtitle", type: "text", group: "Content", placeholder: "start following you" },
    { key: "showBadge", label: "Plus badge", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#e1306c",
    avatar: "",
    appName: "New followers",
    name: "Maya Kusuma",
    handle: "@mayakusuma",
    action: "Follow back",
    time: "Now",
    duration: 4.8,
    enter: "none",
    exit: "slide-down",
    enterDur: 0.25,
    exitDur: 0.4,
    delay: 0.15,
    spring: "memantul",
    subtitle: "start following you",
    showBadge: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme, assets } = c;
    const local = timing.local;
    const fs = fontScale(params);
    const accent = theme.accent;
    const primary = textColor(params, theme);
    const muted = theme.muted;

    const appName = str(params, "appName", "Pengikut baru");
    const name = str(params, "name", "Maya Kusuma");
    const handle = str(params, "handle", "@mayakusuma");
    const action = str(params, "action", "Follow back").trim();
    const time = str(params, "time", "Now").trim();
    const subtitle = str(params, "subtitle", "start following you").trim();
    const showBadge = bool(params, "showBadge", true);
    const img = assets.getImage(str(params, "avatar", "") || null);

    const cardW = Math.min(safe.w * 0.88, 860 * u);
    const pad = 26 * u;
    const radius = 32 * u;
    const icon = 52 * u;
    const appSize = 22 * u * fs;
    const headerH = Math.max(icon, appSize * 1.4);

    const avatarR = 46 * u;
    const avatarD = avatarR * 2;
    const gap = 20 * u;
    const actionSize = 23 * u * fs;
    const actionH = 58 * u;
    const actionW = action ? Math.min(cardW * 0.34, Math.max(actionH * 1.5, measureWidth(ctx, action, actionSize, 750) + 46 * u)) : 0;
    const textW = Math.max(60 * u, cardW - pad * 2 - avatarD - gap - (action ? actionW + gap : 0));

    const nameSize = 31 * u * fs;
    const nameH = nameSize * 1.26;
    const subSize = 23 * u * fs;
    const subH = subSize * 1.34;
    const handleSize = 22 * u * fs;
    const handleH = handle ? handleSize * 1.4 : 0;
    const linesH = nameH + 2 * u + subH + (handle ? 2 * u + handleH : 0);
    const mainH = Math.max(avatarD, linesH, action ? actionH : 0);

    const gapHeader = 16 * u;
    const dividerH = 2 * u;
    const gapMain = 20 * u;
    const cardH = pad * 2 + headerH + gapHeader + dividerH + gapMain + mainH;
    const restX = safe.x + (safe.w - cardW) / 2;
    const restY = safe.y + Math.max(26 * u, safe.h * 0.075);

    // Entrance: spring drop from above.
    const sp = springProgress(local, 0.04, str(params, "spring", "memantul"), 0.72);
    const hidden = -(restY - safe.y + cardH + 48 * u);
    const cardY = restY + hidden * (1 - clamp01(sp)) + Math.max(0, sp - 1) * 10 * u;
    const alpha = clamp01(sp * 2.4);

    ctx.save();
    ctx.globalAlpha *= alpha;
    notifCardPanel(ctx, restX, cardY, cardW, cardH, radius, theme);

    // Header row.
    const hIconCx = restX + pad + icon / 2;
    const hIconCy = cardY + pad + headerH / 2;
    drawNotifAppIcon(ctx, hIconCx, hIconCy, icon, "user", accent);
    const appRow = [appName, time].filter(Boolean).join("  ·  ");
    drawText(ctx, appRow, restX + pad + icon + 16 * u, hIconCy, {
      size: appSize,
      weight: 600,
      color: muted,
      baseline: "middle",
      maxWidth: cardW - pad * 2 - icon - 16 * u,
    });

    // Subtle divider.
    const divY = cardY + pad + headerH + gapHeader;
    fillRR(ctx, restX + pad, divY, cardW - pad * 2, dividerH, 1, theme.border);

    // Main row.
    const mainTop = divY + dividerH + gapMain;
    const mainMid = mainTop + mainH / 2;
    const avatarCx = restX + pad + avatarR;
    const avatarCy = mainMid;
    const pop = springProgress(local, 0.18, "memantul", 0.55);
    const avScale = 0.78 + 0.22 * Math.min(1.06, pop);
    ctx.save();
    ctx.translate(avatarCx, avatarCy);
    ctx.scale(avScale, avScale);
    ctx.translate(-avatarCx, -avatarCy);
    socialAvatar(ctx, avatarCx, avatarCy, avatarR, {
      img,
      name,
      accent,
      ring: accent,
      ringWidth: 3 * u,
    });
    ctx.restore();

    // Plus badge on the avatar.
    const bp = springProgress(local, 0.42, "memantul", 0.42);
    if (bp > 0.002 && showBadge) {
      const br = avatarR * 0.36;
      const bx = avatarCx + avatarR * 0.74;
      const by = avatarCy + avatarR * 0.72;
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(Math.min(1.1, bp), Math.min(1.1, bp));
      fillCircle(ctx, 0, 0, br, accent);
      drawGlyph(ctx, "plus", 0, 0, br * 1.15, notifInk(accent), Math.max(2, br * 0.24));
      ctx.restore();
    }

    // Name, "start following you", handle.
    const tx = restX + pad + avatarD + gap;
    let ty = mainMid - linesH / 2;
    const textIn = ease("expo-out", clamp01((local - 0.2) / 0.4));
    ctx.save();
    ctx.globalAlpha *= textIn;
    ctx.translate(0, (1 - textIn) * 12 * u);
    drawText(ctx, name, tx, ty + nameH * 0.5 - nameSize * 0.05, {
      size: nameSize,
      weight: 700,
      color: primary,
      baseline: "middle",
      maxWidth: textW,
    });
    ty += nameH + 2 * u;
    if (subtitle) {
      drawText(ctx, subtitle, tx, ty + subH * 0.5 - subSize * 0.05, {
        size: subSize,
        weight: 500,
        color: muted,
        baseline: "middle",
        maxWidth: textW,
      });
    }
    ty += subH;
    if (handle) {
      ty += 2 * u;
      drawText(ctx, handle, tx, ty + handleH * 0.5, {
        size: handleSize,
        weight: 600,
        color: accent,
        baseline: "middle",
        maxWidth: textW,
      });
    }
    ctx.restore();

    // Follow-back button on the right.
    if (action && actionW > 0) {
      const ap = springProgress(local, 0.5, "memantul", 0.45);
      if (ap > 0.002) {
        const ax = restX + cardW - pad - actionW;
        const ay = mainMid - actionH / 2;
        ctx.save();
        ctx.translate(ax + actionW / 2, mainMid);
        const s = 0.72 + 0.28 * Math.min(1.06, ap);
        ctx.scale(s, s);
        ctx.translate(-(ax + actionW / 2), -mainMid);
        fillRR(ctx, ax, ay, actionW, actionH, actionH / 2, accent);
        drawText(ctx, action, ax + actionW / 2, mainMid + actionSize * 0.03, {
          size: actionSize,
          weight: 750,
          color: notifInk(accent),
          align: "center",
          baseline: "middle",
          maxWidth: actionW - 26 * u,
        });
        ctx.restore();
      }
    }
    ctx.restore();
  },
});
