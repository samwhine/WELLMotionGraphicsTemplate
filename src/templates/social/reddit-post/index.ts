import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  brandBadge,
  closeScene,
  drawBars,
  drawClickCursor,
  drawRefPhoto,
  drawStrokeGlyph,
  formatCompact,
  formatThousands,
  openScene,
  photoAt,
  pop,
  pressAmount,
  reveal,
  timeScale,
} from "../../_shared/social-kit";

export const redditPost: TemplateDef = defineTemplate({
  id: "reddit-post",
  name: "Reddit post",
  category: "social",
  categoryLabel: "Social",
  description: "Reddit post with subreddit, title, photo, and vote action bar that lights up orange when the up arrow is clicked.",
  schema: [
    { key: "subreddit", label: "Subreddits", type: "text", group: "Content", placeholder: "r/motiondesign" },
    { key: "author", label: "Author", type: "text", group: "Content", placeholder: "u/name" },
    { key: "time", label: "Posting time", type: "text", group: "Content", placeholder: "3 hours ago" },
    { key: "flair", label: "Flair (optional)", type: "text", group: "Content", placeholder: "Tutorials" },
    { key: "title", label: "Post title", type: "textarea", group: "Content" },
    { key: "photo", label: "Post photo", type: "image", group: "Content" },
    { key: "upvotes", label: "Number of upvotes", type: "number", group: "Content", min: 0, max: 9999999, step: 1 },
    { key: "comments", label: "Number of comments", type: "number", group: "Content", min: 0, max: 9999999, step: 1 },
    { key: "clickUpvote", label: "The cursor presses upvote", type: "boolean", group: "Motion" },
    { key: "joinLabel", label: "Join button text", type: "text", group: "Content" },
    { key: "showPhoto", label: "Show post photo", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#FF4500",
    subreddit: "r/motiondesign",
    author: "u/nadia.motion",
    time: "3 hours ago",
    flair: "Tutorial",
    title: "Finally, the automatic transition system for 20 templates at once is complete",
    photo: "",
    upvotes: 1280,
    comments: 164,
    clickUpvote: true,
    joinLabel: "Join",
    showPhoto: true,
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
    const sc = openScene(c, 1.0, { radius: 40 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.1);
    const at = (sec: number) => sec * ts;

    const subreddit = str(c.params, "subreddit", "r/motiondesign");
    const author = str(c.params, "author", "u/name");
    const time = str(c.params, "time", "3 hours ago");
    const flair = str(c.params, "flair", "").trim();
    const title = str(c.params, "title", "");
    const upvotes = num(c.params, "upvotes", 1280);
    const comments = num(c.params, "comments", 164);
    const clickUpvote = c.params.clickUpvote !== false;
    const joinLabel = str(c.params, "joinLabel", "Join").trim() || "Join";
    const showPhoto = bool(c.params, "showPhoto", true);

    // Header row.
    const hIn = reveal(t, at(0.04), 0.42);
    ctx.save();
    ctx.globalAlpha *= hIn;
    brandBadge(sc, "reddit", 80, 74, 23);
    const subW = drawText(ctx, subreddit, 116, 73, { size: 27 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 320 });
    const metaX = 116 + Math.min(subW, 320) + 12 * S;
    drawText(ctx, `·  ${author}  ·  ${time}`, metaX, 74, { size: 22 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 946 - metaX - 170 });
    // Join button.
    const joinW = Math.min(220, Math.max(130, measureWidth(ctx, joinLabel, 23 * S, 700) + 46 * S));
    fillRR(ctx, 952 - joinW, 46, joinW, 56, 28, accent);
    drawText(ctx, joinLabel, 952 - joinW / 2, 75, { size: 23 * S, weight: 700, color: "#ffffff", align: "center", baseline: "middle", maxWidth: joinW - 24 });
    ctx.restore();
    fillRR(ctx, 48, 124, W - 96, 2, 1, theme.border);

    // Flair.
    let titleTop = 152;
    if (flair) {
      const fIn = reveal(t, at(0.12), 0.4);
      if (fIn > 0.002) {
        const fw = Math.min(320, measureWidth(ctx, flair, 22 * S, 700) + 42 * S);
        ctx.save();
        ctx.globalAlpha *= fIn;
        ctx.translate((1 - fIn) * -18, 0);
        fillRR(ctx, 52, 146, fw, 44, 22, withAlpha(accent, 0.2));
        drawText(ctx, flair, 52 + fw / 2, 169, { size: 22 * S, weight: 700, color: accent, align: "center", baseline: "middle", maxWidth: fw - 30 });
        ctx.restore();
      }
      titleTop = 212;
    }

    // Title.
    const tIn = reveal(t, at(0.16), 0.46);
    const titleSize = 40 * S;
    const titleLh = 51 * S;
    let titleH = titleLh * 2;
    if (tIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= tIn;
      ctx.translate(0, (1 - tIn) * 20);
      titleH = drawParagraph(ctx, title, 52, titleTop, {
        size: titleSize,
        weight: 700,
        color: primary,
        maxWidth: 896,
        lineHeight: titleLh,
        maxLines: 3,
      });
      ctx.restore();
    } else {
      titleH = titleLh * Math.max(1, Math.min(3, Math.ceil(title.length / 42)));
    }

    // Photo.
    const photoY = titleTop + titleH + 24;
    const photoH = showPhoto ? 468 : 0;
    const pIn = pop(sc, at(0.28), 0.9, "lembut");
    if (showPhoto && pIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(pIn * 2.4);
      const cx = W / 2;
      const cy = photoY + photoH / 2;
      ctx.translate(cx, cy);
      const s = 0.9 + 0.1 * Math.min(1.03, pIn);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
      const kb = 1.04 + 0.05 * ease("ease-out", clamp01(t / Math.max(0.4, avail)));
      drawRefPhoto(ctx, photoAt(sc, 0, 4), 52, photoY, 896, photoH, { radius: 26, zoomBoost: kb });
      ctx.restore();
    }

    // Action bar.
    const ay = photoY + photoH + 62;
    const voteAt = at(1.08);
    const voted = clickUpvote && t >= voteAt;
    const voteP = clickUpvote ? ease("expo-out", clamp01((t - voteAt) / 0.22)) : 0;
    const press = pressAmount(t, voteAt);
    const score = upvotes + (voted ? 1 : 0);
    const scoreText = formatCompact(score);
    const aIn = reveal(t, at(0.42), 0.42);

    ctx.save();
    ctx.globalAlpha *= aIn;
    // Vote pill.
    const scoreW = measureWidth(ctx, scoreText, 25 * S, 700);
    const pw = Math.max(158, 64 + scoreW + 44);
    const ph = 62;
    const py = ay - ph / 2;
    const px = 52;
    ctx.save();
    if (voted) {
      fillRR(ctx, px, py, pw, ph, 31, withAlpha(accent, 0.18));
      strokeRR(ctx, px + 1, py + 1, pw - 2, ph - 2, 30, withAlpha(accent, 0.5), 2);
    } else {
      fillRR(ctx, px, py, pw, ph, 31, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface2);
    }
    ctx.restore();
    // Up arrow.
    ctx.save();
    ctx.translate(px + 35, ay);
    const us = 1 + 0.16 * Math.sin(Math.min(1, voteP) * Math.PI) - 0.08 * press;
    ctx.scale(us, us);
    drawVoteArrow(ctx, 0, 0, 24, voted ? accent : primary, true, voted);
    ctx.restore();
    drawText(ctx, scoreText, px + 56, ay + 1, { size: 25 * S, weight: 700, color: voted ? accent : primary, baseline: "middle", maxWidth: scoreW + 24 });
    // Down arrow.
    const downX = px + pw - 34;
    drawVoteArrow(ctx, downX, ay, 24, muted, false, false);

    // Comment pill.
    const cText = formatCompact(comments);
    const cw = 64 + measureWidth(ctx, cText, 25 * S, 650);
    const cpx = px + pw + 14;
    fillRR(ctx, cpx, py, cw, ph, 31, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface2);
    drawGlyph(ctx, "comment", cpx + 34, ay, 32 * S, primary, 3.6);
    drawText(ctx, cText, cpx + 58, ay + 1, { size: 25 * S, weight: 650, color: primary, baseline: "middle", maxWidth: cw - 64 });

    // Share pill.
    const sLabel = "Share";
    const sw = 64 + measureWidth(ctx, sLabel, 25 * S, 650);
    const spx = cpx + cw + 14;
    fillRR(ctx, spx, py, sw, ph, 31, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface2);
    drawGlyph(ctx, "share", spx + 34, ay, 30 * S, primary, 3.6);
    drawText(ctx, sLabel, spx + 58, ay + 1, { size: 25 * S, weight: 650, color: primary, baseline: "middle", maxWidth: sw - 64 });

    // Save + view stats at the far right.
    drawStrokeGlyph(ctx, "bookmark", 900, ay, 36, muted, 3.6);
    drawBars(ctx, 950, ay, 30 * S, muted);
    ctx.restore();

    // Footer.
    const fIn = reveal(t, at(0.5), 0.42);
    const footerY = Math.min(H - 44, ay + 78);
    ctx.save();
    ctx.globalAlpha *= fIn;
    fillRR(ctx, 52, footerY - 44, W - 104, 1.5, 1, theme.border);
    drawText(ctx, `View all ${formatThousands(comments)} comments`, 52, footerY, { size: 24 * S, weight: 650, color: muted, baseline: "middle", maxWidth: 620 });
    drawText(ctx, `${formatCompact(score)} upvote`, 948, footerY, { size: 23 * S, weight: 550, color: muted, align: "right", baseline: "middle", maxWidth: 260 });
    ctx.restore();

    if (clickUpvote) drawClickCursor(sc, px + 40, ay + 8, voteAt, { from: [px + 220, ay + 150], size: 60, tint: accent });
    closeScene(sc);
  },
});

function drawVoteArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, up: boolean, filled: boolean): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (!up) ctx.scale(1, -1);
  const s = size;
  if (filled) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62);
    ctx.lineTo(s * 0.62, -s * 0.02);
    ctx.lineTo(s * 0.28, -s * 0.02);
    ctx.lineTo(s * 0.28, s * 0.58);
    ctx.lineTo(-s * 0.28, s * 0.58);
    ctx.lineTo(-s * 0.28, -s * 0.02);
    ctx.lineTo(-s * 0.62, -s * 0.02);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.6, s * 0.14);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.6);
    ctx.lineTo(s * 0.6, -s * 0.02);
    ctx.lineTo(s * 0.27, -s * 0.02);
    ctx.lineTo(s * 0.27, s * 0.56);
    ctx.lineTo(-s * 0.27, s * 0.56);
    ctx.lineTo(-s * 0.27, -s * 0.02);
    ctx.lineTo(-s * 0.6, -s * 0.02);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}
