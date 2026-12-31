import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillRR, linearGradient, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  clipCard,
  closeScene,
  drawHeart,
  drawRefPhoto,
  drawRepost,
  inkOn,
  openScene,
  photoAt,
  pop,
  reveal,
  socialAvatar,
  timeScale,
} from "../../_shared/social-kit";

export const igStoryShare: TemplateDef = defineTemplate({
  id: "ig-story-share",
  omitFields: ["color"],
  name: "Instagram story shares",
  category: "social",
  categoryLabel: "Social",
  description: "The Instagram story screen with photos, progress bar, creator header, and reshare stickers contains bouncing mentions.",
  schema: [
    { key: "avatar", label: "Creator avatar photo (optional)", type: "image", group: "Content" },
    { key: "username", label: "Creator username", type: "text", group: "Content" },
    { key: "time", label: "Time", type: "text", group: "Content", placeholder: "2 hours ago" },
    { key: "note", label: "Share sticker text", type: "textarea", group: "Content" },
    { key: "mention", label: "Mentions", type: "text", group: "Content", placeholder: "@you" },
    { key: "reply", label: "Reply placeholder", type: "text", group: "Content" },
    { key: "photos", label: "Photo story (1 photo)", type: "photos", group: "Content", maxPhotos: 1, minPhotos: 1 },
    { key: "showProgress", label: "Show the story progress bar", type: "boolean", group: "Style" },
    { key: "showReplyBar", label: "Show the reply field and heart", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#e1306c",
    avatar: "",
    username: "@andi.motion",
    time: "2 hours ago",
    note: "share your post to stories",
    mention: "@you",
    reply: "Send message...",
    showProgress: true,
    showReplyBar: true,
    photos: [{ src: "sample:3", zoom: 1, panX: 0, panY: 0 }],
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.12,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.5625, { panel: false, maxW: 0.92, maxH: 0.94, radius: 48 });
    const { ctx, W, H, fs: S, t, avail, accent } = sc;
    const ts = timeScale(avail, 3.2);
    const at = (sec: number) => sec * ts;

    const username = str(c.params, "username", "@andi.motion").trim() || "@andi.motion";
    const time = str(c.params, "time", "2 hours ago").trim();
    const note = str(c.params, "note", "").trim();
    const mention = str(c.params, "mention", "@you").trim() || "@you";
    const reply = str(c.params, "reply", "Send message...").trim();
    const showProgress = bool(c.params, "showProgress", true);
    const showReplyBar = bool(c.params, "showReplyBar", true);

    clipCard(sc, 48);
    // Story photo with a slow Ken Burns push.
    const kb = 1.04 + 0.09 * ease("ease-out", clamp01(t / Math.max(0.4, avail)));
    drawRefPhoto(ctx, photoAt(sc, 0, 3), 0, 0, W, H, { zoomBoost: kb });

    // Legibility gradients.
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 340, [
      [0, "rgba(6,8,14,0.62)"],
      [1, "rgba(6,8,14,0)"],
    ]);
    ctx.fillRect(0, 0, W, 340);
    ctx.fillStyle = linearGradient(ctx, 0, H - 520, 0, H, [
      [0, "rgba(6,8,14,0)"],
      [0.6, "rgba(6,8,14,0.48)"],
      [1, "rgba(6,8,14,0.86)"],
    ]);
    ctx.fillRect(0, H - 520, W, 520);

    // Progress bars.
    if (showProgress) {
      const bars = 3;
      const barTop = 34;
      const barH = 7;
      const gap = 8;
      const bw = (W - 56 - gap * (bars - 1)) / bars;
      for (let i = 0; i < bars; i++) {
        const bx = 28 + i * (bw + gap);
        fillRR(ctx, bx, barTop, bw, barH, barH / 2, "rgba(255,255,255,0.34)");
        const prog = i < bars - 1 ? 1 : clamp01(t / Math.max(0.4, avail));
        if (prog > 0.002) fillRR(ctx, bx, barTop, bw * prog, barH, barH / 2, "#ffffff");
      }
    }

    // Header: avatar + username + time + more.
    const hIn = reveal(t, at(0.04), 0.4);
    ctx.save();
    ctx.globalAlpha *= hIn;
    ctx.translate(0, (1 - hIn) * -12);
    socialAvatar(ctx, 84, 112, 34, {
      img: avatarImg(sc),
      name: username,
      accent,
      ring: "#ffffff",
      ringWidth: 3,
    });
    drawText(ctx, username, 134, 100, { size: 31 * S, weight: 750, color: "#ffffff", baseline: "middle", maxWidth: 600 });
    if (time) {
      drawText(ctx, time, 134, 134, { size: 22 * S, weight: 500, color: "rgba(255,255,255,0.78)", baseline: "middle", maxWidth: 500 });
    }
    drawGlyph(ctx, "more", 946, 112, 40, "#ffffff", 4.5);
    ctx.restore();

    // Center repost sticker.
    const stickerW = 720;
    const stickerH = 312;
    const sx = (W - stickerW) / 2;
    const sy = H * 0.5 - stickerH / 2;
    const sp = pop(sc, at(0.2), 0.8, "memantul");
    if (sp > 0.002) {
      const settle = ease("ease-out", clamp01((t - at(0.2)) / 0.55));
      const rot = (-2.4 + 2.4 * settle) * (Math.PI / 180);
      const sca = 0.58 + 0.42 * Math.min(1.08, sp);
      ctx.save();
      ctx.globalAlpha *= clamp01(sp * 2.4);
      ctx.translate(W / 2, sy + stickerH / 2);
      ctx.rotate(rot);
      ctx.scale(sca, sca);
      ctx.translate(-W / 2, -(sy + stickerH / 2));

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 20;
      fillRR(ctx, sx, sy, stickerW, stickerH, 42, "#ffffff");
      ctx.restore();
      fillRR(ctx, sx, sy, stickerW, stickerH, 42, "#ffffff");

      // Repost icon in accent circle.
      const icx = sx + 74;
      const icy = sy + 82;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(icx, icy, 36, 0, Math.PI * 2);
      ctx.fill();
      drawRepost(ctx, icx, icy, 36, inkOn(accent));

      // Note text.
      if (note) {
        drawParagraph(ctx, note, sx + 130, sy + 56, {
          size: 30 * S,
          weight: 650,
          color: "#12141a",
          maxWidth: stickerW - 130 - 48,
          lineHeight: 38 * S,
          maxLines: 2,
        });
      }

      // Mention pill.
      const mSize = 42 * S;
      const mTextW = measureWidth(ctx, mention, mSize, 800);
      const pillW = Math.min(stickerW - 88, mTextW + 68);
      const pillH = 82;
      const px = sx + 44;
      const py = sy + stickerH - pillH - 40;
      fillRR(ctx, px, py, pillW, pillH, pillH / 2, accent);
      drawText(ctx, mention, px + pillW / 2, py + pillH / 2 + mSize * 0.03, {
        size: mSize,
        weight: 800,
        color: inkOn(accent),
        align: "center",
        baseline: "middle",
        maxWidth: pillW - 36,
      });
      // Small meta on the right of the pill.
      drawText(ctx, "Lihat story", px + pillW + 20, py + pillH / 2, {
        size: 24 * S,
        weight: 600,
        color: withAlpha("#12141a", 0.55),
        baseline: "middle",
        maxWidth: sx + stickerW - 44 - (px + pillW + 20),
      });
      ctx.restore();
    }

    // Reply bar + heart.
    if (showReplyBar) {
      const rIn = reveal(t, at(0.46), 0.42);
      ctx.save();
      ctx.globalAlpha *= rIn;
      ctx.translate(0, (1 - rIn) * 20);
      const ry = H - 152;
      const rh = 78;
      const rw = W - 44 - 130;
      fillRR(ctx, 44, ry, rw, rh, rh / 2, "rgba(8,10,18,0.42)");
      strokeRR(ctx, 44 + 1, ry + 1, rw - 2, rh - 2, rh / 2 - 1, "rgba(255,255,255,0.55)", 2.5);
      drawText(ctx, reply, 84, ry + rh / 2 + 1, {
        size: 27 * S,
        weight: 500,
        color: "rgba(255,255,255,0.86)",
        baseline: "middle",
        maxWidth: rw - 70,
      });
      drawHeart(ctx, 942, ry + rh / 2, 46 * S, { filled: false, stroke: "#ffffff" });
      ctx.restore();
    }

    drawText(ctx, "Instagram", 34, H - 44, {
      size: 22 * S,
      weight: 650,
      color: "rgba(255,255,255,0.72)",
      baseline: "middle",
      tracking: 1.2,
    });
    closeScene(sc);
  },
});
