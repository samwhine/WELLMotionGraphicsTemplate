import { clamp01, ease, lerp, segment } from "../../../engine/easing";
import {
  drawAvatar,
  drawGlyph,
  drawPanel,
  drawText,
  fillCircle,
  fillRR,
  fontString,
  roundRectPath,
  strokeRR,
  withAlpha,
} from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { tsFormatInt, tsInk, tsRoundClip } from "../../_shared/textsocial-ui";

function measure(ctx: CanvasRenderingContext2D, text: string, size: number, weight: number): number {
  ctx.save();
  ctx.font = fontString(size, weight);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

export const followSubscribe: TemplateDef = defineTemplate({
  id: "follow-subscribe",
  name: "Follow / subscribe",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "Profile card with moving cursor, pressing the Follow button, then changes to Following and the count increases.",
  schema: [
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "name", label: "Name", type: "text", group: "Content", placeholder: "Name" },
    { key: "handle", label: "Username", type: "text", group: "Content", placeholder: "@username" },
    { key: "count", label: "Amount", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "countLabel", label: "Quantity label", type: "text", group: "Content", placeholder: "followers" },
    { key: "followLabel", label: "Home button text", type: "text", group: "Content", placeholder: "Follow" },
    { key: "followingLabel", label: "Button text after click", type: "text", group: "Content", placeholder: "Following" },
    { key: "initialFollowing", label: "Start from Following", type: "boolean", group: "Content" },
    { key: "verified", label: "Verified badge", type: "boolean", group: "Style" },
    { key: "avatarRing", label: "Avatar ring", type: "boolean", group: "Style" },
  ],
  defaults: {
    avatar: "",
    name: "Sinta Prameswari",
    handle: "@sintaprameswari",
    count: 128400,
    countLabel: "pengikut",
    followLabel: "Follow",
    followingLabel: "Following",
    initialFollowing: false,
    verified: true,
    avatarRing: true,
    duration: 5,
    enter: "slide-up",
    exit: "fade",
    enterDur: 0.5,
    exitDur: 0.35,
    delay: 0.12,
    spring: "lembut",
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
    const k = Math.max(0.45, Math.min(1.4, avail / 4.5));

    const name = str(c.params, "name", "Sinta Prameswari");
    const handle = str(c.params, "handle", "@sintaprameswari");
    const countBase = num(c.params, "count", 128400);
    const countLabel = str(c.params, "countLabel", "pengikut");
    const followLabel = str(c.params, "followLabel", "Follow");
    const followingLabel = str(c.params, "followingLabel", "Following");
    const startFollowing = bool(c.params, "initialFollowing", false);
    const endFollowing = !startFollowing;
    const verified = bool(c.params, "verified", true);
    const avatarRing = bool(c.params, "avatarRing", true);

    const horizontal = safe.w / safe.h >= 1.2;
    const pad = horizontal ? 40 * u : 44 * u;
    const avatarR = horizontal ? 72 * u : 86 * u;
    const btnH = horizontal ? 78 * u : 84 * u;
    const nameSize = (horizontal ? 38 : 40) * u * fs;
    const handleSize = 24 * u * fs;
    const countNumSize = (horizontal ? 34 : 38) * u * fs;
    const countLabelSize = (horizontal ? 23 : 24) * u * fs;
    const nameH = nameSize * 1.2;
    const handleH = handleSize * 1.32;
    const countH = countNumSize * 1.32;

    let cardW: number;
    let cardH: number;
    let btnW: number;
    let textX: number;
    let textW: number;
    let textAlign: CanvasTextAlign;
    let nameMid: number;
    let handleMid: number;
    let countMid: number;
    let avatarCx: number;
    let avatarCy: number;
    let btnX: number;
    let btnY: number;

    if (horizontal) {
      cardW = Math.min(safe.w * 0.88, 980 * u);
      cardH = Math.min(safe.h * 0.9, 256 * u);
      btnW = Math.min(232 * u, cardW * 0.3);
      const cardX = safe.x + (safe.w - cardW) / 2;
      const cardY = safe.y + (safe.h - cardH) / 2;
      avatarCx = cardX + pad + avatarR;
      avatarCy = cardY + cardH / 2;
      btnX = cardX + cardW - pad - btnW;
      btnY = cardY + (cardH - btnH) / 2;
      textX = avatarCx + avatarR + 30 * u;
      textW = Math.max(80 * u, btnX - 28 * u - textX);
      textAlign = "left";
      const blockH = nameH + 2 * u + handleH + 12 * u + countH;
      const top = cardY + (cardH - blockH) / 2;
      nameMid = top + nameH / 2;
      handleMid = top + nameH + 2 * u + handleH / 2;
      countMid = top + nameH + 2 * u + handleH + 12 * u + countH / 2;
    } else {
      cardW = Math.min(safe.w * 0.86, 620 * u);
      btnW = cardW - pad * 2;
      cardH = pad + avatarR * 2 + 28 * u + nameH + 4 * u + handleH + 24 * u + countH + 34 * u + btnH + pad;
      const cardX = safe.x + (safe.w - cardW) / 2;
      const cardY = safe.y + (safe.h - cardH) / 2;
      avatarCx = cardX + cardW / 2;
      avatarCy = cardY + pad + avatarR;
      btnX = cardX + pad;
      btnY = cardY + cardH - pad - btnH;
      textX = cardX + cardW / 2;
      textW = cardW - pad * 2;
      textAlign = "center";
      const top = cardY + pad + avatarR * 2 + 28 * u;
      nameMid = top + nameH / 2;
      handleMid = top + nameH + 4 * u + handleH / 2;
      countMid = top + nameH + 4 * u + handleH + 24 * u + countH / 2;
    }
    const cardX = safe.x + (safe.w - cardW) / 2;
    const cardY = safe.y + (safe.h - cardH) / 2;

    const pop = (at: number): number => clamp01(springProgress(local, at * k, springPreset, 0.8));
    const fade = (at: number): number => clamp01(ease("expo-out", segment(local, at * k, (at + 0.35) * k)));

    // Card panel.
    drawPanel(ctx, cardX, cardY, cardW, cardH, theme, {
      radius: 40 * u,
      shadow: true,
      border: true,
      tone: theme.isGlass ? "glass" : "surface",
    });

    // Avatar.
    const avP = pop(0.04);
    if (avP > 0) {
      ctx.save();
      ctx.globalAlpha *= clamp01(avP * 2.4);
      const s = 0.7 + 0.3 * avP;
      ctx.translate(avatarCx, avatarCy);
      ctx.scale(s, s);
      ctx.translate(-avatarCx, -avatarCy);
      drawAvatar(ctx, avatarCx, avatarCy, avatarR, {
        asset: assets.getImage(str(c.params, "avatar", "")),
        initials: name || "A",
        accent,
        ring: avatarRing ? withAlpha(accent, 0.9) : undefined,
        ringWidth: avatarRing ? 3.5 * u : 0,
      });
      ctx.restore();
    }

    // Name, handle.
    const pName = fade(0.1);
    if (pName > 0) {
      const badgeR = nameSize * 0.3;
      const nameMax = Math.max(40 * u, textW - (verified ? badgeR * 2.7 : 0));
      const nameW = Math.min(nameMax, measure(ctx, name, nameSize, 700));
      ctx.save();
      ctx.globalAlpha *= pName;
      drawText(ctx, name, textX, nameMid + (1 - pName) * 12 * u, {
        size: nameSize,
        weight: 700,
        color: primary,
        align: textAlign,
        baseline: "middle",
        maxWidth: nameMax,
      });
      if (verified) {
        const bx = textAlign === "center" ? textX + nameW / 2 + badgeR * 1.35 : textX + nameW + badgeR * 1.35;
        const by = nameMid + (1 - pName) * 12 * u + 1;
        ctx.save();
        ctx.globalAlpha *= pName;
        fillCircle(ctx, bx, by, badgeR, accent);
        drawGlyph(ctx, "check", bx, by, badgeR * 1.15, tsInk(accent), 2.6 * u);
        ctx.restore();
      }
      ctx.restore();
    }
    const pHandle = fade(0.14);
    if (pHandle > 0) {
      ctx.save();
      ctx.globalAlpha *= pHandle;
      drawText(ctx, handle, textX, handleMid + (1 - pHandle) * 10 * u, {
        size: handleSize,
        weight: 450,
        color: muted,
        align: textAlign,
        baseline: "middle",
        maxWidth: textW,
      });
      ctx.restore();
    }

    // Click timeline.
    const moveStart = 0.75 * k;
    const arriveAt = 1.45 * k;
    const clickAt = 1.5 * k;
    const toggleDur = 0.3 * k;
    const q = ease("ease-out", segment(local, clickAt, clickAt + toggleDur));
    const newFollows = q >= 0.5 ? endFollowing : startFollowing;

    // Following count with a small bump on change.
    const countP = ease("expo-out", segment(local, clickAt + 0.04 * k, clickAt + 0.55 * k));
    const delta = endFollowing ? 1 : -1;
    const countValue = countBase + delta * countP;
    const countText = tsFormatInt(countValue, true);
    const labelW = measure(ctx, countLabel, countLabelSize, 500);
    const pCount = fade(0.18);
    if (pCount > 0) {
      ctx.save();
      ctx.globalAlpha *= pCount;
      const bump = 1 + 0.07 * Math.sin(Math.PI * clamp01(countP));
      const numW = measure(ctx, countText, countNumSize, 700);
      let numX: number;
      let labelX: number;
      let numMaxW: number;
      if (horizontal) {
        numX = textX;
        const drawnW = Math.min(numW, textW * 0.6);
        labelX = textX + drawnW + 8 * u;
        numMaxW = textW * 0.6;
      } else {
        const gap = 8 * u;
        const total = numW + gap + labelW;
        const startX = textX - Math.min(total, textW) / 2;
        numX = startX;
        labelX = startX + numW + gap;
        numMaxW = numW + 2;
      }
      ctx.save();
      ctx.translate(numX + Math.min(numW, numMaxW) / 2, countMid);
      ctx.scale(bump, bump);
      ctx.translate(-(numX + Math.min(numW, numMaxW) / 2), -countMid);
      drawText(ctx, countText, numX, countMid + (1 - pCount) * 10 * u, {
        size: countNumSize,
        weight: 700,
        color: primary,
        align: "left",
        baseline: "middle",
        maxWidth: numMaxW,
      });
      ctx.restore();
      drawText(ctx, countLabel, labelX, countMid + 2 * u + (1 - pCount) * 10 * u, {
        size: countLabelSize,
        weight: 500,
        color: muted,
        align: "left",
        baseline: "middle",
        maxWidth: Math.max(40 * u, horizontal ? textW - (labelX - textX) : 200 * u),
      });
      ctx.restore();
    }

    // Button.
    const btnP = pop(0.2);
    const btnCx = btnX + btnW / 2;
    const btnCy = btnY + btnH / 2;
    const pressP = segment(local, clickAt, clickAt + 0.26 * k);
    const press = Math.sin(Math.PI * pressP);
    const btnScale = (0.7 + 0.3 * btnP) * (1 - 0.05 * press);
    const btnRadius = btnH / 2;
    if (btnP > 0) {
      ctx.save();
      ctx.globalAlpha *= clamp01(btnP * 2.4);
      ctx.translate(btnCx, btnCy);
      ctx.scale(btnScale, btnScale);
      ctx.translate(-btnW / 2, -btnH / 2);

      const drawState = (follows: boolean, alpha: number, label: string, yOff: number): void => {
        if (alpha <= 0.001) return;
        ctx.save();
        ctx.globalAlpha *= alpha;
        tsRoundClip(ctx, 0, 0, btnW, btnH, btnRadius);
        if (follows) {
          const fill = theme.isGlass ? "rgba(255,255,255,0.16)" : theme.mode === "light" ? "#ececf1" : theme.surface2;
          fillRR(ctx, 0, 0, btnW, btnH, btnRadius, withAlpha(fill, 1));
          ctx.restore();
          ctx.save();
          ctx.globalAlpha *= alpha;
          tsRoundClip(ctx, 0, 0, btnW, btnH, btnRadius);
          strokeRR(ctx, 1 * u, 1 * u, btnW - 2 * u, btnH - 2 * u, btnRadius, theme.border, 1.5 * u);
          const labSize = 27 * u * fs;
          const checkSize = 24 * u;
          const gap = 8 * u;
          const labelW2 = Math.min(btnW - 56 * u, measure(ctx, label, labSize, 650));
          const total = checkSize + gap + labelW2;
          const sx = btnW / 2 - total / 2;
          const midY = btnH / 2 + yOff;
          drawGlyph(ctx, "check", sx + checkSize / 2, midY, checkSize, accent, 2.8 * u);
          drawText(ctx, label, sx + checkSize + gap, midY, {
            size: labSize,
            weight: 650,
            color: primary,
            align: "left",
            baseline: "middle",
            maxWidth: btnW - 56 * u,
          });
        } else {
          fillRR(ctx, 0, 0, btnW, btnH, btnRadius, accent);
          ctx.restore();
          ctx.save();
          ctx.globalAlpha *= alpha;
          tsRoundClip(ctx, 0, 0, btnW, btnH, btnRadius);
          const gloss = ctx.createLinearGradient(0, 0, 0, btnH);
          gloss.addColorStop(0, "rgba(255,255,255,0.22)");
          gloss.addColorStop(0.55, "rgba(255,255,255,0)");
          ctx.fillStyle = gloss;
          ctx.fillRect(0, 0, btnW, btnH);
          const labSize = 27 * u * fs;
          drawText(ctx, label, btnW / 2, btnH / 2 + yOff, {
            size: labSize,
            weight: 700,
            color: tsInk(accent),
            align: "center",
            baseline: "middle",
            maxWidth: btnW - 40 * u,
          });
        }
        ctx.restore();
      };

      const oldFollows = startFollowing;
      const oldLabel = oldFollows ? followingLabel : followLabel;
      const newLabel = endFollowing ? followingLabel : followLabel;
      if (q < 1) drawState(oldFollows, 1 - q, oldLabel, -14 * u * q);
      if (q > 0) drawState(endFollowing, q, newLabel, 14 * u * (1 - q));
      ctx.restore();
    }

    // Cursor position.
    const clickX = btnCx + btnW * 0.06;
    const clickY = btnCy + 4 * u;
    const startX = Math.min(safe.x + safe.w - 30 * u, btnCx + btnW * 0.45 + 60 * u);
    const startY = Math.min(safe.y + safe.h - 24 * u, btnCy + btnH * 0.5 + 130 * u);
    const moveP = ease("ease-in-out", segment(local, moveStart, arriveAt));
    const curTipX = lerp(startX, clickX, moveP) + Math.sin(Math.PI * moveP) * 26 * u;
    const curTipY = lerp(startY, clickY, moveP) + Math.sin(Math.PI * moveP) * 14 * u;
    const curA = fade(0.55);

    // Click ripples on the button.
    for (let i = 0; i < 2; i++) {
      const rs = clickAt + i * 0.09 * k;
      const rp = segment(local, rs, rs + 0.5 * k);
      if (rp <= 0 || rp >= 1) continue;
      const rr = lerp(10 * u, 54 * u, ease("expo-out", rp));
      ctx.save();
      ctx.globalAlpha *= (1 - rp) * 0.65;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(clickX, clickY, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Cursor.
    if (curA > 0.01) {
      const cursorSize = 56 * u;
      const half = cursorSize / 2;
      const curScale = 1 - 0.16 * press;
      ctx.save();
      ctx.globalAlpha *= curA;
      ctx.translate(curTipX, curTipY);
      ctx.scale(curScale, curScale);
      const gx = half * 0.35;
      const gy = half * 0.75;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 12 * u;
      ctx.shadowOffsetY = 5 * u;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(gx, gy, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawGlyph(ctx, "cursor", gx, gy, cursorSize, "#ffffff", 2.2 * u);
      ctx.restore();
      void newFollows;
    }
  },
});
