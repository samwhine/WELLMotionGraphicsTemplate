import { clamp01, ease, segment, lerp } from "../../../engine/easing";
import { drawAvatar, drawGlyph, drawText, fillCircle, fillRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { notifCardPanel } from "../../_shared/notif-ui";

const ACCEPT = "#30d158";
const DECLINE = "#ff453a";

export const notificationIncomingCall: TemplateDef = defineTemplate({
  id: "incoming-call",
  name: "Incoming call",
  category: "notification",
  categoryLabel: "Notification",
  description: "Incoming call screen with pulsating avatar, caller name and accept or reject button.",
  schema: [
    { key: "name", label: "Caller name", type: "text", group: "Content", placeholder: "Name" },
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "callLabel", label: "Call label", type: "text", group: "Content", placeholder: "Incoming video call" },
    { key: "acceptLabel", label: "Accept button text", type: "text", group: "Content", placeholder: "Accept" },
    { key: "declineLabel", label: "Decline button text", type: "text", group: "Content", placeholder: "Reject" },
    { key: "showPulse", label: "Pulse rings", type: "boolean", group: "Motion" },
    { key: "subLabel", label: "Second line", type: "text", group: "Content", placeholder: "Incoming call" },
    { key: "radius", label: "Corner radius", type: "slider", group: "Style", min: 24, max: 64, step: 1 },
  ],
  defaults: {
    name: "Sinta Prameswari",
    avatar: "",
    callLabel: "Incoming video call",
    acceptLabel: "Accept",
    declineLabel: "Reject",
    showPulse: true,
    duration: 5,
    enter: "pop",
    exit: "fade",
    enterDur: 0.5,
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
    subLabel: "Incoming call",
    radius: 46,
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, assets, u } = c;
    const fs = num(c.params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(c.params, theme);
    const muted = theme.muted;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;
    const springPreset = str(c.params, "spring", "lembut");
    const k = Math.max(0.45, Math.min(1.3, avail / 4.2));

    const name = str(c.params, "name", "Sinta Prameswari");
    const callLabel = str(c.params, "callLabel", "Incoming video call");
    const acceptLabel = str(c.params, "acceptLabel", "Accept");
    const declineLabel = str(c.params, "declineLabel", "Reject");
    const showPulse = bool(c.params, "showPulse", true);
    const subLabel = str(c.params, "subLabel", "Incoming call").trim();
    const radius = Math.max(16, num(c.params, "radius", 46)) * u;

    const cardW = Math.min(safe.w * 0.9, 640 * u);
    const pad = 44 * u;
    const avatarR = 88 * u;

    // Vertical rhythm measured from the top of the card.
    const avatarCyOff = 168 * u;
    const labelOff = avatarCyOff + avatarR + 54 * u;
    const nameOff = labelOff + 46 * u;
    const subOff = nameOff + 44 * u;
    const btnOff = subOff + 112 * u;
    const btnR = 48 * u;
    const btnLabelOff = btnOff + btnR + 34 * u;
    const cardH = btnLabelOff + 34 * u + 42 * u;

    const cardX = safe.x + (safe.w - cardW) / 2;
    const cardY = safe.y + (safe.h - cardH) / 2;
    const cx = cardX + cardW / 2;

    const pop = (at: number): number => clamp01(springProgress(local, at * k, springPreset, 0.75));
    const fade = (at: number): number => clamp01(ease("expo-out", segment(local, at * k, at * k + 0.32)));

    notifCardPanel(ctx, cardX, cardY, cardW, cardH, radius, theme);

    // Soft accent glow behind the avatar.
    const avatarCx = cx;
    const avatarCy = cardY + avatarCyOff;
    const glow = ctx.createRadialGradient(avatarCx, avatarCy, avatarR * 0.4, avatarCx, avatarCy, avatarR * 2.6);
    glow.addColorStop(0, withAlpha(accent, 0.26));
    glow.addColorStop(1, withAlpha(accent, 0));
    ctx.save();
    ctx.fillStyle = glow;
    ctx.fillRect(cardX, cardY, cardW, Math.min(cardH, avatarCyOff + avatarR * 2.8));
    ctx.restore();

    // Pulse rings around the avatar.
    if (showPulse) {
      ctx.save();
      ctx.lineWidth = 3 * u;
      for (let i = 0; i < 3; i++) {
        const phase = (((local * 0.42 + i / 3) % 1) + 1) % 1;
        const ringR = avatarR + 10 * u + phase * 62 * u;
        const a = Math.pow(1 - phase, 2) * 0.6 * fade(0);
        if (a <= 0.01) continue;
        ctx.strokeStyle = withAlpha(accent, a);
        ctx.beginPath();
        ctx.arc(avatarCx, avatarCy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Avatar with spring pop.
    const avP = springProgress(local, 0.04 * k, springPreset, 0.8);
    if (avP > 0) {
      ctx.save();
      ctx.globalAlpha *= clamp01(avP * 2.5);
      const s = 0.72 + 0.28 * avP;
      ctx.translate(avatarCx, avatarCy);
      ctx.scale(s, s);
      ctx.translate(-avatarCx, -avatarCy);
      const img = assets.getImage(str(c.params, "avatar", ""));
      drawAvatar(ctx, avatarCx, avatarCy, avatarR, {
        asset: img,
        initials: name || "A",
        accent,
        ring: withAlpha(theme.dark ? "#ffffff" : accent, theme.dark ? 0.35 : 0.9),
        ringWidth: 4 * u,
      });
      ctx.restore();
    }

    // Call label.
    const pLabel = fade(0.16);
    if (pLabel > 0) {
      ctx.save();
      ctx.globalAlpha *= pLabel;
      drawText(ctx, callLabel.toUpperCase(), cx, cardY + labelOff + (1 - pLabel) * 12 * u, {
        size: 21 * u * fs,
        weight: 650,
        color: withAlpha(accent, 0.95),
        align: "center",
        baseline: "middle",
        maxWidth: cardW - pad * 2,
        tracking: 1.6 * u,
      });
      ctx.restore();
    }

    // Name and secondary line.
    const pName = fade(0.22);
    const nameSize = 46 * u * fs;
    if (pName > 0) {
      ctx.save();
      ctx.globalAlpha *= pName;
      drawText(ctx, name, cx, cardY + nameOff + (1 - pName) * 16 * u, {
        size: nameSize,
        weight: 700,
        color: primary,
        align: "center",
        baseline: "middle",
        maxWidth: cardW - pad * 2 - 24 * u,
      });
      ctx.restore();
      const pSub = fade(0.28);
      if (pSub > 0 && subLabel) {
        ctx.save();
        ctx.globalAlpha *= pSub;
        drawText(ctx, subLabel, cx, cardY + subOff + (1 - pSub) * 12 * u, {
          size: 24 * u * fs,
          weight: 450,
          color: muted,
          align: "center",
          baseline: "middle",
          maxWidth: cardW - pad * 2 - 24 * u,
        });
        ctx.restore();
      }
    }

    // Buttons.
    const btnGap = 96 * u;
    const btnCy = cardY + btnOff;
    const buttons = [
      { x: cx - btnGap, label: declineLabel, color: DECLINE, glyph: "phone-down" as const, at: 0.36, breathe: false },
      { x: cx + btnGap, label: acceptLabel, color: ACCEPT, glyph: "phone" as const, at: 0.44, breathe: true },
    ];
    for (const b of buttons) {
      const p = pop(b.at);
      if (p <= 0) continue;
      const breathe = b.breathe ? 1 + 0.035 * Math.sin(local * 3.4) : 1;
      const sc = (0.6 + 0.4 * p) * breathe;
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 2.5);
      ctx.shadowColor = withAlpha(b.color, 0.36);
      ctx.shadowBlur = 22 * u;
      ctx.shadowOffsetY = 8 * u;
      ctx.translate(b.x, btnCy);
      ctx.scale(sc, sc);
      fillCircle(ctx, 0, 0, btnR, b.color);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= clamp01(p * 2.5);
      ctx.translate(b.x, btnCy);
      ctx.scale(sc, sc);
      // Subtle top gloss.
      const gloss = ctx.createLinearGradient(0, -btnR, 0, btnR);
      gloss.addColorStop(0, "rgba(255,255,255,0.22)");
      gloss.addColorStop(0.55, "rgba(255,255,255,0)");
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.arc(0, 0, btnR, 0, Math.PI * 2);
      ctx.fill();
      drawGlyph(ctx, b.glyph, 0, 0, 40 * u, "#ffffff", 3.2 * u);
      ctx.restore();

      const pl = fade(b.at + 0.08);
      if (pl > 0) {
        ctx.save();
        ctx.globalAlpha *= pl;
        drawText(ctx, b.label, b.x, cardY + btnLabelOff + (1 - pl) * 8 * u, {
          size: 21 * u * fs,
          weight: 600,
          color: muted,
          align: "center",
          baseline: "middle",
          maxWidth: btnGap - 16 * u,
        });
        ctx.restore();
      }
    }

    // Small hairline accents under the buttons to echo the handset colours.
    const lineP = fade(0.6);
    if (lineP > 0) {
      const lineW = lerp(0, 120 * u, lineP);
      ctx.save();
      ctx.globalAlpha *= 0.9;
      fillRR(ctx, cx - lineW / 2, cardY + cardH - 22 * u, lineW, 4 * u, 2 * u, withAlpha(accent, 0.35));
      ctx.restore();
    }
  },
});
