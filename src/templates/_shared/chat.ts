import {
  drawAvatar,
  drawDoubleCheck,
  drawGlyph,
  drawPanel,
  drawParagraph,
  drawPhotoCover,
  drawText,
  fillCircle,
  fillRR,
  fontString,
  linearGradient,
  strokeRR,
  withAlpha,
  drawCheck,
} from "../../engine/draw";
import { clamp01, ease, segment } from "../../engine/easing";
import { drawPlatformIcon, type PlatformId } from "../../engine/icons";
import { num, str } from "../../engine/schema";
import { springProgress } from "../../engine/spring";
import { contentTiming } from "../../engine/timing";
import type { RenderContext, Theme } from "../../engine/types";

export interface ChatMessage {
  from: "me" | "them";
  text: string;
  reaction: string;
  photo: boolean;
  time: string;
}

export interface ChatHeader {
  name: string;
  subtitle: string;
  avatar: string;
  /** Optional platform logo shown next to the name. */
  platform?: PlatformId;
  showPlatform?: boolean;
}

export interface ChatSceneProps {
  c: RenderContext;
  variant: "imessage" | "whatsapp" | "dm";
  header: ChatHeader;
  messages: ChatMessage[];
  showTyping: boolean;
  showChecks: boolean;
  showSeen: boolean;
  reactionStyle: boolean;
  inputPlaceholder: string;
  /** 0.5..2: higher means messages arrive faster. */
  speed: number;
}

export function readMessages(c: RenderContext, key = "messages"): ChatMessage[] {
  const raw = c.params[key];
  if (!Array.isArray(raw)) return [];
  const out: ChatMessage[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const rec = item as Record<string, unknown>;
    const from = rec.from === "me" ? "me" : "them";
    const text = typeof rec.text === "string" ? rec.text : "";
    const reaction = typeof rec.reaction === "string" ? rec.reaction : "";
    const photo = rec.photo === true;
    const time = typeof rec.time === "string" ? rec.time : "";
    if (text || photo) out.push({ from, text, reaction, photo, time });
  }
  return out;
}

interface BubbleLayout {
  lines: string[];
  textH: number;
  photoH: number;
  metaRowH: number;
  w: number;
  h: number;
}

export interface ChatBubbleBoxInput {
  lines: number;
  lineH: number;
  fontSize: number;
  contentW: number;
  photoH?: number;
  /** Total width of the WhatsApp meta row (time + checks); 0 when the bubble has no meta. */
  metaW?: number;
  metaSize?: number;
  maxBubbleW: number;
}

export interface ChatBubbleBox {
  padX: number;
  padY: number;
  metaRowH: number;
  w: number;
  h: number;
}

/**
 * Bubble box arithmetic shared by the layout and regression tests.
 * A bubble with a meta row reserves a dedicated row under the text/photo, so the
 * time and checks can never land on top of the message content.
 */
export function chatBubbleBox(i: ChatBubbleBoxInput): ChatBubbleBox {
  const padX = i.fontSize * 0.62;
  const padY = i.fontSize * 0.42;
  const metaW = i.metaW ?? 0;
  const metaSize = i.metaSize ?? 0;
  const metaRowH = metaW > 0 ? metaSize * 1.4 : 0;
  const w = Math.min(i.maxBubbleW, Math.max(i.contentW + padX * 2, i.fontSize * 3.2, metaW + padX * 2));
  const h = padY * 2 + (i.photoH ?? 0) + i.lines * i.lineH + metaRowH;
  return { padX, padY, metaRowH, w, h };
}

