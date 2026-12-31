import { clamp01, ease } from "../../../engine/easing";
import { drawDoubleCheck, drawGlyph, drawText, fillCircle, fillRR, linearGradient, measureWidth, roundRectPath, strokeRR, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, recordList, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  clipCard,
  closeScene,
  drawStrokeGlyph,
  mixHex,
  openScene,
  reveal,
  socialAvatar,
  timeScale,
  withAlpha,
} from "../../_shared/social-kit";

interface WaMsg {
  side: "me" | "them";
  text: string;
  time: string;
}

const AUTO_TIMES = ["09.41", "09.41", "09.42", "09.42", "09.43", "09.43", "09.44", "09.44"];

export const waChat: TemplateDef = defineTemplate({
  id: "wa-chat",
  omitFields: ["color"],
  name: "WhatsApp chat",
  category: "social",
  categoryLabel: "Social",
  description: "WhatsApp conversation with green and gray bubbles, blue ticks, typing indicators and typing fields.",
  schema: [
    { key: "avatar", label: "Avatar photo", type: "image", group: "Content" },
    { key: "name", label: "Contact name", type: "text", group: "Content" },
    { key: "statusLabel", label: "Online status", type: "text", group: "Content", placeholder: "online" },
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
        { key: "time", label: "Clock (optional)", type: "text", placeholder: "automatically" },
      ],
      defaultItem: { side: "them", text: "Hello!", time: "" },
    },
    { key: "inputPlaceholder", label: "Message column text", type: "text", group: "Content" },
    { key: "readReceipts", label: "Blue tick when read", type: "boolean", group: "Motion" },
    { key: "showDoodle", label: "Show the chat wallpaper doodles", type: "boolean", group: "Style" },
    { key: "showInput", label: "Show the message field", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#25D366",
    avatar: "",
    name: "Creative Team",
    statusLabel: "online",
    messages: [
      { side: "them", text: "Hello! Is the moodboard for the new project ready yet?", time: "09.41" },
      { side: "me", text: "That's it, I've just finished the dark version.", time: "09.42" },
      { side: "them", text: "Great, we'll review it together this afternoon.", time: "09.42" },
      { side: "me", text: "Ready, I'll share the link now.", time: "09.43" },
    ],
    inputPlaceholder: "Type a message",
    readReceipts: true,
    showDoodle: true,
    showInput: true,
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
    const sc = openScene(c, 0.72);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 4.1);
    const at = (sec: number) => sec * ts;

    const name = str(c.params, "name", "Tim Kreatif");
    const statusLabel = str(c.params, "statusLabel", "online");
    const placeholder = str(c.params, "inputPlaceholder", "Type a message");
    const readReceipts = bool(c.params, "readReceipts", true);
    const showDoodle = bool(c.params, "showDoodle", true);
    const showInput = bool(c.params, "showInput", true);
    const messages: WaMsg[] = recordList(c.params, "messages")
      .map((r): WaMsg => ({
        side: str(r, "side", "them") === "me" ? "me" : "them",
        text: str(r, "text", ""),
        time: str(r, "time", ""),
      }))
      .filter((m) => m.text.trim() !== "")
      .slice(0, 8);

    const headerH = 178;
    const inputH = 150;
    const inputTop = H - inputH;
    const chatBg = sc.light ? "#efeae2" : sc.glass ? "rgba(8,18,22,0.35)" : "#000000";
    const headerBg = sc.light ? "rgba(249,249,249,0.96)" : sc.glass ? "rgba(28,28,30,0.86)" : "rgba(28,28,30,0.96)";
    const headerFg = sc.light ? "#000000" : "#ffffff";
    const headerMuted = sc.light ? "rgba(60,60,67,0.62)" : "rgba(235,235,245,0.62)";
    const headerIcon = sc.light ? "#25d366" : "#25d366";
    const outFill = sc.light ? "#d9fdd3" : "#005c4b";
    const inFill = sc.light ? "#ffffff" : sc.glass ? "rgba(255,255,255,0.1)" : "#202c33";
    const outText = sc.light ? "#111b21" : "#e9edef";
    const outMeta = sc.light ? "#667781" : "rgba(233,237,239,0.62)";
    const inMeta = sc.light ? "#667781" : "rgba(233,237,239,0.55)";
    const chatPrimary = sc.light ? "#111b21" : "#e9edef";

    // Chat wallpaper + doodle pattern.
    clipCard(sc, 44);
    ctx.fillStyle = chatBg;
    ctx.fillRect(0, headerH, W, H - headerH);
    if (showDoodle) {
      ctx.save();
      ctx.globalAlpha *= sc.light ? 0.05 : 0.045;
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 3;
      for (let i = 0; i < 46; i++) {
        const gx = 30 + ((i * 263) % 940);
        const gy = headerH + 36 + ((i * 431) % Math.floor(H - headerH - inputH - 40));
        const kind = i % 4;
        if (kind === 0) {
          ctx.beginPath();
          ctx.arc(gx, gy, 14, 0, Math.PI * 2);
          ctx.stroke();
        } else if (kind === 1) {
          roundRectPath(ctx, gx - 16, gy - 11, 32, 22, 7);
          ctx.stroke();
        } else if (kind === 2) {
          ctx.beginPath();
          ctx.moveTo(gx - 14, gy + 8);
          ctx.quadraticCurveTo(gx, gy - 18, gx + 14, gy + 8);
          ctx.stroke();
        } else {
          fillCircle(ctx, gx, gy, 5, "#ffffff");
        }
      }
      ctx.restore();
    }
    ctx.restore();

    // Header bar.
    ctx.save();
    roundRectPath(ctx, 0, 0, 1000, 178, 44);
    ctx.clip();
    ctx.fillStyle = headerBg;
    ctx.fillRect(0, 0, 1000, headerH);
    ctx.fillStyle = sc.light ? "rgba(60,60,67,0.16)" : withAlpha("#ffffff", 0.07);
    ctx.fillRect(0, 0, 1000, 1.5);
    ctx.restore();

    const hIn = reveal(t, at(0.03), 0.42);
    ctx.save();
    ctx.globalAlpha *= hIn;
    drawStrokeGlyph(ctx, "arrow-left", 62, 88, 40, headerIcon, 4.6);
    socialAvatar(ctx, 134, 88, 40, { img: avatarImg(sc), name, accent: "#8e8e93", ring: sc.light ? "rgba(60,60,67,0.14)" : "rgba(255,255,255,0.22)", ringWidth: 2 });
    drawText(ctx, name, 196, 68, { size: 31 * S, weight: 700, color: headerFg, baseline: "middle", maxWidth: 480 });
    const videoIn = 0; // keep layout stable; typing state computed below
    void videoIn;
    // typing detection window: before an incoming bubble arrives (after the previous event).
    let typingNow = false;
    const arrivals: number[] = [];
    for (let i = 0; i < messages.length; i++) arrivals.push(at(0.3 + i * 0.28));
    for (let i = 0; i < messages.length; i++) {
      if (messages[i].side !== "them") continue;
      const prev = i === 0 ? at(0.1) : arrivals[i - 1];
      if (t >= prev + 0.12 && t < arrivals[i]) typingNow = true;
    }
    if (typingNow) {
      drawText(ctx, "is typing", 196, 110, { size: 21 * S, weight: 500, color: headerMuted, baseline: "middle", maxWidth: 420 });
      for (let k = 0; k < 3; k++) {
        const lift = 0.5 + 0.5 * Math.sin(t * 9 - k * 0.9);
        ctx.save();
        ctx.globalAlpha *= 0.4 + 0.6 * lift;
        fillCircle(ctx, 196 + measureWidth(ctx, "is typing", 21 * S, 500) + k * 13, 110 - lift * 3, 4, headerMuted);
        ctx.restore();
      }
    } else {
      drawText(ctx, statusLabel, 196, 110, { size: 21 * S, weight: 500, color: headerMuted, baseline: "middle", maxWidth: 420 });
    }
    drawGlyph(ctx, "video", 862, 88, 42, headerIcon, 4);
    drawGlyph(ctx, "phone", 936, 88, 38, headerIcon, 4);
    ctx.restore();

    // Bubble layout (bottom-up).
    const textSize = 28 * S;
    const lh = 37 * S;
    const metaSize = 19 * S;
    const padX = 24;
    const padY = 15;
    const gap = 12;
    const maxBubbleW = 690;
    const contentMax = maxBubbleW - padX * 2;
    const areaTop = headerH + 22;
    const areaBottom = inputTop - 22;

    const rows = messages.map((m, i) => {
      const lines = wrapLines(ctx, m.text, contentMax, textSize, 450).slice(0, 8);
      let maxLineW = 0;
      for (const l of lines) maxLineW = Math.max(maxLineW, measureWidth(ctx, l, textSize, 450));
      const time = m.time.trim() || AUTO_TIMES[i % AUTO_TIMES.length];
      const timeW = measureWidth(ctx, time, metaSize, 500);
      const metaW = timeW + (m.side === "me" ? 30 * S : 0);
      const innerW = Math.max(maxLineW, metaW, 70);
      const w = Math.min(maxBubbleW, innerW + padX * 2);
      const h = padY * 2 + lines.length * lh + 2 + metaSize * 1.25;
      return { m, lines, time, w, h, innerW };
    });
    let total = 0;
    for (const r of rows) total += r.h + gap;
    let y = Math.max(areaTop, areaBottom - total);

    const readAt = at(2.35);
    let lastMe = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].side === "me") {
        lastMe = i;
        break;
      }
    }

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const mine = r.m.side === "me";
      const appear = arrivals[i];
      const p = ease("expo-out", clamp01((t - appear) / 0.34));
      const bx = mine ? W - 44 - r.w : 44;
      const by = y;
      if (p > 0.002) {
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 1.6);
        ctx.translate(mine ? (1 - p) * 42 : -(1 - p) * 42, (1 - p) * 14);
        const cx = bx + r.w / 2;
        const cy = by + r.h / 2;
        ctx.translate(cx, cy);
        const s = 0.9 + 0.1 * p;
        ctx.scale(s, s);
        ctx.translate(-cx, -cy);

        const fill = mine ? outFill : inFill;
        // Bubble + tail.
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.22)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
        fillRR(ctx, bx, by, r.w, r.h, 22, fill);
        ctx.restore();
        if (mine) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(bx + r.w - 34, by + 1);
          ctx.quadraticCurveTo(bx + r.w + 6, by + 2, bx + r.w + 16, by + 16);
          ctx.quadraticCurveTo(bx + r.w + 4, by + 26, bx + r.w - 4, by + 34);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(bx + 34, by + 1);
          ctx.quadraticCurveTo(bx - 6, by + 2, bx - 16, by + 16);
          ctx.quadraticCurveTo(bx - 4, by + 26, bx + 4, by + 34);
          ctx.closePath();
          ctx.fill();
        }

        const color = mine ? outText : chatPrimary;
        for (let li = 0; li < r.lines.length; li++) {
          drawText(ctx, r.lines[li], bx + padX, by + padY + li * lh + lh / 2, {
            size: textSize,
            weight: 450,
            color,
            baseline: "middle",
            maxWidth: contentMax + 4,
          });
        }
        const metaCy = by + padY + r.lines.length * lh + 2 + (metaSize * 1.25) / 2;
        const rightX = bx + r.w - padX;
        if (mine) {
          const tickColor = readReceipts && i === lastMe && t >= readAt ? "#53bdeb" : outMeta;
          drawDoubleCheck(ctx, rightX - 11 * S, metaCy, 17 * S, tickColor, 2.8 * S);
          drawText(ctx, r.time, rightX - 28 * S, metaCy + 1, { size: metaSize, weight: 500, color: outMeta, align: "right", baseline: "middle", maxWidth: 150 });
        } else {
          drawText(ctx, r.time, rightX, metaCy + 1, { size: metaSize, weight: 500, color: inMeta, align: "right", baseline: "middle", maxWidth: 150 });
        }
        ctx.restore();
      }
      y += r.h + gap;
    }

    // Input bar.
    if (showInput) {
      ctx.save();
      roundRectPath(ctx, 0, inputTop, W, H - inputTop, 0);
      ctx.clip();
      ctx.fillStyle = headerBg;
      ctx.fillRect(0, inputTop, W, inputH);
      const barIn = reveal(t, at(0.08), 0.42);
      ctx.globalAlpha *= barIn;
      const fieldY = inputTop + 22;
      const fieldH = 84;
      const fieldX = 104;
      const fieldW = W - fieldX - 54;
      fillRR(ctx, fieldX, fieldY, fieldW, fieldH, 44, sc.light ? "#ffffff" : sc.glass ? "rgba(255,255,255,0.1)" : "#2c2c2e");
      drawGlyph(ctx, "smile", 62, fieldY + fieldH / 2, 42, "rgba(255,255,255,0.62)", 3.6);
      drawText(ctx, placeholder, fieldX + 32, fieldY + fieldH / 2 + 1, { size: 26 * S, weight: 450, color: sc.light ? "#8e8e93" : "rgba(235,235,245,0.6)", baseline: "middle", maxWidth: fieldW - 130 });
      fillCircle(ctx, fieldX + fieldW - 38, fieldY + fieldH / 2, 30, accent);
      drawGlyph(ctx, "send", fieldX + fieldW - 38, fieldY + fieldH / 2, 28, "#ffffff", 3.2);
      fillRR(ctx, W / 2 - 120, H - 30, 240, 8, 4, "rgba(255,255,255,0.3)");
      ctx.restore();
    }

    void ease;
    void linearGradient;
    void strokeRR;
    void theme;
    void muted;
    void primary;
    void mixHex;
    closeScene(sc);
  },
});
