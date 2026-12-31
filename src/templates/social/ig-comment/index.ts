import { clamp01, ease } from "../../../engine/easing";
import { drawParagraph, drawText, fillCircle, fillRR, measureWidth, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  brandBadge,
  closeScene,
  drawClickCursor,
  drawHeart,
  formatThousands,
  openScene,
  photoAt,
  pop,
  readComments,
  reveal,
  socialAvatar,
  timeScale,
  tonePanel,
  verifiedBadge,
} from "../../_shared/social-kit";

const TIMES = ["2 j", "5 j", "1 h"];

export const igComment: TemplateDef = defineTemplate({
  id: "ig-comment",
  name: "Instagram Comments",
  category: "social",
  categoryLabel: "Social",
  description: "Instagram comments section with avatars, blue ticks, hover-click likes and reply fields.",
  schema: [
    {
      key: "comments",
      label: "List of comments",
      type: "list",
      group: "Content",
      minItems: 1,
      maxItems: 4,
      itemLabelKey: "user",
      itemFields: [
        { key: "user", label: "Username", type: "text", placeholder: "user.name" },
        { key: "text", label: "Fill in the comments", type: "textarea", placeholder: "Comments..." },
        { key: "likes", label: "Number of likes", type: "number", min: 0, max: 999999, step: 1 },
        { key: "verified", label: "Verified", type: "boolean" },
      ],
      defaultItem: { user: "user.name", text: "So cool!", likes: 12, verified: false },
    },
    { key: "likeFirst", label: "The cursor likes the first comment", type: "boolean", group: "Motion" },
    { key: "inputPlaceholder", label: "Reply column text", type: "text", group: "Content" },
    { key: "showReplyBar", label: "Show the reply field at the bottom", type: "boolean", group: "Content" },
    { key: "showLikeCount", label: "Show the like count", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#E1306C",
    comments: [
      { user: "dimas.pratama", text: "The transition is really smooth, curious how to make it?", likes: 42, verified: false },
      { user: "sarah.kreatif", text: "The color is nice to look at, I immediately want to try the dark preset!", likes: 18, verified: true },
      { user: "bima.works", text: "Can I ask for the long version of the tutorial?", likes: 7, verified: false },
    ],
    likeFirst: true,
    inputPlaceholder: "Add a comment...",
    showReplyBar: true,
    showLikeCount: true,
    duration: 5,
    enter: "slide-up",
    enterDur: 0.5,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.86);
    const { ctx, W, fs: S, t, avail, accent, primary, muted } = sc;
    const ts = timeScale(avail, 2.9);
    const at = (sec: number) => sec * ts;
    const comments = readComments(c.params).slice(0, 4);
    const likeFirst = c.params.likeFirst !== false;
    const placeholder = str(c.params, "inputPlaceholder", "Add a comment...");
    const showReplyBar = bool(c.params, "showReplyBar", true);
    const showLikeCount = bool(c.params, "showLikeCount", true);

    // Header.
    brandBadge(sc, "instagram", 78, 82, 24);
    drawText(ctx, "Comments", W / 2, 83, { size: 34 * S, weight: 700, color: primary, align: "center", baseline: "middle", maxWidth: 500 });
    drawText(ctx, `${formatThousands(128 + (likeFirst ? 1 : 0))}`, 934, 83, { size: 24 * S, weight: 600, color: muted, align: "right", baseline: "middle", maxWidth: 120 });
    fillRR(ctx, 48, 126, 904, 2, 1, sc.theme.border);

    const clickAt = at(0.95);
    const liked = (i: number) => likeFirst && i === 0 && t >= clickAt;
    const likeP = likeFirst ? ease("expo-out", clamp01((t - clickAt) / 0.24)) : 0;

    const top = 162;
    const rowH = 206;
    for (let i = 0; i < comments.length; i++) {
      const item = comments[i];
      const p = reveal(t, at(0.1 + i * 0.09), 0.42);
      if (p <= 0.002) continue;
      const y = top + i * rowH;
      const isLiked = liked(i);
      const popScale = i === 0 && likeP > 0 ? 1 + 0.24 * Math.sin(Math.min(1, likeP) * Math.PI) : 1;

      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate((1 - p) * 26, 0);
      socialAvatar(ctx, 88, y + 42, 36, { name: item.user, accent, ring: sc.light ? "#ffffff" : "#1c1c1f", ringWidth: 3 });
      const nw = drawText(ctx, item.user, 140, y + 26, { size: 24 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 430 });
      if (item.verified) verifiedBadge(ctx, 140 + nw + 18 * S, y + 26, 11 * S, "#1d9bf0");
      drawText(ctx, TIMES[i % TIMES.length], 140, y + 58, { size: 20 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 200 });

      const lines = wrapLines(ctx, item.text, 660, 27 * S, 450).slice(0, 2);
      const bodyH = drawParagraph(ctx, item.text, 140, y + 86, {
        size: 27 * S,
        weight: 450,
        color: primary,
        maxWidth: 660,
        lineHeight: 36 * S,
        maxLines: 2,
      });
      void lines;

      drawText(ctx, "Reply", 140 + 4, y + 86 + bodyH + 16, { size: 22 * S, weight: 600, color: muted, baseline: "middle", maxWidth: 160 });

      // Like column: heart + count.
      const hx = 906;
      const hy = y + 44;
      const count = item.likes + (isLiked ? 1 : 0);
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(popScale, popScale);
      drawHeart(ctx, 0, 2 * S, 36 * S, isLiked ? { filled: true, color: "#ff3040" } : { filled: false, stroke: primary });
      ctx.restore();
      if (showLikeCount) drawText(ctx, formatThousands(count), hx, hy + 42 * S, { size: 20 * S, weight: 600, color: isLiked ? "#ff3040" : muted, align: "center", baseline: "middle", maxWidth: 120 });

      // Separator.
      if (i < comments.length - 1) fillRR(ctx, 140, y + rowH - 34, 770, 1.5, 1, sc.theme.border);
      ctx.restore();
    }

    // Bottom reply bar.
    const barIn = reveal(t, at(0.42), 0.45);
    if (showReplyBar && barIn > 0.002) {
      const barY = 1004;
      tonePanel(sc, 48, barY, 904, 96, 48);
      socialAvatar(ctx, 104, barY + 48, 30, { name: "you", accent });
      drawText(ctx, placeholder, 150, barY + 49, { size: 25 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 580 });
      fillCircle(ctx, 896, barY + 48, 34, accent);
      // paper-plane style arrow
      ctx.save();
      ctx.translate(896, barY + 48);
      ctx.rotate(-0.62);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(15, 0);
      ctx.lineTo(7, -10);
      ctx.lineTo(15, 0);
      ctx.lineTo(7, 10);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(15, 0);
      ctx.moveTo(7, -10);
      ctx.lineTo(15, 0);
      ctx.lineTo(7, 10);
      ctx.stroke();
      ctx.restore();
    }

    if (likeFirst) drawClickCursor(sc, 906, top + 44 + 4, clickAt, { from: [790, 330], size: 58, tint: "#ff3040" });
    void pop;
    void measureWidth;
    void photoAt;
    void ease;
    closeScene(sc);
  },
});
