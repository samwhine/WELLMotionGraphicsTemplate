import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillCircle, fillRR, linearGradient, roundRectPath } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  closeScene,
  drawClickCursor,
  drawHeart,
  drawRefPhoto,
  drawStrokeGlyph,
  formatThousands,
  openScene,
  photoAt,
  readComments,
  socialAvatar,
  timeScale,
  verifiedBadge,
} from "../../_shared/social-kit";

const TIMES = ["2 j lalu", "5 j lalu", "1 h lalu"];

export const tiktokComment: TemplateDef = defineTemplate({
  id: "tiktok-comment",
  name: "TikTok Comments",
  category: "social",
  categoryLabel: "Social",
  description: "TikTok comment sheet above the video clip: avatar, comments, hover-click likes, and add a comment field.",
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
        { key: "text", label: "Fill in the comments", type: "textarea" },
        { key: "likes", label: "Number of likes", type: "number", min: 0, max: 999999, step: 1 },
        { key: "verified", label: "Verified", type: "boolean" },
      ],
      defaultItem: { user: "user.name", text: "So cool!", likes: 24, verified: false },
    },
    { key: "likeFirst", label: "The cursor likes the first comment", type: "boolean", group: "Motion" },
    { key: "inputPlaceholder", label: "Comment column text", type: "text", group: "Content" },
    { key: "baseCount", label: "Number of initial comments", type: "number", group: "Content", min: 0, max: 999999, step: 1 },
    { key: "showVideoHeader", label: "Show the video snippet in the header", type: "boolean", group: "Style" },
    { key: "showInput", label: "Show the add-comment field", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#FE2C55",
    comments: [
      { user: "dimas.pratama", text: "This transition is really smooth, the secret is using spring, right?", likes: 842, verified: false },
      { user: "sarah.kreatif", text: "The colors are pleasing to the eye, making you feel at home watching them again.", likes: 231, verified: true },
      { user: "bima.works", text: "Request the full version of the tutorial, bro.", likes: 96, verified: false },
      { user: "nadia.motion", text: "Auto save! The zoom part is the winner.", likes: 54, verified: true },
    ],
    likeFirst: true,
    inputPlaceholder: "Add a comment...",
    baseCount: 124,
    showVideoHeader: true,
    showInput: true,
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
    const sc = openScene(c, 0.5625);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.3);
    const at = (sec: number) => sec * ts;
    const comments = readComments(c.params).slice(0, 4);
    const likeFirst = c.params.likeFirst !== false;
    const placeholder = str(c.params, "inputPlaceholder", "Add a comment...");
    const totalCount = Math.max(0, Math.round(Number(c.params.baseCount) || 0)) + comments.length;
    const showVideoHeader = bool(c.params, "showVideoHeader", true);
    const showInput = bool(c.params, "showInput", true);
    const headerInk = showVideoHeader ? "#ffffff" : primary;

    // Video snippet header.
    if (showVideoHeader) {
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();
      drawRefPhoto(ctx, photoAt(sc, 0, 1), 0, 0, W, 360, {});
      ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 360, [
        [0, "rgba(4,6,12,0.78)"],
        [0.55, "rgba(4,6,12,0.42)"],
        [1, "rgba(4,6,12,0.9)"],
      ]);
      ctx.fillRect(0, 0, W, 360);
      ctx.restore();
    }

    drawStrokeGlyph(ctx, "arrow-left", 68, 82, 40, headerInk, 4.6);
    const title = `${formatThousands(totalCount)} comments`;
    drawText(ctx, title, W / 2, 84, { size: 33 * S, weight: 700, color: headerInk, align: "center", baseline: "middle", maxWidth: 520 });
    // Close (X)
    ctx.save();
    ctx.strokeStyle = headerInk;
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(924, 66);
    ctx.lineTo(956, 98);
    ctx.moveTo(956, 66);
    ctx.lineTo(924, 98);
    ctx.stroke();
    ctx.restore();
    // Bottom of header melts into the panel.
    if (showVideoHeader) {
      ctx.fillStyle = linearGradient(ctx, 0, 300, 0, 380, [
        [0, "rgba(0,0,0,0)"],
        [1, theme.surface.startsWith("rgba") ? "rgba(0,0,0,0)" : theme.surface],
      ]);
      ctx.fillRect(0, 300, W, 80);
    }

    // Comment rows.
    const clickAt = at(1.02);
    const likeP = likeFirst ? ease("expo-out", clamp01((t - clickAt) / 0.22)) : 0;
    const top = 392;
    const rowH = 266;

    for (let i = 0; i < comments.length; i++) {
      const item = comments[i];
      const p = ease("expo-out", clamp01((t - at(0.1 + i * 0.09)) / 0.42));
      if (p <= 0.002) continue;
      const y = top + i * rowH;
      const liked = likeFirst && i === 0 && t >= clickAt;
      const beat = i === 0 && likeP > 0 ? 1 + 0.28 * Math.sin(Math.min(1, likeP) * Math.PI) : 1;

      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(0, (1 - p) * 28);

      socialAvatar(ctx, 88, y + 48, 36, { name: item.user, accent });
      const user = item.user;
      const nw = drawText(ctx, user, 140, y + 30, { size: 24 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 420 });
      if (item.verified) verifiedBadge(ctx, 140 + nw + 20 * S, y + 30, 10.5 * S, "#20d5ec");
      const bodyH = drawParagraph(ctx, item.text, 140, y + 56, {
        size: 28 * S,
        weight: 450,
        color: primary,
        maxWidth: 590,
        lineHeight: 37 * S,
        maxLines: 2,
      });
      const metaY = y + 56 + bodyH + 24;
      drawText(ctx, TIMES[i % TIMES.length], 140, metaY, { size: 21 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 200 });
      drawText(ctx, "Reply", 140 + 132 * S, metaY, { size: 21 * S, weight: 650, color: muted, baseline: "middle", maxWidth: 140 });

      // Like column.
      const hx = 900;
      const hy = y + 58;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(beat, beat);
      if (liked) drawHeart(ctx, 0, 0, 44 * S, { filled: true, color: accent });
      else drawHeart(ctx, 0, 0, 44 * S, { filled: false, stroke: muted });
      ctx.restore();
      drawText(ctx, formatThousands(item.likes + (liked ? 1 : 0)), hx, hy + 42 * S, {
        size: 21 * S,
        weight: 600,
        color: liked ? accent : muted,
        align: "center",
        baseline: "middle",
        maxWidth: 140,
      });

      ctx.restore();
    }

    // Input bar.
    if (showInput) {
      const barIn = ease("expo-out", clamp01((t - at(0.42)) / 0.45));
      ctx.save();
      ctx.globalAlpha *= barIn;
      const barY = H - 186;
      fillRR(ctx, 44, barY, W - 88, 96, 48, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface2);
      socialAvatar(ctx, 102, barY + 48, 30, { img: avatarImg(sc, "avatar"), name: "You", accent });
      drawText(ctx, placeholder, 150, barY + 49, { size: 26 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 570 });
      const ex = 898;
      fillCircle(ctx, ex, barY + 48, 32, accent);
      drawGlyph(ctx, "send", ex, barY + 48, 30 * S, "#ffffff", 3.4);
      ctx.restore();
    }
    // Home indicator.
    fillRR(ctx, W / 2 - 120, H - 34, 240, 8, 4, "rgba(255,255,255,0.35)");

    if (likeFirst && comments.length > 0) {
      drawClickCursor(sc, 900, top + 64, clickAt, { from: [760, top + 250], size: 58, tint: accent });
    }
    closeScene(sc);
  },
});