function measureBubble(
  ctx: CanvasRenderingContext2D,
  msg: ChatMessage,
  maxBubbleW: number,
  maxTextW: number,
  fontSize: number,
  lineH: number,
  photoW: number,
  photoH: number,
  metaW: number,
  metaSize: number,
): BubbleLayout {
  const lines = msg.text ? wrap(ctx, msg.text, maxTextW, fontSize) : [];
  let maxLineW = 0;
  ctx.save();
  ctx.font = fontString(fontSize, 500);
  for (const l of lines) maxLineW = Math.max(maxLineW, ctx.measureText(l).width);
  ctx.restore();
  const contentW = msg.photo ? Math.max(maxLineW, photoW) : maxLineW;
  const photoHTotal = msg.photo ? photoH + (msg.text ? fontSize * 0.4 : 0) : 0;
  const box = chatBubbleBox({
    lines: lines.length,
    lineH,
    fontSize,
    contentW,
    photoH: photoHTotal,
    metaW,
    metaSize,
    maxBubbleW,
  });
  return {
    lines,
    textH: lines.length * lineH,
    photoH: photoHTotal,
    metaRowH: box.metaRowH,
    w: box.w,
    h: box.h,
  };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, fontSize: number): string[] {
  const out: string[] = [];
  ctx.save();
  ctx.font = fontString(fontSize, 500);
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push("");
      continue;
    }
    let cur = "";
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (cur && ctx.measureText(cand).width > maxWidth) {
        out.push(cur);
        cur = w;
      } else cur = cand;
    }
    if (cur) out.push(cur);
  }
  ctx.restore();
  return out;
}

interface Palette {
  panelBg: string;
  headerBg: string;
  meBg: string;
  meText: string;
  themBg: string;
  themText: string;
  muted: string;
  inputBg: string;
  radius: number;
  border: string;
}

function paletteFor(variant: ChatSceneProps["variant"], theme: Theme): Palette {
  if (variant === "whatsapp") {
    if (theme.mode === "light") {
      return {
        panelBg: "#f2f2f7",
        headerBg: "rgba(249,249,249,0.94)",
        meBg: "#d9fdd3",
        meText: "#000000",
        themBg: "#ffffff",
        themText: "#000000",
        muted: "#8e8e93",
        inputBg: "#ffffff",
        radius: 18,
        border: "rgba(60,60,67,0.18)",
      };
    }
    if (theme.isGlass) {
      return {
        panelBg: "rgba(14,26,24,0.55)",
        headerBg: "rgba(20,40,36,0.65)",
        meBg: "#0b6b57",
        meText: "#ffffff",
        themBg: "rgba(255,255,255,0.14)",
        themText: "#ffffff",
        muted: "rgba(255,255,255,0.68)",
        inputBg: "rgba(255,255,255,0.12)",
        radius: 16,
        border: "rgba(255,255,255,0.24)",
      };
    }
    return {
      panelBg: "#000000",
      headerBg: "rgba(28,28,30,0.94)",
      meBg: "#005c4b",
      meText: "#ffffff",
      themBg: "#1c1c1e",
      themText: "#ffffff",
      muted: "#8e8e93",
      inputBg: "#1c1c1e",
      radius: 18,
      border: "rgba(84,84,88,0.65)",
    };
  }
  if (variant === "dm") {
    if (theme.mode === "light") {
      return {
        panelBg: "#ffffff",
        headerBg: "rgba(249,249,249,0.94)",
        meBg: theme.accent,
        meText: "#ffffff",
        themBg: "#e9e9eb",
        themText: "#000000",
        muted: "#8e8e93",
        inputBg: "#f2f2f7",
        radius: 22,
        border: "rgba(60,60,67,0.18)",
      };
    }
    if (theme.isGlass) {
      return {
        panelBg: "rgba(16,18,26,0.52)",
        headerBg: "rgba(255,255,255,0.06)",
        meBg: theme.accent,
        meText: "#ffffff",
        themBg: "rgba(255,255,255,0.16)",
        themText: "#ffffff",
        muted: "rgba(255,255,255,0.68)",
        inputBg: "rgba(255,255,255,0.12)",
        radius: 22,
        border: "rgba(255,255,255,0.24)",
      };
    }
    return {
      panelBg: "#000000",
      headerBg: "rgba(28,28,30,0.94)",
      meBg: theme.accent,
      meText: "#ffffff",
      themBg: "#2c2c2e",
      themText: "#ffffff",
      muted: "#8e8e93",
      inputBg: "#1c1c1e",
      radius: 22,
      border: "rgba(84,84,88,0.65)",
    };
  }
  // imessage
  if (theme.mode === "light") {
    return {
      panelBg: "#ffffff",
      headerBg: "rgba(249,249,249,0.94)",
      meBg: theme.accent,
      meText: "#ffffff",
      themBg: "#e9e9eb",
      themText: "#000000",
      muted: "#8e8e93",
      inputBg: "#f2f2f7",
      radius: 26,
      border: "rgba(60,60,67,0.18)",
    };
  }
  if (theme.isGlass) {
    return {
      panelBg: "rgba(18,20,28,0.5)",
      headerBg: "rgba(255,255,255,0.07)",
      meBg: theme.accent,
      meText: "#ffffff",
      themBg: "rgba(255,255,255,0.17)",
      themText: "#ffffff",
      muted: "rgba(255,255,255,0.68)",
      inputBg: "rgba(255,255,255,0.12)",
      radius: 26,
      border: "rgba(255,255,255,0.24)",
    };
  }
  return {
    panelBg: "#000000",
    headerBg: "rgba(28,28,30,0.94)",
    meBg: theme.accent,
    meText: "#ffffff",
    themBg: "#2c2c2e",
    themText: "#ffffff",
    muted: "#8e8e93",
    inputBg: "#1c1c1e",
    radius: 26,
    border: "rgba(84,84,88,0.65)",
  };
}

