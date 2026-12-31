import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillCircle, fillRR, linearGradient, measureWidth, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  clipCard,
  closeScene,
  drawClickCursor,
  drawHeart,
  drawRefPhoto,
  drawStrokeGlyph,
  formatCompact,
  formatThousands,
  normalizeHandle,
  openScene,
  photoAt,
  pop,
  pressAmount,
  reveal,
  socialAvatar,
  timeScale,
} from "../../_shared/social-kit";

export const tiktokLikeCounter: TemplateDef = defineTemplate({
  id: "tiktok-like-counter",
  omitFields: ["color"],
  name: "TikTok likes counter",
  category: "social",
  categoryLabel: "Social",
  description: "A vertical TikTok video screen with an action rail, a big like counter that goes up when the cursor presses the heart, and a caption below.",
  schema: [
    { key: "username", label: "Creator username", type: "text", group: "Content" },
    { key: "caption", label: "Captions", type: "textarea", group: "Content" },
    { key: "music", label: "Audio name", type: "text", group: "Content" },
    { key: "likes", label: "Number of likes", type: "number", group: "Content", min: 0, max: 99999999, step: 100 },
    { key: "comments", label: "Number of comments", type: "number", group: "Content", min: 0, max: 999999, step: 10 },
    { key: "bookmarks", label: "Save amount", type: "number", group: "Content", min: 0, max: 999999, step: 10 },
    { key: "likeDemo", label: "The cursor presses the heart", type: "boolean", group: "Motion" },
    { key: "showCaption", label: "Show the caption", type: "boolean", group: "Content" },
    { key: "showCounterChip", label: "Show the big like counter chip", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#FE2C55",
    username: "@nadia.motion",
    caption: "One frame, one story. Consistency makes this simple transition feel expensive.",
    music: "Original sound · nadia.motion",
    likes: 128000,
    comments: 1284,
    bookmarks: 4210,
    likeDemo: true,
    showCaption: true,
    showCounterChip: true,
    duration: 5.5,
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
    const { ctx, W, H, fs: S, t, avail, accent } = sc;
    const ts = timeScale(avail, 3.4);
    const at = (sec: number) => sec * ts;

    const username = normalizeHandle(str(c.params, "username", "nadia.motion"));
    const caption = str(c.params, "caption", "");
    const music = str(c.params, "music", "Original sound");
    const likes = num(c.params, "likes", 128000);
    const comments = num(c.params, "comments", 1284);
    const bookmarks = num(c.params, "bookmarks", 4210);
    const likeDemo = c.params.likeDemo !== false;
    const showCaption = bool(c.params, "showCaption", true);
    const showCounterChip = bool(c.params, "showCounterChip", true);

    // Full-bleed video background.
    clipCard(sc, 48);
    const kb = 1.05 + 0.06 * ease("ease-out", t / Math.max(0.4, avail));
    drawRefPhoto(ctx, photoAt(sc, 0, 2), 0, 0, W, H, { zoomBoost: kb });
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 330, [
      [0, "rgba(4,6,12,0.66)"],
      [1, "rgba(4,6,12,0)"],
    ]);
    ctx.fillRect(0, 0, W, 330);
    ctx.fillStyle = linearGradient(ctx, 0, H - 980, 0, H, [
      [0, "rgba(4,6,12,0)"],
      [0.55, "rgba(4,6,12,0.55)"],
      [1, "rgba(4,6,12,0.94)"],
    ]);
    ctx.fillRect(0, H - 980, W, 980);

    // Top tabs.
    const tabsIn = reveal(t, at(0.04), 0.4);
    ctx.save();
    ctx.globalAlpha *= tabsIn;
    drawText(ctx, "Following", 250, 82, { size: 30 * S, weight: 550, color: "rgba(255,255,255,0.62)", align: "center", baseline: "middle", maxWidth: 260 });
    drawText(ctx, "For you", 616, 82, { size: 32 * S, weight: 750, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 320 });
    fillRR(ctx, 616 - 62, 112, 124, 6, 3, accent);
    drawStrokeGlyph(ctx, "search", 926, 80, 42, "#ffffff", 4.2);
    ctx.restore();

    // Right-side action rail.
    const likeAt = at(1.2);
    const liked = likeDemo && t >= likeAt;
    const likeCount = likes + (liked ? 1 : 0);
    const bump = liked ? 1 + 0.34 * Math.max(0, 1 - Math.abs(t - likeAt - 0.12) / 0.24) : 1;
    const press = pressAmount(t, likeAt);
    const railX = 892;

    const avatarP = pop(sc, at(0.14), 0.9, "memantul");
    if (avatarP > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(avatarP * 2.2);
      ctx.translate(railX, 892);
      const s = 0.7 + 0.3 * Math.min(1.08, avatarP);
      ctx.scale(s, s);
      ctx.translate(-railX, -892);
      socialAvatar(ctx, railX, 892, 48, {
        img: avatarImg(sc),
        name: username,
        accent,
        ring: "#ffffff",
        ringWidth: 4,
      });
      ctx.restore();
      // Follow plus badge.
      ctx.save();
      ctx.translate(railX, 892 + 48);
      ctx.scale(Math.min(1, avatarP * 1.4), Math.min(1, avatarP * 1.4));
      fillCircle(ctx, 0, 0, 20, accent);
      drawGlyph(ctx, "plus", 0, 0, 24, "#ffffff", 3.6);
      ctx.restore();
    }

    const railIn = reveal(t, at(0.2), 0.42);
    ctx.save();
    ctx.globalAlpha *= railIn;

    // Heart.
    ctx.save();
    ctx.translate(railX, 1070);
    ctx.scale(bump * (1 - 0.1 * press), bump * (1 - 0.1 * press));
    if (liked) drawHeart(ctx, 0, 0, 88 * S, { filled: true, color: accent });
    else drawHeart(ctx, 0, 0, 88 * S, { filled: false, stroke: "#ffffff", lineWidth: 6 });
    ctx.restore();
    drawText(ctx, formatCompact(likeCount), railX, 1146, { size: 30 * S, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 240 });

    // Comments.
    drawGlyph(ctx, "comment", railX, 1236, 74 * S, "#ffffff", 5.5);
    drawText(ctx, formatCompact(comments), railX, 1300, { size: 30 * S, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 240 });

    // Bookmark.
    drawGlyph(ctx, "bookmark", railX, 1392, 68 * S, "#ffffff", 5.5);
    drawText(ctx, formatCompact(bookmarks), railX, 1454, { size: 30 * S, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 240 });

    // Share.
    drawGlyph(ctx, "share", railX, 1542, 72 * S, "#ffffff", 5.5);
    drawText(ctx, "Share", railX, 1606, { size: 23 * S, weight: 600, color: "rgba(255,255,255,0.86)", align: "center", baseline: "middle", maxWidth: 240 });
    ctx.restore();

    // "+1" float burst near the heart.
    if (likeDemo && t >= likeAt && t < likeAt + 0.85) {
      const q = clamp01((t - likeAt) / 0.85);
      const a = clamp01(q / 0.12) * (1 - clamp01((q - 0.55) / 0.45));
      ctx.save();
      ctx.globalAlpha *= a;
      const py = 1070 - ease("expo-out", q) * 84;
      const tw = measureWidth(ctx, "+1", 38 * S, 800) + 44 * S;
      fillRR(ctx, railX - tw / 2 - 92, py - 34 * S, tw, 68 * S, 34 * S, accent);
      drawText(ctx, "+1", railX - 92, py + 1, { size: 38 * S, weight: 800, color: "#ffffff", align: "center", baseline: "middle", maxWidth: tw });
      ctx.restore();
    }

    // Creator + caption.
    if (showCaption) {
      const capIn = reveal(t, at(0.32), 0.46);
      ctx.save();
      ctx.globalAlpha *= capIn;
      ctx.translate(0, (1 - capIn) * 22);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 5;
      drawText(ctx, username, 56, H - 462, { size: 37 * S, weight: 750, color: "#ffffff", baseline: "middle", maxWidth: 620 });
      drawParagraph(ctx, caption, 56, H - 418, {
        size: 28 * S,
        weight: 500,
        color: "rgba(255,255,255,0.95)",
        maxWidth: 640,
        lineHeight: 39 * S,
        maxLines: 3,
      });
      ctx.restore();
      ctx.restore();
    }

    // Music ticker.
    const mIn = reveal(t, at(0.5), 0.42);
    ctx.save();
    ctx.globalAlpha *= mIn;
    const my = H - 138;
    fillCircle(ctx, 84, my, 28, "rgba(255,255,255,0.18)");
    drawGlyph(ctx, "mic", 84, my, 28, "#ffffff", 3.2);
    const label = `${music}  ·  ${music}`;
    const lw = measureWidth(ctx, label, 25 * S, 550);
    ctx.save();
    ctx.beginPath();
    ctx.rect(128, my - 30, 680, 60);
    ctx.clip();
    const shift = (t * 46) % Math.max(1, lw);
    drawText(ctx, label, 128 - shift, my + 1, { size: 25 * S, weight: 550, color: "rgba(255,255,255,0.9)", baseline: "middle" });
    drawText(ctx, label, 128 - shift + lw, my + 1, { size: 25 * S, weight: 550, color: "rgba(255,255,255,0.9)", baseline: "middle" });
    ctx.restore();
    ctx.restore();
    ctx.restore();
    ctx.restore();

    // Big like counter chip near the top-left (appears after the heart is pressed, and always tracks the count).
    const counterIn = reveal(t, at(0.14), 0.45);
    if (showCounterChip && counterIn > 0.002) {
      const shown = Math.round(likeCount * ease("expo-out", clamp01((t - at(0.14)) / Math.max(0.3, 1.15 * ts))));
      const label = `${formatThousands(Math.min(likeCount, shown))} likes`;
      const cw = Math.min(430, Math.max(190, measureWidth(ctx, label, 30 * S, 700) + 104 * S));
      ctx.save();
      ctx.globalAlpha *= counterIn;
      ctx.translate(0, (1 - counterIn) * -18);
      fillRR(ctx, 48, 170, cw, 76, 38, "rgba(10,12,20,0.5)");
      ctx.save();
      ctx.globalAlpha *= 1;
      if (liked) drawHeart(ctx, 92, 208, 36 * S, { filled: true, color: accent });
      else drawHeart(ctx, 92, 208, 36 * S, { filled: false, stroke: "#ffffff", lineWidth: 3 });
      ctx.restore();
      drawText(ctx, label, 126, 209, { size: 30 * S, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: cw - 150 });
      ctx.restore();
    }

    if (likeDemo) drawClickCursor(sc, railX, 1076, likeAt, { from: [770, 1330], size: 66, tint: accent });
    void withAlpha;
    closeScene(sc);
  },
});
