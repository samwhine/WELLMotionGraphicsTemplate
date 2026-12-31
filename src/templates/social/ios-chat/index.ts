import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillRR, linearGradient, measureWidth, strokeRR, wrapLines } from "../../../engine/draw";
import { defineTemplate, recordList, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  closeScene,
  drawStrokeGlyph,
  openScene,
  reveal,
  socialAvatar,
  timeScale,
  withAlpha,
} from "../../_shared/social-kit";

interface IosMsg {
  side: "me" | "them";
  text: string;
}

export const iosChat: TemplateDef = defineTemplate({
  id: "ios-chat",
  name: "iMessage chats",
  category: "social",
  categoryLabel: "Social",
  description: "iMessage style conversations with blue and gray bubbles, typing status, and message bar.",
  schema: [
    { key: "avatar", label: "Avatar photo", type: "image", group: "Content" },
    { key: "name", label: "Contact name", type: "text", group: "Content" },
    {
      key: "messages",
      label: "Messages",
      type: "list",
      group: "Content",
      minItems: 1,
      maxItems: 8,
      itemLabelKey: "text",
      itemFields: [
        {
          key: "side",
          label: "Sender",
          type: "select",
          options: [
            { value: "them", label: "Contact" },
            { value: "me", label: "I am" },
          ],
        },
        { key: "text", label: "Message content", type: "textarea" },
      ],
      defaultItem: { side: "them", text: "Hello!" },
    },
    { key: "timeLabel", label: "Time label above chat", type: "text", group: "Content" },
    { key: "readReceipt", label: "Status text below", type: "text", group: "Content" },
    { key: "inputPlaceholder", label: "Message field placeholder", type: "text", group: "Content" },
    { key: "typingIndicator", label: "Show typing status", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    avatar: "",
    name: "Maya",
    messages: [
      { side: "them", text: "Have you seen the preview of the new project?" },
      { side: "me", text: "Just now! The transition is very smooth" },
      { side: "them", text: "Let's revise together tomorrow, okay, at 10 o'clock?" },
      { side: "me", text: "Ready, see you tomorrow!" },
    ],
    timeLabel: "Today 09.41",
    readReceipt: "Terkirim",
    inputPlaceholder: "iMessage",
    typingIndicator: true,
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
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const name = str(c.params, "name", "Maya");
    const timeLabel = str(c.params, "timeLabel", "Today 09.41");
    const readReceipt = str(c.params, "readReceipt", "Terkirim");
    const inputPlaceholder = str(c.params, "inputPlaceholder", "iMessage");
    const typingIndicator = c.params.typingIndicator !== false;
    const messages: IosMsg[] = recordList(c.params, "messages")
      .map((r): IosMsg => ({ side: str(r, "side", "them") === "me" ? "me" : "them", text: str(r, "text", "") }))
      .filter((m) => m.text.trim() !== "")
      .slice(0, 8);
    const bubbleBlue = "#0a84ff";
    const grayBubble = sc.light ? "#e9e9eb" : sc.glass ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.11)";

    const arrivals: number[] = [];
    for (let i = 0; i < messages.length; i++) arrivals.push(at(0.3 + i * 0.27));

    // Header.
    const hIn = reveal(t, at(0.03), 0.4);
    ctx.save();
    ctx.globalAlpha *= hIn;
    drawStrokeGlyph(ctx, "arrow-left", 66, 88, 40, "#0a84ff", 4.5);
    socialAvatar(ctx, 146, 88, 36, { img: avatarImg(sc), name, accent: "#8e8e93" });
    drawText(ctx, name, 198, 74, { size: 31 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 420 });
    let typingNow = false;
    if (typingIndicator) {
      for (let i = 0; i < messages.length; i++) {
        if (messages[i].side !== "them") continue;
        const prev = i === 0 ? at(0.1) : arrivals[i - 1];
        if (t >= prev + 0.12 && t < arrivals[i]) typingNow = true;
      }
    }
    const onlineLabel = typingNow ? "currently typing..." : "iMessage";
    drawText(ctx, onlineLabel, 198, 108, { size: 21 * S, weight: 500, color: typingNow ? "#0a84ff" : muted, baseline: "middle", maxWidth: 360 });
    drawGlyph(ctx, "video", 932, 88, 40, "#0a84ff", 4);
    fillRR(ctx, 44, 150, W - 88, 1.5, 1, theme.border);
    fillRR(ctx, W / 2 - 130, 168, 260, 46, 23, theme.isGlass ? "rgba(255,255,255,0.08)" : withAlpha(muted, 0.12));
    drawText(ctx, timeLabel, W / 2, 192, { size: 21 * S, weight: 600, color: muted, align: "center", baseline: "middle", maxWidth: 230 });
    ctx.restore();

    // Bubble layout.
    const textSize = 28 * S;
    const lh = 38 * S;
    const padX = 24;
    const padY = 16;
    const gap = 12;
    const maxBubbleW = 640;
    const inputTop = H - 176;
    const areaTop = 246;
    const rows = messages.map((m) => {
      const lines = wrapLines(ctx, m.text, maxBubbleW - padX * 2, textSize, 450).slice(0, 6);
      let maxW = 0;
      for (const l of lines) maxW = Math.max(maxW, measureWidth(ctx, l, textSize, 450));
      return { m, lines, w: Math.min(maxBubbleW, Math.max(104, maxW + padX * 2)), h: lines.length * lh + padY * 2 };
    });
    let total = 0;
    for (const r of rows) total += r.h + gap;
    let y = Math.max(areaTop, inputTop - 34 - total);

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const mine = r.m.side === "me";
      const p = reveal(t, arrivals[i], 0.38);
      const bx = mine ? W - 48 - r.w : 48;
      if (p <= 0.002) {
        y += r.h + gap;
        continue;
      }
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 1.4);
      ctx.translate(mine ? (1 - p) * 40 : -(1 - p) * 40, (1 - p) * 26);
      const sc2 = 0.86 + 0.14 * p;
      const cx = bx + r.w / 2;
      const cy = y + r.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(sc2, sc2);
      ctx.translate(-cx, -cy);

      // Bubble with a small bridge to the screen edge (iMessage tail feel).
      const fill = mine ? bubbleBlue : grayBubble;
      ctx.save();
      if (mine) {
        ctx.shadowColor = "rgba(10,132,255,0.32)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
      }
      fillRR(ctx, bx, y, r.w, r.h, 30, fill);
      ctx.restore();
      const tailX = mine ? bx + r.w - 24 : bx + 24;
      ctx.beginPath();
      ctx.arc(mine ? bx + r.w + 2 : bx - 2, y + r.h - 14, 14, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (mine) {
        ctx.beginPath();
        ctx.arc(bx + r.w + 2, y + r.h - 14, 10, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(bx - 2, y + r.h - 14, 10, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      void tailX;

      for (let li = 0; li < r.lines.length; li++) {
        drawText(ctx, r.lines[li], bx + padX, y + padY + li * lh + lh / 2, {
          size: textSize,
          weight: 450,
          color: mine ? "#ffffff" : primary,
          baseline: "middle",
          maxWidth: r.w - padX * 2 + 2,
        });
      }
      ctx.restore();
      y += r.h + gap;
    }

    // Read receipt under the last outgoing bubble.
    const lastMeIdx = (() => {
      for (let i = messages.length - 1; i >= 0; i--) if (messages[i].side === "me") return i;
      return -1;
    })();
    if (lastMeIdx >= 0 && readReceipt) {
      const rp = reveal(t, arrivals[lastMeIdx] + 0.22, 0.4);
      if (rp > 0.002) {
        drawText(ctx, readReceipt, W - 52, inputTop - 22, {
          size: 20 * S,
          weight: 600,
          color: muted,
          align: "right",
          baseline: "middle",
          maxWidth: 240,
          alpha: rp,
        });
      }
    }

    // Input bar.
    const barIn = reveal(t, at(0.05), 0.4);
    ctx.save();
    ctx.globalAlpha *= barIn;
    const barY = H - 140;
    drawGlyph(ctx, "plus", 70, barY + 44, 44, muted, 4.5);
    fillRR(ctx, 112, barY, W - 160, 88, 44, sc.light ? "#ffffff" : sc.glass ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.08)");
    strokeRR(ctx, 113, barY + 1, W - 162, 86, 43, theme.border, 1.5);
    drawText(ctx, inputPlaceholder, 146, barY + 45, { size: 26 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 520 });
    drawGlyph(ctx, "mic", W - 88, barY + 44, 38, muted, 4);
    ctx.restore();

    void linearGradient;
    closeScene(sc);
  },
});
