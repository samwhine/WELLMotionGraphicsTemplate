import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawParagraph, drawText, fillRR, linearGradient, roundRectPath, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, photosOf, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  clipCard,
  closeScene,
  drawClickCursor,
  drawHeart,
  drawRefPhoto,
  drawStrokeGlyph,
  igGradient,
  normalizeHandle,
  openScene,
  photoAt,
  pop,
  reveal,
  socialAvatar,
  timeScale,
  formatTimeCode,
} from "../../_shared/social-kit";

export const igStory: TemplateDef = defineTemplate({
  id: "ig-story",
  omitFields: ["color"],
  name: "Instagram stories",
  category: "social",
  categoryLabel: "Social",
  description: "Vertical story with progress bar, Ken Burns photo, text sticker, and send message button.",
  schema: [
    { key: "username", label: "Username", type: "text", group: "Content" },
    { key: "caption", label: "Story text", type: "textarea", group: "Content" },
    { key: "sticker", label: "Stickers (optional)", type: "text", group: "Content", placeholder: "Question and answer" },
    { key: "likeDemo", label: "The cursor presses the heart", type: "boolean", group: "Motion" },
    { key: "photos", label: "Photo story (1-4 slides)", type: "photos", group: "Content", maxPhotos: 4, minPhotos: 1 },
    { key: "showCaption", label: "Show the story text", type: "boolean", group: "Content" },
    { key: "showReply", label: "Show the reply field and heart", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#E1306C",
    username: "@nadia.motion",
    caption: "Behind the scenes of this week's new projects.",
    sticker: "Swipe up",
    likeDemo: true,
    showCaption: true,
    showReply: true,
    photos: [
      { src: "sample:7", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:8", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:9", zoom: 1, panX: 0, panY: 0 },
    ],
    duration: 6,
    enter: "fade",
    enterDur: 0.4,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.5625, { panel: false, maxW: 0.92, maxH: 0.94, radius: 48 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, spring } = sc;
    const ts = timeScale(avail, 4.6);
    const at = (sec: number) => sec * ts;
    const username = normalizeHandle(str(c.params, "username", "nadia.motion"));
    const caption = str(c.params, "caption", "");
    const sticker = str(c.params, "sticker", "").trim();
    const likeDemo = c.params.likeDemo !== false;
    const showCaption = bool(c.params, "showCaption", true);
    const showReply = bool(c.params, "showReply", true);

    const photoCount = Math.max(1, Math.min(4, photosOf(c.params).length || 1));
    const slideDur = avail / photoCount;
    const idx = clamp(Math.floor(t / Math.max(0.1, slideDur)), 0, photoCount - 1);
    const within = clamp01((t - idx * slideDur) / Math.max(0.1, slideDur));

    // Full-bleed photo with subtle Ken Burns zoom.
    clipCard(sc, 48);
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, 48);
    ctx.clip();
    const kb = 1.05 + 0.07 * ease("ease-out", within);
    if (idx > 0 && within < 0.22) {
      drawRefPhoto(ctx, photoAt(sc, idx - 1, idx), 0, 0, W, H, { zoomBoost: 1.12 });
      ctx.save();
      ctx.globalAlpha = clamp01(within / 0.22);
      drawRefPhoto(ctx, photoAt(sc, idx, idx + 1), 0, 0, W, H, { zoomBoost: kb });
      ctx.restore();
    } else {
      drawRefPhoto(ctx, photoAt(sc, idx, idx + 1), 0, 0, W, H, { zoomBoost: kb });
    }

    // Dark scrims top and bottom.
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 340, [
      [0, "rgba(4,6,12,0.72)"],
      [0.55, "rgba(4,6,12,0.3)"],
      [1, "rgba(4,6,12,0)"],
    ]);
    ctx.fillRect(0, 0, W, 340);
    ctx.fillStyle = linearGradient(ctx, 0, H - 760, 0, H, [
      [0, "rgba(4,6,12,0)"],
      [0.5, "rgba(4,6,12,0.62)"],
      [1, "rgba(4,6,12,0.94)"],
    ]);
    ctx.fillRect(0, H - 760, W, 760);

    // Progress bars.
    for (let i = 0; i < photoCount; i++) {
      const segW = (W - 72 - (photoCount - 1) * 10) / photoCount;
      const x = 36 + i * (segW + 10);
      fillRR(ctx, x, 42, segW, 7, 3.5, "rgba(255,255,255,0.3)");
      const fill = i < idx ? 1 : i === idx ? within : 0;
      if (fill > 0.002) fillRR(ctx, x, 42, Math.max(7, segW * fill), 7, 3.5, "rgba(255,255,255,0.96)");
    }

    // Header row.
    const hIn = reveal(t, at(0.04), 0.4);
    ctx.save();
    ctx.globalAlpha *= hIn;
    socialAvatar(ctx, 82, 122, 36, { img: avatarImg(sc), name: username, accent, ring: "rgba(255,255,255,0.85)", ringWidth: 3 });
    drawText(ctx, username, 136, 114, { size: 30 * S, weight: 650, color: "#ffffff", baseline: "middle", maxWidth: 520 });
    drawText(ctx, `${formatTimeCode(idx * 13 + 12)}`, 136, 146, { size: 21 * S, weight: 500, color: "rgba(255,255,255,0.72)", baseline: "middle", maxWidth: 200 });
    ctx.restore();
    // Close mark at top-right (clean line icon).
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(926, 102);
    ctx.lineTo(962, 138);
    ctx.moveTo(962, 102);
    ctx.lineTo(926, 138);
    ctx.stroke();
    ctx.restore();

    // Sticker pill.
    if (sticker) {
      const sp = pop(sc, at(0.34), 0.85, "memantul");
      if (sp > 0.002) {
        const sw = Math.min(W - 140, 420);
        const sh = 68;
        const sx = 56;
        const sy = 470;
        ctx.save();
        ctx.globalAlpha *= clamp01(sp * 2.2);
        ctx.translate(sx + sw / 2, sy + sh / 2);
        ctx.rotate((1 - ease("expo-out", clamp01(sp))) * -0.08 - 0.035);
        ctx.scale(0.72 + 0.28 * Math.min(1.08, sp), 0.72 + 0.28 * Math.min(1.08, sp));
        fillRR(ctx, -sw / 2, -sh / 2, sw, sh, sh / 2, accent);
        drawText(ctx, sticker, 0, 1, { size: 27 * S, weight: 700, color: "#ffffff", align: "center", baseline: "middle", maxWidth: sw - 60 });
        // Little pointer triangle.
        ctx.beginPath();
        ctx.moveTo(-14, sh / 2 - 2);
        ctx.lineTo(14, sh / 2 - 2);
        ctx.lineTo(0, sh / 2 + 20);
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.restore();
      }
    }

    // Caption block.
    const cIn = reveal(t, at(0.44), 0.45);
    if (showCaption && cIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= cIn;
      ctx.translate(0, (1 - cIn) * 22);
      const capSize = 50 * S;
      drawParagraph(ctx, caption, 56, H - 610, {
        size: capSize,
        weight: 700,
        color: "#ffffff",
        maxWidth: W - 112,
        lineHeight: capSize * 1.22,
        maxLines: 3,
      });
      // Accent underline flourish.
      const lp = ease("expo-out", clamp01((t - at(0.72)) / 0.45));
      if (lp > 0.001) fillRR(ctx, 56, H - 610 + capSize * 1.22 * 3 + 16, 120 * lp, 7, 3.5, accent);
      drawText(ctx, "Story · 6 hours ago", 56, H - 280, { size: 23 * S, weight: 500, color: "rgba(255,255,255,0.66)", baseline: "middle", maxWidth: 600 });
      ctx.restore();
    }

    // Bottom reply bar.
    const barIn = reveal(t, at(0.5), 0.45);
    if (showReply && barIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= barIn;
      const by = H - 140;
      const bw = 660;
      fillRR(ctx, 44, by, bw, 84, 42, "rgba(10,12,20,0.4)");
      strokeRR(ctx, 45, by + 1, bw - 2, 82, 41, "rgba(255,255,255,0.62)", 2.5);
      drawText(ctx, "Send message...", 84, by + 43, { size: 27 * S, weight: 500, color: "rgba(255,255,255,0.86)", baseline: "middle", maxWidth: bw - 80 });

      const clickAt = at(1.72);
      const liked = likeDemo && t >= clickAt;
      const likeP = likeDemo ? clamp01((t - clickAt) / 0.25) : 0;
      const hp = 1 + 0.28 * Math.sin(likeP * Math.PI);
      ctx.save();
      ctx.translate(808, by + 42);
      ctx.scale(hp, hp);
      drawHeart(ctx, 0, 2, 52, liked ? { filled: true, color: "#ff3040" } : { filled: false, stroke: "#ffffff", lineWidth: 5 });
      ctx.restore();
      drawStrokeGlyph(ctx, "send", 918, by + 42, 46, "#ffffff", 4.5);
      ctx.restore();
      if (likeDemo) drawClickCursor(sc, 808, by + 44, clickAt, { from: [1000, by + 180], size: 56, tint: accent });
    }

    // Slide index dots (subtle) at very bottom.
    for (let i = 0; i < photoCount; i++) {
      fillRR(ctx, W / 2 - (photoCount * 22 - 10) / 2 + i * 22, H - 38, i === idx ? 34 : 12, 9, 4.5, i === idx ? accent : "rgba(255,255,255,0.5)");
    }
    ctx.restore();
    ctx.restore();
    void primary;
    void igGradient;
    void spring;
    closeScene(sc);
  },
});
