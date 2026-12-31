import { clamp01, ease } from "../../../engine/easing";
import { drawParagraph, drawText, fillRR, measureWidth, roundRectPath, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  closeScene,
  drawHeart,
  inkOn,
  mixHex,
  openScene,
  pop,
  reveal,
  socialAvatar,
  timeScale,
  tonePanel,
  withAlpha,
} from "../../_shared/social-kit";

const REACTIONS: { heart: boolean; emoji: string; count: number }[] = [
  { heart: true, emoji: "🔥", count: 24 },
  { heart: false, emoji: "👀", count: 8 },
  { heart: false, emoji: "🎉", count: 5 },
];

export const discordNotification: TemplateDef = defineTemplate({
  id: "discord-notification",
  name: "Discord Notifications",
  category: "social",
  categoryLabel: "Social",
  description: "Discord notification cards with app badges, messages, link previews, emoji reactions, and action buttons.",
  schema: [
    { key: "avatar", label: "Server avatar photo (optional)", type: "image", group: "Content" },
    { key: "server", label: "Server name", type: "text", group: "Content" },
    { key: "badgeLabel", label: "Badge labels", type: "text", group: "Content", placeholder: "APLIKASI" },
    { key: "channel", label: "Channel name", type: "text", group: "Content", placeholder: "announcement" },
    { key: "timeLabel", label: "Time", type: "text", group: "Content", placeholder: "Today 09.41" },
    { key: "message", label: "Message content", type: "textarea", group: "Content" },
    { key: "linkTitle", label: "Link preview title", type: "text", group: "Content" },
    { key: "linkSub", label: "Link preview description", type: "text", group: "Content" },
    { key: "buttonLabel", label: "Main button", type: "text", group: "Content" },
    { key: "secondaryLabel", label: "Second button", type: "text", group: "Content" },
    { key: "showReactions", label: "Show emoji reactions", type: "boolean", group: "Content" },
    { key: "showLink", label: "Show link preview", type: "boolean", group: "Content" },
    { key: "outline", label: "Accent border on the card", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#5865F2",
    avatar: "",
    server: "Motion Studio",
    badgeLabel: "APLIKASI",
    channel: "pengumuman",
    timeLabel: "Today 09.41",
    message: "New template pack has been released! 12 fresh templates plus new effects ready to use in your projects.",
    linkTitle: "Template Pack 2.0 · 12 new templates",
    linkSub: "studiogerak.id/rilis-2-0",
    buttonLabel: "Open in Studio",
    secondaryLabel: "Mark as read",
    showReactions: true,
    showLink: true,
    outline: false,
    duration: 5.5,
    enter: "slide-up",
    enterDur: 0.5,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1.25, { radius: 40 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.1);
    const at = (sec: number) => sec * ts;

    const server = str(c.params, "server", "Motion Studio");
    const badgeLabel = str(c.params, "badgeLabel", "APLIKASI").toUpperCase();
    const channel = str(c.params, "channel", "pengumuman");
    const timeLabel = str(c.params, "timeLabel", "Today 09.41");
    const message = str(c.params, "message", "");
    const linkTitle = str(c.params, "linkTitle", "");
    const linkSub = str(c.params, "linkSub", "");
    const buttonLabel = str(c.params, "buttonLabel", "Open in Studio");
    const secondaryLabel = str(c.params, "secondaryLabel", "Tandai dibaca");
    const showReactions = bool(c.params, "showReactions", true);
    const showLink = bool(c.params, "showLink", true);
    const outline = bool(c.params, "outline", false);

    // Blurple top accent line + brand row.
    ctx.save();
    roundRectPath(ctx, 0, 0, W, 140, 40);
    ctx.clip();
    ctx.fillStyle = withAlpha(accent, 0.14);
    ctx.fillRect(0, 0, W, 140);
    ctx.restore();
    const hIn = reveal(t, at(0.03), 0.4);
    ctx.save();
    ctx.globalAlpha *= hIn;
    // Discord-style badge with brand colour.
    fillRR(ctx, 48, 46, 54, 54, 18, accent);
    // Simple controller-face mark (original glyph for the card).
    fillRR(ctx, 59, 61, 32, 22, 10, "#ffffff");
    fillRR(ctx, 66, 68, 6, 7, 3, accent);
    fillRR(ctx, 78, 68, 6, 7, 3, accent);
    drawText(ctx, "Discord", 118, 68, { size: 30 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 280 });
    drawText(ctx, "Notifications", 236, 69, { size: 25 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 260 });
    drawText(ctx, "now", 950, 69, { size: 23 * S, weight: 550, color: muted, align: "right", baseline: "middle", maxWidth: 200 });
    ctx.restore();
    fillRR(ctx, 44, 130, W - 88, 2, 1, theme.border);

    // Author block.
    const avP = pop(sc, at(0.1), 0.9, "memantul");
    if (avP > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(avP * 2.2);
      ctx.translate(112, 232);
      const s = 0.68 + 0.32 * Math.min(1.1, avP);
      ctx.scale(s, s);
      ctx.translate(-112, -232);
      socialAvatar(ctx, 112, 232, 48, {
        img: sc.c.assets.getImage(str(c.params, "avatar", "")) ?? null,
        name: server,
        accent,
        ring: sc.light ? "#ffffff" : theme.isGlass ? "rgba(255,255,255,0.12)" : theme.surface2,
        ringWidth: 4,
      });
      // Online dot.
      ctx.save();
      ctx.fillStyle = "#23a55a";
      ctx.strokeStyle = theme.surface;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(112 + 36, 232 + 36, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    const textIn = reveal(t, at(0.16), 0.42);
    ctx.save();
    ctx.globalAlpha *= textIn;
    ctx.translate((1 - textIn) * 22, 0);
    const nameW = drawText(ctx, server, 188, 192, { size: 36 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 620 });
    if (badgeLabel) {
      const bw = measureWidth(ctx, badgeLabel, 16 * S, 800) + 26;
      const bx = 188 + Math.min(nameW, 620) + 16 * S;
      fillRR(ctx, bx, 174, bw, 34, 10, withAlpha(accent, 0.22));
      drawText(ctx, badgeLabel, bx + bw / 2, 192, { size: 16 * S, weight: 800, color: mixHex(accent, "#ffffff", 0.35), align: "center", baseline: "middle", maxWidth: bw });
    }
    drawText(ctx, `#${channel}  ·  ${timeLabel}`, 188, 236, { size: 24 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 760 });
    ctx.restore();

    // Message body.
    const bodyIn = reveal(t, at(0.24), 0.45);
    let bodyBottom = 280;
    if (bodyIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= bodyIn;
      ctx.translate(0, (1 - bodyIn) * 18);
      const bh = drawParagraph(ctx, message, 188, 282, {
        size: 29 * S,
        weight: 450,
        color: primary,
        maxWidth: 756,
        lineHeight: 41 * S,
        maxLines: 3,
      });
      bodyBottom = 282 + bh;
      ctx.restore();
    } else {
      bodyBottom = 282 + 41 * S * 2;
    }

    // Link preview embed.
    if (showLink && (linkTitle || linkSub)) {
      const eIn = reveal(t, at(0.36), 0.45);
      const ey = bodyBottom + 24;
      const eh = 96;
      if (eIn > 0.002) {
        ctx.save();
        ctx.globalAlpha *= eIn;
        ctx.translate((1 - eIn) * 20, 0);
        tonePanel(sc, 188, ey, 756, eh, 18);
        fillRR(ctx, 188, ey + 14, 7, eh - 28, 3.5, accent);
        drawText(ctx, linkTitle, 220, ey + 34, { size: 26 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 700 });
        if (linkSub) drawText(ctx, linkSub, 220, ey + 68, { size: 22 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 700 });
        ctx.restore();
      }
      bodyBottom = ey + eh;
    }

    // Emoji reactions.
    if (showReactions) {
      const rIn = reveal(t, at(0.48), 0.42);
      const ry = bodyBottom + 28;
      if (rIn > 0.002) {
        ctx.save();
        ctx.globalAlpha *= rIn;
        let rx = 188;
        for (let i = 0; i < REACTIONS.length; i++) {
          const rc = REACTIONS[i];
          const rp = pop(sc, at(0.5 + i * 0.07), 0.9, "memantul");
          const label = `${rc.count}`;
          const emojiW = 30 * S;
          const textW = measureWidth(ctx, label, 23 * S, 650);
          const pw = 22 + emojiW + 10 + textW + 22;
          if (rp > 0.002) {
            ctx.save();
            const cx = rx + pw / 2;
            const cy = ry + 26;
            ctx.translate(cx, cy);
            const s = 0.6 + 0.4 * Math.min(1.06, rp);
            ctx.scale(s, s);
            ctx.translate(-cx, -cy);
            fillRR(ctx, rx, ry, pw, 52, 26, withAlpha(accent, 0.16));
            if (rc.heart) drawHeart(ctx, rx + 22 + emojiW / 2, cy, emojiW, { filled: true, color: "#ff4d6d" });
            else drawText(ctx, rc.emoji, rx + 22 + emojiW / 2, cy + 1, { size: 27 * S, weight: 500, color: primary, align: "center", baseline: "middle", maxWidth: emojiW + 6 });
            drawText(ctx, label, rx + 22 + emojiW + 10, cy + 1, { size: 23 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 80 });
            ctx.restore();
          }
          rx += pw + 14;
        }
        ctx.restore();
      }
    }

    // Action buttons.
    const by = H - 148;
    const bh = 84;
    const bIn = reveal(t, at(0.46), 0.45);
    ctx.save();
    ctx.globalAlpha *= bIn;
    ctx.translate(0, (1 - bIn) * 16);
    ctx.save();
    ctx.shadowColor = withAlpha(accent, 0.4);
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    fillRR(ctx, 48, by, 448, bh, 24, accent);
    ctx.restore();
    drawText(ctx, buttonLabel, 48 + 224, by + bh / 2 + 1, { size: 29 * S, weight: 700, color: inkOn(accent), align: "center", baseline: "middle", maxWidth: 400 });
    fillRR(ctx, 516, by, 436, bh, 24, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface2);
    drawText(ctx, secondaryLabel, 516 + 218, by + bh / 2 + 1, { size: 28 * S, weight: 650, color: primary, align: "center", baseline: "middle", maxWidth: 390 });
    ctx.restore();

    if (outline) strokeRR(ctx, 2.5, 2.5, W - 5, H - 5, 38, withAlpha(accent, 0.72), 3.5);
    void ease;
    void H;
    closeScene(sc);
  },
});
