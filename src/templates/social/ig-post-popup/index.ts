import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillRR } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  closeScene,
  drawClickCursor,
  drawRefPhoto,
  drawHeart,
  formatThousands,
  normalizeHandle,
  openScene,
  photoAt,
  pop,
  pressAmount,
  reveal,
  socialAvatar,
  timeScale,
  verifiedBadge,
} from "../../_shared/social-kit";

export const igPostPopup: TemplateDef = defineTemplate({
  id: "ig-post-popup",
  name: "Instagram posts",
  category: "social",
  categoryLabel: "Social",
  description: "Instagram posts with photos, like/comment/share/save actions, captions, and double-taps that bring up hearts.",
  schema: [
    { key: "photo", label: "Photo post", type: "image", group: "Content" },
    { key: "name", label: "Account name", type: "text", group: "Content" },
    { key: "username", label: "Username", type: "text", group: "Content" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "caption", label: "Captions", type: "textarea", group: "Content" },
    { key: "likes", label: "Number of likes", type: "number", group: "Content", min: 0, max: 9999999, step: 1 },
    { key: "comments", label: "Number of comments", type: "number", group: "Content", min: 0, max: 999999, step: 1 },
    { key: "doubleTap", label: "The cursor double-taps the photo", type: "boolean", group: "Motion" },
    { key: "showCaption", label: "Show caption", type: "boolean", group: "Content" },
    { key: "photoRadius", label: "Photo corner radius", type: "slider", group: "Style", min: 0, max: 48, step: 1 },
  ],
  defaults: {
    style: "light",
    accent: "#E1306C",
    photo: "",
    name: "Nadia Kusuma",
    username: "@nadia.motion",
    verified: true,
    caption: "One frame, one story. Move it a little to make it livelier.",
    likes: 2438,
    comments: 128,
    doubleTap: true,
    showCaption: true,
    photoRadius: 30,
    duration: 5,
    enter: "slide-up",
    enterDur: 0.55,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.86);
    const { ctx, fs: S, t, avail, accent, primary, muted } = sc;
    const ts = timeScale(avail, 2.8);
    const at = (sec: number) => sec * ts;

    const name = str(c.params, "name", "Nadia Kusuma");
    const username = normalizeHandle(str(c.params, "username", "nadia.motion"));
    const verified = bool(c.params, "verified", true);
    const caption = str(c.params, "caption", "");
    const likes = num(c.params, "likes", 2438);
    const comments = num(c.params, "comments", 128);
    const doubleTap = c.params.doubleTap !== false;
    const showCaption = bool(c.params, "showCaption", true);
    const photoRadius = num(c.params, "photoRadius", 30);

    // Header.
    const hIn = reveal(t, at(0.04), 0.42);
    ctx.save();
    ctx.globalAlpha *= hIn;
    socialAvatar(ctx, 84, 80, 34, {
      img: avatarImg(sc),
      name,
      accent,
      ring: sc.light ? "#ffffff" : "#1c1c1f",
      ringWidth: 3.5,
      ringGradient: undefined,
    });
    const nw = drawText(ctx, name, 136, 68, { size: 30 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 520 });
    if (verified) verifiedBadge(ctx, 136 + nw + 18 * S, 68, 12 * S, "#1d9bf0");
    drawText(ctx, username, 136, 100, { size: 23 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 560 });
    drawGlyph(ctx, "more", 934, 80, 38, primary, 4);
    ctx.restore();

    // Photo.
    const px = 36;
    const py = 148;
    const pw = 928;
    const ph = 664;
    const photoIn = pop(sc, at(0.1), 0.9, "lembut");
    if (photoIn > 0.002) {
      const cx = px + pw / 2;
      const cy = py + ph / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(photoIn * 2.2);
      ctx.translate(cx, cy);
      const s = 0.9 + 0.1 * Math.min(1.03, photoIn);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
      const hit = photoAt(sc, 0, 1);
      const kb = 1.03 + 0.05 * ease("ease-out", clamp01(t / Math.max(0.5, avail)));
      drawRefPhoto(ctx, hit, px, py, pw, ph, { radius: photoRadius, zoomBoost: kb });

      // Double-tap burst heart.
      const tapAt = at(1.02);
      if (doubleTap && t >= tapAt && t < tapAt + 0.95) {
        const lp = clamp01((t - tapAt) / 0.95);
        const grow = 1 - Math.pow(1 - clamp01(lp / 0.18), 3);
        const out = clamp01((lp - 0.6) / 0.4);
        const alpha = (1 - out) * clamp01(lp / 0.06);
        const hs = 240 * S * (0.4 + 0.6 * grow) * (1 + 0.32 * out);
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(lp * 9) * 0.05 * (1 - lp));
        ctx.shadowColor = "rgba(0,0,0,0.4)";
        ctx.shadowBlur = 35;
        ctx.shadowOffsetY = 10;
        drawHeart(ctx, 0, 0, hs, { filled: true, color: "#ff3040" });
        ctx.restore();
      }
      ctx.restore();
    }

    // Actions.
    const tapAt = at(1.02);
    const liked = doubleTap && t >= tapAt;
    const burst = doubleTap ? 1 + 0.22 * Math.max(0, 1 - Math.abs(t - tapAt - 0.08) / 0.2) : 1;
    const ay = 860;
    ctx.save();
    ctx.translate(86, ay);
    ctx.scale(burst, burst);
    if (liked) drawHeart(ctx, 0, 2 * S, 46 * S, { filled: true, color: "#ff3040" });
    else drawHeart(ctx, 0, 2 * S, 46 * S, { filled: false, stroke: primary });
    ctx.restore();
    drawGlyph(ctx, "comment", 168, ay, 44 * S, primary, 4.5 * S);
    drawGlyph(ctx, "send", 248, ay - 2 * S, 42 * S, primary, 4.5 * S);
    drawGlyph(ctx, "bookmark", 928, ay, 42 * S, primary, 4.5 * S);

    // Likes + caption.
    const aIn = reveal(t, at(0.34), 0.42);
    ctx.save();
    ctx.globalAlpha *= aIn;
    drawText(ctx, `${formatThousands(likes + (liked ? 1 : 0))} likes`, 52, 936, { size: 26 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 500 });
    const capH = showCaption
      ? drawParagraph(ctx, caption, 52, 972, {
          size: 27 * S,
          weight: 450,
          color: primary,
          maxWidth: 892,
          lineHeight: 36 * S,
          maxLines: 2,
        })
      : 0;
    drawText(ctx, `View all ${formatThousands(comments)} comments`, 52, 972 + capH + 28, {
      size: 24 * S,
      weight: 500,
      color: muted,
      baseline: "middle",
      maxWidth: 700,
    });
    ctx.restore();

    // Time chip bottom.
    fillRR(ctx, 52, 1088, 10 * S, 10 * S, 5 * S, accent);
    drawText(ctx, "Baru saja · Lihat terjemahan", 72, 1094, { size: 21 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 640 });

    if (doubleTap) drawClickCursor(sc, px + pw * 0.48, py + ph * 0.52, tapAt, { from: [px + pw * 0.86, py + ph + 120], size: 64, tint: "#ff3040" });
    void pressAmount;
    closeScene(sc);
  },
});