/** Reusable chat scene: header, animated bubbles, typing dots, auto-scroll, input bar. */
export function renderChatScene(p: ChatSceneProps): void {
  const { c, variant } = p;
  const { ctx, width: W, height: H, safe, theme, assets } = c;
  const fs = num(c.params, "fontSize", 100) / 100;
  const u = c.u;
  const timing = contentTiming(c);
  const local = timing.local;
  const avail = timing.avail;
  const msgs = p.messages;
  const n = msgs.length;
  const pal = paletteFor(variant, theme);
  const seeded = str(c.params, "seed", c.params.id ? String(c.params.id) : "chat");
  void seeded;

  // Card geometry, centered inside the safe rect.
  const cardW = Math.min(safe.w * 0.94, Math.max(safe.h * 0.46, safe.w * 0.36));
  const cardH = Math.min(safe.h * 0.9, safe.w * 1.8);
  const cardX = safe.x + (safe.w - cardW) / 2;
  const cardY = safe.y + (safe.h - cardH) / 2;
  const radius = Math.min(cardW, cardH) * 0.085;
  const font = 27 * u * fs * (cardW / (Math.min(W, H) * 0.6) > 1.25 ? 1.1 : 1);
  const small = font * 0.72;

  // Panel body
  if (theme.isGlass) drawPanel(ctx, cardX, cardY, cardW, cardH, theme, { radius, tone: "glass", shadow: true });
  else drawPanel(ctx, cardX, cardY, cardW, cardH, theme, { radius, shadow: true, border: true });
  // paint panel body with palette
  const bodyX = cardX;
  const bodyY = cardY;
  ctx.save();
  roundRectClip(ctx, bodyX, bodyY, cardW, cardH, radius);
  ctx.fillStyle = pal.panelBg;
  ctx.fillRect(bodyX, bodyY, cardW, cardH);
  if (variant === "whatsapp") drawWhatsAppWallpaper(ctx, bodyX, bodyY, cardW, cardH, theme);
  if (variant === "dm" || variant === "imessage") {
    const g = ctx.createLinearGradient(bodyX, bodyY, bodyX, bodyY + cardH);
    g.addColorStop(0, withAlpha(theme.accent, theme.mode === "light" ? 0.05 : 0.08));
    g.addColorStop(0.5, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(bodyX, bodyY, cardW, cardH);
  }

  const headerH = Math.max(cardH * 0.1, 84 * u);
  const inputH = Math.max(cardH * 0.085, 74 * u);
  // Header
  ctx.fillStyle = pal.headerBg;
  ctx.fillRect(bodyX, bodyY, cardW, headerH);
  ctx.fillStyle = pal.border;
  ctx.fillRect(bodyX, bodyY + headerH - 1.5, cardW, 1.5);

  const avatarR = headerH * 0.31;
  const avatarX = bodyX + cardW * 0.09;
  const avatarY = bodyY + headerH / 2;
  const avatarImg = assets.getImage(p.header.avatar);
  drawAvatar(ctx, avatarX, avatarY, avatarR, {
    asset: avatarImg,
    initials: p.header.name || "A",
    accent: theme.accent,
  });
  if (variant === "dm" || variant === "imessage") {
    const ringR = avatarR + 2.5 * u;
    ctx.save();
    ctx.strokeStyle = withAlpha(theme.accent, 0.65);
    ctx.lineWidth = 2.5 * u;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const nameX = avatarX + avatarR + cardW * 0.035;
  const nameSize = font * 1.02;
  const nameY = avatarY + (p.header.subtitle ? -small * 0.35 : nameSize * 0.32);
  drawText(ctx, p.header.name, nameX, nameY, {
    size: nameSize,
    weight: 650,
    color: pal.themText,
    baseline: "middle",
    maxWidth: cardW * 0.48,
  });
  if (p.header.platform && p.header.showPlatform !== false) {
    const nameW = Math.min(cardW * 0.48, measure(ctx, p.header.name, nameSize, 650));
    fillCircle(ctx, nameX + nameW + small * 0.85, nameY - small * 0.05, small * 0.72, withAlpha(theme.accent, theme.mode === "light" ? 0.14 : 0.22));
    drawPlatformIcon(ctx, p.header.platform, nameX + nameW + small * 0.85, nameY - small * 0.05, small * 0.85, theme.mode === "light" ? "#1d1d1f" : "#ffffff");
  }
  if (p.header.subtitle) {
    drawText(ctx, p.header.subtitle, nameX, avatarY + small * 0.78, {
      size: small,
      weight: 500,
      color: pal.muted,
      baseline: "middle",
      maxWidth: cardW * 0.5,
    });
  }
  const iconColor = variant === "whatsapp" ? pal.muted : theme.accent;
  if (variant === "imessage") {
    drawGlyph(ctx, "video", bodyX + cardW * 0.86, avatarY, font * 1.05, iconColor, 2.4 * u);
    drawGlyph(ctx, "phone", bodyX + cardW * 0.94, avatarY, font * 0.95, iconColor, 2.4 * u);
  } else if (variant === "dm") {
    drawGlyph(ctx, "phone", bodyX + cardW * 0.88, avatarY, font * 0.95, iconColor, 2.4 * u);
    drawGlyph(ctx, "video", bodyX + cardW * 0.95, avatarY, font * 1.0, iconColor, 2.4 * u);
  } else if (variant === "whatsapp") {
    drawGlyph(ctx, "video", bodyX + cardW * 0.86, avatarY, font * 0.95, pal.muted, 2.3 * u);
    drawGlyph(ctx, "phone", bodyX + cardW * 0.94, avatarY, font * 0.9, pal.muted, 2.3 * u);
  }

  // Message viewport
  const viewX = bodyX + cardW * 0.035;
  const viewY = bodyY + headerH + cardH * 0.012;
  const viewW = cardW * 0.93;
  const viewH = cardH - headerH - inputH - cardH * 0.024;

  // Enter times
  const gapBase = Math.min(0.95, Math.max(0.28, (avail - 0.6) / Math.max(1, n + 0.5))) / Math.max(0.5, Math.min(2.5, p.speed));
  const enterAt: number[] = [];
  let cursor = 0.22;
  for (let i = 0; i < n; i++) {
    const prev = i > 0 ? msgs[i - 1] : null;
    if (p.showTyping && msgs[i].from === "them") cursor += Math.min(0.55, gapBase * 0.6);
    if (prev && prev.from !== msgs[i].from) cursor += gapBase * 0.25;
    enterAt.push(cursor);
    cursor += gapBase;
  }

  // Layout bubbles in a tall column. Sisakan ruang untuk ekor gelembung di sisi kiri/kanan
  // supaya sudut membulat dan ekor tidak terpotong clip viewport.
  const sideTail = variant === "imessage" ? Math.min(8 * u, pal.radius * 0.35) : 5 * u;
  const sidePad = sideTail * 1.25;
  const maxBubbleW = (viewW - sidePad * 2) * 0.76;
  const photoW = Math.min(maxBubbleW - font * 1.2, viewW * 0.5);
  const photoH = photoW * 0.68;
  const lineH = font * 1.26;
  const padX = font * 0.62;
  const padY = font * 0.42;
  const metaSize = small * 0.9;
  const metaTextFor = (m: ChatMessage, isMe: boolean): string =>
    variant === "whatsapp" ? m.time || (isMe ? "09:41" : "") : "";
  const metaWFor = (m: ChatMessage, isMe: boolean): number => {
    const meta = metaTextFor(m, isMe);
    if (!meta) return 0;
    return measure(ctx, meta, metaSize, 500) + (isMe && p.showChecks ? metaSize * 1.55 : 0);
  };
  const layouts = msgs.map((m) =>
    measureBubble(
      ctx,
      m,
      maxBubbleW,
      maxBubbleW - padX * 2,
      font,
      lineH,
      photoW,
      photoH,
      metaWFor(m, m.from === "me"),
      metaSize,
    ),
  );
  const bubbleGap = font * 0.34;
  const tops: number[] = [];
  const bottoms: number[] = [];
  let yAcc = font * 0.5;
  for (let i = 0; i < n; i++) {
    const prev = i > 0 ? msgs[i - 1] : null;
    const grouped = prev && prev.from === msgs[i].from;
    yAcc += grouped ? bubbleGap * 0.45 : bubbleGap;
    tops.push(yAcc);
    bottoms.push(yAcc + layouts[i].h);
    yAcc += layouts[i].h;
  }
  // Scroll target as each message lands
  const scrollTargetFor = (count: number): number => {
    if (count <= 0) return 0;
    return Math.max(0, bottoms[count - 1] + font * 0.4 - viewH);
  };
  let visibleCount = 0;
  let lastEnter = 0;
  for (let i = 0; i < n; i++) {
    if (enterAt[i] <= local) {
      visibleCount = i + 1;
      lastEnter = enterAt[i];
    }
  }
  const prevCount = Math.max(0, visibleCount - 1);
  const scrollEase = ease("ease-out", clamp01((local - lastEnter) / 0.42));
  const scroll = scrollTargetFor(prevCount) + (scrollTargetFor(visibleCount) - scrollTargetFor(prevCount)) * scrollEase;

  // Viewport clip with vertical fade masks at header/input
  ctx.save();
  ctx.beginPath();
  ctx.rect(viewX, bodyY + headerH, viewW, cardH - headerH - inputH);
  ctx.clip();

  // Typing indicator(s): only for the next not-yet-visible them message while within its typing window.
  if (p.showTyping) {
    for (let i = 0; i < n; i++) {
      if (msgs[i].from !== "them" || enterAt[i] <= local) continue;
      const startTyping = Math.max(i > 0 ? enterAt[i - 1] : 0, enterAt[i] - Math.min(0.55, gapBase * 0.6));
      const prevVisible = i === 0 || enterAt[i - 1] <= local;
      if (!prevVisible) continue;
      const tp = segment(local, startTyping, enterAt[i]);
      if (tp <= 0) continue;
      const appear = springProgress(local, startTyping, str(c.params, "spring", "lembut"), 0.5);
      const bubbleW = font * 4.3;
      const bubbleH = font * 2.05;
      const ty = viewY + tops[i] + bubbleGap * 0.2;
      const tx = viewX + sidePad + (variant === "imessage" ? 0 : font * 0.2);
      ctx.save();
      ctx.globalAlpha = clamp01(appear) * clamp01((1 - tp) * 6 + 0.25);
      ctx.translate(tx, ty + bubbleH / 2);
      ctx.scale(0.8 + 0.2 * clamp01(appear), 0.8 + 0.2 * clamp01(appear));
      ctx.translate(0, -bubbleH / 2);
      fillRR(ctx, 0, 0, bubbleW, bubbleH, pal.radius, pal.themBg);
      if (theme.isGlass) strokeRR(ctx, 1, 1, bubbleW - 2, bubbleH - 2, pal.radius, "rgba(255,255,255,0.22)", 1.5 * u);
      for (let d = 0; d < 3; d++) {
        const bounce = Math.sin(local * 9 - d * 0.9) * font * 0.14;
        fillCircle(ctx, bubbleW * 0.28 + d * bubbleW * 0.22, bubbleH / 2 + bounce, font * 0.19, withAlpha(pal.muted, 0.95));
      }
      ctx.restore();
    }
  }

  // Bubbles
  for (let i = 0; i < n; i++) {
    const m = msgs[i];
    const at = enterAt[i];
    if (local < at) continue;
    const sp = springProgress(local, at, str(c.params, "spring", "lembut"), variant === "imessage" ? 0.85 : 0.65);
    const appear = clamp01(sp);
    if (appear <= 0) continue;
    const lay = layouts[i];
    const isMe = m.from === "me";
    const by = viewY + tops[i] - scroll;
    if (by > viewH + lay.h) continue;
    const tail = variant === "imessage" ? Math.min(8 * u, pal.radius * 0.35) : 5 * u;
    ctx.save();
    // pop-in transform from the sender's side
    const originX = isMe ? viewX + viewW - sidePad - lay.w * 0.4 : viewX + sidePad + lay.w * 0.4;
    const originY = by + lay.h - tail;
    if (variant === "imessage") {
      ctx.translate(originX, originY);
      const s = 0.55 + 0.45 * sp;
      ctx.scale(s, s);
      ctx.translate(-originX, -originY);
      ctx.globalAlpha *= appear;
    } else {
      const slide = (1 - ease("expo-out", appear)) * font * 1.6;
      ctx.translate(isMe ? slide : -slide, 0);
      ctx.globalAlpha *= appear;
    }
    const bx = isMe ? viewX + viewW - sidePad - lay.w : viewX + sidePad;
    // Bubble fill
    const bg = isMe ? pal.meBg : pal.themBg;
    const fg = isMe ? pal.meText : pal.themText;
    if (theme.isGlass && !isMe) drawBubbleGlass(ctx, bx, by, lay.w, lay.h, pal.radius, tail, isMe, theme);
    else drawBubble(ctx, bx, by, lay.w, lay.h, pal.radius, tail, isMe, bg);
    // photo
    let textTop = by + padY;
    if (m.photo) {
      const px = bx + padX;
      const py = by + padY;
      const sample = `sample:${((i * 3) % 12) + 2}`;
      const img = assets.getImage(sample);
      ctx.save();
      ctx.globalAlpha *= clamp01(appear * 1.4);
      drawPhotoCover(ctx, img, px, py, photoW, photoH, { radius: pal.radius * 0.45 });
      ctx.restore();
      textTop += photoH + (m.text ? font * 0.4 : 0);
    }
    // text
    ctx.fillStyle = fg;
    ctx.font = fontString(font, 500);
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    for (let l = 0; l < lay.lines.length; l++) {
      ctx.fillText(lay.lines[l], bx + padX, textTop + l * lineH);
    }
    // time + checks on their own reserved row at the bottom-right of the bubble
    const meta = metaTextFor(m, isMe);
    if (variant === "whatsapp" && meta) {
      const metaTextW = measure(ctx, meta, metaSize, 500);
      const totalMetaW = metaTextW + (isMe && p.showChecks ? metaSize * 1.55 : 0);
      const rowTop = by + lay.h - padY - lay.metaRowH;
      const my = rowTop + lay.metaRowH * 0.78;
      const mx = bx + lay.w - padX - totalMetaW;
      ctx.save();
      ctx.globalAlpha *= 0.72;
      drawText(ctx, meta, mx, my, { size: metaSize, weight: 500, color: fg, baseline: "alphabetic" });
      ctx.restore();
      if (isMe && p.showChecks) {
        const seenAt = enterAt[Math.min(n - 1, i + 1)] + 0.35;
        const read = local >= seenAt;
        const checkColor = read ? "#53bdeb" : withAlpha(fg, 0.72);
        drawDoubleCheck(ctx, mx + metaTextW + metaSize * 0.78, my - metaSize * 0.28, metaSize * 0.85, checkColor, 1.8 * u);
      }
    }
    // reaction badge
    if (m.reaction && p.reactionStyle) {
      const rBadge = font * 0.85;
      const rx = isMe ? bx - rBadge * 0.35 : bx + lay.w - rBadge * 1.1;
      const ry = by - rBadge * 0.55;
      const rp = springProgress(local, at + 0.35, "memantul", 0.7);
      if (rp > 0.01) {
        ctx.save();
        ctx.translate(rx + rBadge * 0.75, ry + rBadge * 0.75);
        ctx.scale(rp, rp);
        ctx.translate(-(rx + rBadge * 0.75), -(ry + rBadge * 0.75));
        fillCircle(ctx, rx + rBadge * 0.75, ry + rBadge * 0.75, rBadge * 0.78, theme.mode === "light" ? "#ffffff" : "#26262c");
        ctx.strokeStyle = theme.mode === "light" ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.14)";
        ctx.lineWidth = 2 * u;
        ctx.stroke();
        ctx.font = `500 ${rBadge}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "Inter Variable", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = fg;
        ctx.fillText(m.reaction, rx + rBadge * 0.75, ry + rBadge * 0.8);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // "Seen" / read receipt under the last me-message (DM and iMessage)
  if (p.showSeen && (variant === "dm" || variant === "imessage") && n > 0) {
    let lastMe = -1;
    for (let i = n - 1; i >= 0; i--) {
      if (msgs[i].from === "me") {
        lastMe = i;
        break;
      }
    }
    if (lastMe >= 0) {
      const seenAt = enterAt[lastMe] + Math.min(0.6, gapBase * 0.9);
      const seenP = clamp01((local - seenAt) / 0.35);
      if (seenP > 0) {
        const sy = viewY + bottoms[lastMe] - scroll + font * 0.42;
        if (sy - viewY < viewH - font * 0.2) {
          ctx.save();
          ctx.globalAlpha *= seenP;
          const label = variant === "dm" ? "Dilihat" : "Terkirim";
          const lw = measure(ctx, label, small * 0.95, 500);
          drawText(ctx, label, viewX + viewW - sidePad - lw, sy, {
            size: small * 0.95,
            weight: 500,
            color: pal.muted,
            baseline: "top",
          });
          if (variant === "dm") {
            ctx.strokeStyle = withAlpha(pal.meBg, 0.9);
            ctx.lineWidth = 2 * u;
            ctx.beginPath();
            ctx.arc(viewX + viewW - sidePad - lw - small * 0.5, sy + small * 0.5, small * 0.46, 0, Math.PI * 2);
            ctx.stroke();
            drawCheck(ctx, viewX + viewW - sidePad - lw - small * 0.5, sy + small * 0.52, small * 0.5, withAlpha(pal.meBg, 0.95), 1.8 * u);
          } else {
            drawCheck(ctx, viewX + viewW - sidePad - lw - small * 0.45, sy + small * 0.52, small * 0.55, withAlpha(pal.muted, 0.95), 1.8 * u);
          }
          ctx.restore();
        }
      }
    }
  }
  ctx.restore();

  // Input bar
  const barY = bodyY + cardH - inputH;
  ctx.fillStyle = pal.headerBg;
  ctx.fillRect(bodyX, barY, cardW, inputH);
  ctx.fillStyle = pal.border;
  ctx.fillRect(bodyX, barY, cardW, 1.5);
  if (variant === "whatsapp") {
    const pillX = bodyX + cardW * 0.06;
    const pillW = cardW * 0.78;
    const pillH = inputH * 0.6;
    const pillY = barY + (inputH - pillH) / 2;
    fillRR(ctx, pillX, pillY, pillW, pillH, pillH / 2, pal.inputBg);
    drawGlyph(ctx, "smile", pillX + pillH * 0.55, pillY + pillH / 2, font * 0.95, pal.muted, 2.2 * u);
    drawText(ctx, p.inputPlaceholder, pillX + pillH * 1.05, pillY + pillH / 2, {
      size: small * 1.02,
      weight: 450,
      color: pal.muted,
      baseline: "middle",
      maxWidth: pillW - pillH * 2,
    });
    drawGlyph(ctx, "mic", pillX + pillW + cardW * 0.06, pillY + pillH / 2, font * 1.0, pal.muted, 2.2 * u);
  } else {
    const plusR = inputH * 0.24;
    fillCircle(ctx, bodyX + cardW * 0.08, barY + inputH / 2, plusR, pal.inputBg);
    drawGlyph(ctx, "plus", bodyX + cardW * 0.08, barY + inputH / 2, plusR * 1.1, pal.muted, 2.4 * u);
    const pillX = bodyX + cardW * 0.08 + plusR + cardW * 0.03;
    const pillW = cardW * 0.7 - plusR;
    const pillH = inputH * 0.56;
    const pillY = barY + (inputH - pillH) / 2;
    fillRR(ctx, pillX, pillY, pillW, pillH, pillH / 2, pal.inputBg);
    if (theme.mode !== "dark" || theme.isGlass) strokeRR(ctx, pillX + 1, pillY + 1, pillW - 2, pillH - 2, pillH / 2, pal.border, 1.5 * u);
    drawText(ctx, p.inputPlaceholder, pillX + pillH * 0.42, pillY + pillH / 2, {
      size: small * 1.02,
      weight: 450,
      color: pal.muted,
      baseline: "middle",
      maxWidth: pillW - pillH * 0.8,
    });
    if (variant === "imessage") {
      drawGlyph(ctx, "mic", pillX + pillW - pillH * 0.42, pillY + pillH / 2, font * 0.9, pal.muted, 2.2 * u);
    } else {
      fillCircle(ctx, pillX + pillW - pillH * 0.42, pillY + pillH / 2, pillH * 0.3, withAlpha(pal.muted, 0.3));
      drawGlyph(ctx, "send", pillX + pillW - pillH * 0.42, pillY + pillH / 2, font * 0.72, pal.muted, 2 * u);
    }
  }
  ctx.restore();

  // Subtle outer border for glass panels
  if (theme.isGlass) strokeRR(ctx, cardX + 1, cardY + 1, cardW - 2, cardH - 2, radius, "rgba(255,255,255,0.3)", 2 * u);
}

function roundRectClip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
  ctx.clip();
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  tail: number,
  isMe: boolean,
  fill: string,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  drawBubblePath(ctx, x, y, w, h, radius, tail, isMe);
  ctx.fill();
  ctx.restore();
}

function drawBubblePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  tail: number,
  isMe: boolean,
): void {
  const rad = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  if (isMe) {
    ctx.lineTo(x + w, y + h - tail);
    ctx.quadraticCurveTo(x + w, y + h, x + w + tail * 1.1, y + h);
    ctx.lineTo(x + w - rad, y + h);
  } else {
    ctx.lineTo(x + w, y + h - rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  }
  if (isMe) {
    ctx.arcTo(x + w - rad, y + h, x + w - rad, y + h, Math.min(rad * 0.35, h * 0.2));
  }
  ctx.lineTo(x + rad, y + h);
  if (!isMe) {
    ctx.arcTo(x, y + h, x, y + h + 0, Math.min(rad * 0.35, h * 0.2));
  } else {
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
  }
  if (!isMe) {
    ctx.lineTo(x - tail * 1.1, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - tail);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
  } else {
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
  }
  ctx.closePath();
}

function drawBubbleGlass(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  tail: number,
  isMe: boolean,
  theme: Theme,
): void {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  g.addColorStop(0, "rgba(255,255,255,0.3)");
  g.addColorStop(0.5, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0.06)");
  ctx.fillStyle = g;
  drawBubblePath(ctx, x, y, w, h, radius, tail, isMe);
  ctx.fill();
  ctx.strokeStyle = withAlpha(theme.border, 1);
  ctx.lineWidth = 1.8 * (Math.min(w, h) / 300 + 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawWhatsAppWallpaper(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, theme: Theme): void {
  const base = theme.mode === "light" ? "#efeae2" : "#0b141a";
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, theme.mode === "light" ? "#f6f1e8" : "#0d1a20");
  g.addColorStop(1, base);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // Subtle doodle-like circles and arcs, deterministic grid.
  ctx.save();
  ctx.globalAlpha = theme.mode === "light" ? 0.55 : 0.5;
  ctx.strokeStyle = theme.mode === "light" ? "rgba(120,100,70,0.12)" : "rgba(255,255,255,0.045)";
  ctx.lineWidth = Math.max(1.5, w * 0.003);
  const step = Math.max(46, w * 0.085);
  let row = 0;
  for (let yy = y + step * 0.4; yy < y + h; yy += step, row++) {
    for (let xx = x + step * 0.4 + (row % 2) * step * 0.5; xx < x + w; xx += step) {
      const k = (Math.round(xx / step) * 7 + row * 13) % 4;
      ctx.beginPath();
      if (k === 0) ctx.arc(xx, yy, step * 0.22, 0, Math.PI * 1.5);
      else if (k === 1) {
        ctx.moveTo(xx - step * 0.2, yy);
        ctx.quadraticCurveTo(xx, yy - step * 0.28, xx + step * 0.2, yy);
      } else if (k === 2) {
        ctx.rect(xx - step * 0.16, yy - step * 0.16, step * 0.32, step * 0.32);
        ctx.fillStyle = "rgba(0,0,0,0)";
      } else {
        ctx.moveTo(xx, yy - step * 0.2);
        ctx.lineTo(xx + step * 0.2, yy + step * 0.16);
        ctx.lineTo(xx - step * 0.2, yy + step * 0.16);
        ctx.closePath();
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function measure(ctx: CanvasRenderingContext2D, text: string, size: number, weight: number): number {
  ctx.save();
  ctx.font = fontString(size, weight);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

export { drawParagraph, linearGradient };
