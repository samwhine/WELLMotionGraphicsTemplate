import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillRR, measureWidth, strokeRR, withAlpha, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { counterValueAt } from "../../_shared/counter-motion";
import { drawCounterNumber } from "../../_shared/counter-ui";
import { layoutGreenNumber } from "../../_shared/green-counter";
import {
  avatarImg,
  closeScene,
  drawBars,
  drawClickCursor,
  drawHeart,
  drawRefPhoto,
  drawReplyArrow,
  drawRepost,
  formatCompact,
  inkOn,
  normalizeHandle,
  openScene,
  pop,
  pressAmount,
  reveal,
  socialAvatar,
  timeScale,
  verifiedBadge,
} from "../../_shared/social-kit";

export const xRepost: TemplateDef = defineTemplate({
  id: "x-repost",
  name: "Repost X + counter",
  category: "social",
  categoryLabel: "Social",
  description: "X repost card with avatar, repost badge, body text, and an action row.",
  schema: [
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "name", label: "Display name", type: "text", group: "Content" },
    { key: "username", label: "Username", type: "text", group: "Content" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "text", label: "Post content", type: "textarea", group: "Content" },
    { key: "photo", label: "Post photo (optional)", type: "image", group: "Content" },
    { key: "time", label: "Time", type: "text", group: "Content", placeholder: "2 j" },
    { key: "heading", label: "Top title", type: "text", group: "Content", placeholder: "Reposted" },
    { key: "label", label: "Number labels", type: "text", group: "Content", placeholder: "Total reposts" },
    { key: "from", label: "Initial value", type: "number", group: "Content", min: 0, max: 100000000, step: 1 },
    { key: "to", label: "Final value", type: "number", group: "Content", min: 0, max: 100000000, step: 1 },
    { key: "prefix", label: "Prefix", type: "text", group: "Content" },
    { key: "suffix", label: "Suffix", type: "text", group: "Content" },
    { key: "separator", label: "Thousands separator (dot)", type: "boolean", group: "Content" },
    { key: "speed", label: "Calculation speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "note", label: "Notes after completion", type: "text", group: "Content" },
    { key: "repostDemo", label: "The cursor presses repost", type: "boolean", group: "Motion" },
    { key: "showPhoto", label: "Show attached photo", type: "boolean", group: "Content" },
    { key: "showProgressBar", label: "Show the underline progress bar", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#00ba7c",
    avatar: "",
    name: "Raka Mahendra",
    username: "raka.frames",
    verified: true,
    text: "It turns out that one simple transition cut can make a video feel much more expensive. Try it.",
    photo: "",
    time: "2 j",
    heading: "Reposted",
    label: "Total reposts",
    from: 0,
    to: 12480,
    prefix: "",
    suffix: "",
    separator: true,
    speed: 1,
    note: "Your posts reach more people.",
    replies: 42,
    reposts: 96,
    likes: 1280,
    views: 48200,
    repostDemo: true,
    showPhoto: true,
    showProgressBar: true,
    duration: 5.4,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1.12);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.3);
    const at = (sec: number) => sec * ts;
    const cx = W / 2;

    const name = str(c.params, "name", "Raka Mahendra").trim() || "Raka Mahendra";
    const username = normalizeHandle(str(c.params, "username", "raka.frames"));
    const verified = bool(c.params, "verified", true);
    const text = str(c.params, "text", "").trim();
    const showPhoto = c.params.showPhoto !== false;
    const showProgressBar = c.params.showProgressBar !== false;
    const photoRef = str(c.params, "photo", "").trim();
    const photoImg = showPhoto && photoRef ? c.assets.getImage(photoRef) : null;
    const time = str(c.params, "time", "2 j").trim();
    const heading = str(c.params, "heading", "Diposting ulang").trim();
    const label = str(c.params, "label", "Total repost").trim().toUpperCase();
    const prefix = str(c.params, "prefix", "");
    const suffix = str(c.params, "suffix", "");
    const separator = c.params.separator !== false;
    const speed = Math.max(0.5, num(c.params, "speed", 1));
    const from = Math.round(num(c.params, "from", 0));
    const to = Math.round(num(c.params, "to", 12480));
    const note = str(c.params, "note", "").trim();
    const replies = Math.round(num(c.params, "replies", 42));
    const reposts = Math.round(num(c.params, "reposts", 96));
    const likes = Math.round(num(c.params, "likes", 1280));
    const views = Math.round(num(c.params, "views", 48200));
    const repostDemo = c.params.repostDemo !== false;

    const clickAt = at(1.0);
    const reposted = repostDemo ? t >= clickAt : true;
    const rp = repostDemo ? clamp01((t - clickAt) / 0.38) : 1;
    const rpEase = ease("expo-out", rp);
    const press = repostDemo ? pressAmount(t, clickAt) : 0;

    // ---------------- Top row: repost badge + heading ----------------
    const hIn = reveal(t, at(0.03), 0.42);
    ctx.save();
    ctx.globalAlpha *= hIn;
    ctx.translate(0, (1 - hIn) * -12);
    const badgePulse = reposted && repostDemo ? Math.sin(clamp01((t - clickAt) / 0.5) * Math.PI) : 0;
    const badgeR = 34 + 4 * badgePulse;
    ctx.beginPath();
    ctx.arc(88, 84, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(accent, 0.2 + 0.25 * badgePulse);
    ctx.fill();
    drawRepost(ctx, 88, 84, 38, accent);
    drawText(ctx, heading || "Diposting ulang", 140, 72, { size: 31 * S, weight: 750, color: primary, baseline: "middle", maxWidth: 420 });
    drawText(ctx, `${username} · ${time}`, 140, 108, { size: 22 * S, weight: 500, color: reposted ? accent : muted, baseline: "middle", maxWidth: 420 });
    drawText(ctx, "X", 942, 84, { size: 30 * S, weight: 800, color: muted, align: "right", baseline: "middle" });
    ctx.restore();

    // ---------------- Post card ----------------
    const cardX = 56;
    const cardW = 888;
    const cardY = 156;
    const padX = 28;
    const headerH = 52;
    const textSize = 29 * S;
    const lineH = textSize * 1.36;
    const textW = cardW - padX * 2;
    const lines = text ? wrapLines(ctx, text, textW, textSize, 480).slice(0, 3) : [];
    const textH = lines.length * lineH;
    const textTop = cardY + padX + headerH + 14;
    const actionCy = textTop + textH + (photoImg ? 228 : 0) + 26;
    const iconSize = 34 * S;
    const cardH = actionCy + iconSize * 0.5 + padX - cardY;

    const cardIn = reveal(t, at(0.08), 0.46);
    ctx.save();
    ctx.globalAlpha *= cardIn;
    ctx.translate(0, (1 - cardIn) * 18);

    fillRR(ctx, cardX, cardY, cardW, cardH, 34, withAlpha(theme.surfaceSolid, 0.88));
    const borderBoost = repostDemo ? Math.sin(clamp01((t - clickAt) / 0.7) * Math.PI) : 0;
    const borderCol = reposted ? withAlpha(accent, 0.55 + 0.45 * borderBoost) : theme.border;
    strokeRR(ctx, cardX + 1, cardY + 1, cardW - 2, cardH - 2, 33, borderCol, Math.max(2, 2.6 + 1.6 * borderBoost));

    // Author row.
    const avR = 26;
    const avCx = cardX + padX + avR;
    const avCy = cardY + padX + avR;
    socialAvatar(ctx, avCx, avCy, avR, { img: avatarImg(sc), name, accent });
    const nameSize = 27 * S;
    const nameX = avCx + avR + 16;
    const nameW = drawText(ctx, name, nameX, avCy - 12, { size: nameSize, weight: 700, color: primary, baseline: "middle", maxWidth: 420 });
    if (verified) verifiedBadge(ctx, nameX + nameW + 16 * S, avCy - 12, 12 * S, accent);
    drawText(ctx, `@${username}`, nameX, avCy + 15, { size: 22 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 420 });
    drawGlyph(ctx, "more", cardX + cardW - padX, avCy, 38, muted, 4);

    // Post text.
    for (let i = 0; i < lines.length; i++) {
      drawText(ctx, lines[i], cardX + padX, textTop + i * lineH + lineH * 0.5, {
        size: textSize,
        weight: 480,
        color: primary,
        baseline: "middle",
        maxWidth: textW,
      });
    }

    // Optional attached photo.
    let cursorY = textTop + textH;
    if (photoImg) {
      cursorY += 16;
      const ph = 196;
      const pIn = pop(sc, at(0.22), 0.9, "lembut");
      ctx.save();
      ctx.globalAlpha *= clamp01(pIn * 2.2);
      const midX = cardX + cardW / 2;
      const midY = cursorY + ph / 2;
      ctx.translate(midX, midY);
      const ps = 0.94 + 0.06 * Math.min(1.03, pIn);
      ctx.scale(ps, ps);
      ctx.translate(-midX, -midY);
      drawRefPhoto(ctx, { ref: { src: photoRef, zoom: 1, panX: 0, panY: 0 }, img: photoImg }, cardX + padX, cursorY, cardW - padX * 2, ph, { radius: 22 });
      ctx.restore();
    }

    // Action row.
    const contentX = cardX + padX;
    const contentW = cardW - padX * 2;
    const colW = contentW / 4;
    const actionXs = [0, 1, 2, 3].map((i) => contentX + colW * i + 6 * S);
    const countSize = 23 * S;
    const rowIn = reveal(t, at(0.18), 0.42);
    ctx.save();
    ctx.globalAlpha *= rowIn;

    // Reply.
    drawReplyArrow(ctx, actionXs[0] + 16 * S, actionCy, iconSize, muted);
    drawText(ctx, formatCompact(replies), actionXs[0] + 42 * S, actionCy + 1, { size: countSize, weight: 550, color: muted, baseline: "middle", maxWidth: colW - 76 * S });

    // Repost (hero action).
    const repIconX = actionXs[1] + 16 * S;
    const repColor = reposted ? accent : muted;
    ctx.save();
    ctx.translate(repIconX, actionCy + 1);
    const spin = (1 - rpEase) * -Math.PI * 1.5;
    const repScale = 1 + 0.32 * Math.sin(rp * Math.PI) - 0.1 * press;
    ctx.rotate(spin);
    ctx.scale(repScale, repScale);
    drawRepost(ctx, 0, 0, iconSize, repColor);
    ctx.restore();
    const repCountShown = reposts + (reposted ? 1 : 0);
    drawText(ctx, formatCompact(repCountShown), actionXs[1] + 42 * S, actionCy + 1, {
      size: countSize,
      weight: reposted ? 700 : 550,
      color: repColor,
      baseline: "middle",
      maxWidth: colW - 76 * S,
    });

    // Like.
    const likeCx = actionXs[2] + 16 * S;
    const likePulse = reposted && repostDemo ? Math.sin(clamp01((t - clickAt - 0.14) / 0.45) * Math.PI) : 0;
    ctx.save();
    ctx.translate(likeCx, actionCy + 1);
    ctx.scale(1 + 0.18 * likePulse, 1 + 0.18 * likePulse);
    drawHeart(ctx, 0, 0, iconSize, { filled: likePulse > 0.25, stroke: likePulse > 0.25 ? "#f91880" : muted, color: "#f91880", lineWidth: 3 });
    ctx.restore();
    drawText(ctx, formatCompact(likes), actionXs[2] + 42 * S, actionCy + 1, { size: countSize, weight: 550, color: likePulse > 0.25 ? "#f91880" : muted, baseline: "middle", maxWidth: colW - 76 * S });

    // Views.
    drawBars(ctx, actionXs[3] + 16 * S, actionCy, 32 * S, muted);
    drawText(ctx, formatCompact(views), actionXs[3] + 42 * S, actionCy + 1, { size: countSize, weight: 550, color: muted, baseline: "middle", maxWidth: colW - 76 * S });
    ctx.restore();

    // Floating "+1" chip above the repost icon.
    if (repostDemo && t >= clickAt && t < clickAt + 0.9) {
      const q = clamp01((t - clickAt) / 0.9);
      const a = clamp01(q / 0.12) * (1 - clamp01((q - 0.55) / 0.45));
      const rise = ease("expo-out", q);
      const rise2 = ease("ease-out", q);
      const chipW = measureWidth(ctx, "+1", 24 * S, 800) + 30 * S;
      const chipH = 42 * S;
      const chipX = repIconX - 6 + rise2 * 26 * S;
      const chipY = actionCy - 34 * S - rise * 54 * S;
      ctx.save();
      ctx.globalAlpha *= a;
      fillRR(ctx, chipX, chipY, chipW, chipH, chipH / 2, accent);
      drawText(ctx, "+1", chipX + chipW / 2, chipY + chipH / 2 + 1, {
        size: 24 * S,
        weight: 800,
        color: inkOn(accent),
        align: "center",
        baseline: "middle",
      });
      ctx.restore();
    }
    ctx.restore();

    // ---------------- Hero rolling repost counter ----------------
    const heroTop = cardY + cardH + 38;
    const labelIn = reveal(t, at(0.28), 0.42);
    if (label) {
      drawText(ctx, label, cx, heroTop + 18, {
        size: 24 * S,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
        tracking: 3.4 * S,
        alpha: labelIn,
        maxWidth: 820,
      });
    }
    const remaining = Math.max(160, H - 24 - heroTop);
    const maxNum = Math.min(156 * S, remaining * 0.42);
    const numCy = heroTop + 34 + maxNum * 0.72;
    const lay = layoutGreenNumber(ctx, {
      cx,
      cy: numCy,
      maxW: 840,
      maxSize: maxNum,
      prefix,
      suffix,
      from,
      to,
      separator,
      weight: 800,
      auxScale: 0.46,
      gapScale: 0.07,
    });

    const countStart = repostDemo ? clickAt + 0.12 : 0.16;
    const dur = Math.max(0.5, Math.min(Math.max(0.4, avail - countStart - 0.32), 2.3 / speed));
    const rawP = clamp01((t - countStart) / dur);
    const value = counterValueAt(from, to, ease("ease-out", rawP));
    const numIn = reveal(t, at(0.24), 0.42);
    ctx.save();
    ctx.globalAlpha *= numIn;
    drawCounterNumber(ctx, {
      slots: lay.slots,
      value,
      cx: lay.numberCx,
      cy: numCy,
      size: lay.size,
      digitW: lay.digitW,
      sepW: lay.sepW,
      direction: to >= from ? 1 : -1,
      style: {
        color: primary,
        separatorColor: accent,
        weight: 800,
      },
    });
    const aux = lay.auxSize;
    if (prefix && lay.prefixW > 0) {
      drawText(ctx, prefix, lay.prefixX + lay.prefixW / 2, numCy + aux * 0.03, {
        size: aux,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
      });
    }
    if (suffix && lay.suffixW > 0) {
      drawText(ctx, suffix, lay.suffixX + lay.suffixW / 2, numCy + aux * 0.03, {
        size: aux,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
      });
    }
    ctx.restore();

    // Underline progress bar.
    const barY = numCy + lay.size * 0.68 + 10;
    if (showProgressBar) {
      const maxLineW = Math.min(lay.totalW * 0.5, 540);
      const barH = 10;
      fillRR(ctx, cx - maxLineW / 2, barY - barH / 2, maxLineW, barH, barH / 2, withAlpha(primary, 0.12));
      const lineP = ease("ease-out", rawP);
      if (lineP > 0.002) {
        fillRR(ctx, cx - maxLineW / 2, barY - barH / 2, Math.max(barH, maxLineW * lineP), barH, barH / 2, accent);
      }
    }

    // Note after completion.
    const completeAt = countStart + dur;
    if (note) {
      const np = ease("expo-out", clamp01((t - completeAt - 0.05) / 0.42));
      if (np > 0.002) {
        drawText(ctx, note, cx, barY + 44 + (1 - np) * 14, {
          size: 24 * S,
          weight: 600,
          color: muted,
          align: "center",
          baseline: "middle",
          alpha: np,
          maxWidth: 840,
        });
      }
    }

    if (repostDemo) {
      drawClickCursor(sc, repIconX + 8 * S, actionCy + 12 * S, clickAt, {
        from: [repIconX + 150 * S, actionCy + 120 * S],
        size: 58,
        tint: accent,
      });
    }
    closeScene(sc);
  },
});
