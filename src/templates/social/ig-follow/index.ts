import { clamp01, ease } from "../../../engine/easing";
import { drawCheck, drawParagraph, drawText, fillRR, measureWidth, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  brandBadge,
  closeScene,
  drawClickCursor,
  drawRefPhoto,
  formatCompact,
  igGradient,
  inkOn,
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

export const igFollow: TemplateDef = defineTemplate({
  id: "ig-follow",
  name: "Instagram follow",
  category: "social",
  categoryLabel: "Social",
  description: "Instagram account suggestion cards with avatars, statistics, cursor-clicked Follow buttons, and photo grids.",
  schema: [
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "name", label: "Name", type: "text", group: "Content" },
    { key: "username", label: "Username", type: "text", group: "Content" },
    { key: "bio", label: "Bio", type: "textarea", group: "Content" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "posts", label: "Post", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "followers", label: "Followers", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "followLabel", label: "Follow button text", type: "text", group: "Content" },
    { key: "followingLabel", label: "Text after following", type: "text", group: "Content" },
    { key: "toggleFollow", label: "Buttons change when clicked", type: "boolean", group: "Motion" },
    { key: "photos", label: "Photo grid (3 photos)", type: "photos", group: "Content", maxPhotos: 3, minPhotos: 1 },
    { key: "showStats", label: "Show post & follower counts", type: "boolean", group: "Content" },
    { key: "photoRadius", label: "Photo corner radius", type: "slider", group: "Style", min: 0, max: 48, step: 1 },
  ],
  defaults: {
    style: "light",
    accent: "#E1306C",
    avatar: "",
    name: "Nadia Kusuma",
    username: "@nadia.motion",
    bio: "Motion designer. Create smooth transitions and visual stories that are enjoyable to watch.",
    verified: true,
    posts: 96,
    followers: 24800,
    followLabel: "Follow",
    followingLabel: "Following",
    toggleFollow: true,
    showStats: true,
    photoRadius: 26,
    photos: [
      { src: "sample:4", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:5", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:6", zoom: 1, panX: 0, panY: 0 },
    ],
    duration: 5.5,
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
    const bio = str(c.params, "bio", "");
    const verified = bool(c.params, "verified", true);
    const posts = num(c.params, "posts", 96);
    const followers = num(c.params, "followers", 24800);
    const followLabel = str(c.params, "followLabel", "Follow");
    const followingLabel = str(c.params, "followingLabel", "Following");
    const toggleFollow = bool(c.params, "toggleFollow", true);
    const showStats = bool(c.params, "showStats", true);
    const photoRadius = num(c.params, "photoRadius", 26);

    // Header row.
    brandBadge(sc, "instagram", 74, 78, 26);
    drawText(ctx, "Recommended for you", 116, 79, { size: 24 * S, weight: 600, color: muted, baseline: "middle", maxWidth: 620 });
    drawText(ctx, "See all", 954, 79, { size: 22 * S, weight: 600, color: accent, align: "right", baseline: "middle", maxWidth: 220 });

    // Top gradient strip under header.
    ctx.save();
    ctx.globalAlpha *= 0.9;
    fillRR(ctx, 48, 124, 904, 10, 5, igGradient(ctx, 48, 124, 952, 134, accent));
    ctx.restore();

    const pAvatar = pop(sc, at(0.06), 0.9, "memantul");
    if (pAvatar > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(pAvatar * 2.2);
      ctx.translate(134, 286);
      const sA = 0.68 + 0.32 * Math.min(1.12, pAvatar);
      ctx.scale(sA, sA);
      ctx.translate(-134, -286);
      socialAvatar(ctx, 134, 286, 76, {
        img: avatarImg(sc),
        name,
        accent,
        ring: sc.light ? "#ffffff" : "#1c1c1f",
        ringWidth: 8,
        ringGradient: igGradient(ctx, 40, 194, 228, 378, accent),
        ringGradientWidth: 5.5,
      });
      ctx.restore();
    }

    const pText = reveal(t, at(0.2), 0.42);
    if (pText > 0.001) {
      ctx.save();
      ctx.globalAlpha *= pText;
      ctx.translate(0, (1 - pText) * 20);
      const nw = drawText(ctx, name, 244, 226, { size: 42 * S, weight: 700, color: primary, baseline: "top", maxWidth: 520 });
      if (verified) verifiedBadge(ctx, 244 + nw + 24 * S, 226 + 19 * S, 15 * S, "#1d9bf0");
      drawText(ctx, username, 244, 284, { size: 26 * S, weight: 500, color: muted, baseline: "top", maxWidth: 520 });
      if (showStats) {
        const countTitle = `${formatCompact(posts)} postingan`;
        const countSub = `${formatCompact(followers)} pengikut`;
        const w1 = measureWidth(ctx, countTitle, 24 * S, 650);
        drawText(ctx, countTitle, 244, 334, { size: 24 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 300 });
        drawText(ctx, "·", 244 + w1 + 14 * S, 334, { size: 24 * S, weight: 600, color: muted, baseline: "middle" });
        drawText(ctx, countSub, 244 + w1 + 30 * S, 334, { size: 24 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 360 });
      }
      ctx.restore();
    }

    const pBio = reveal(t, at(0.3), 0.42);
    if (pBio > 0.001) {
      ctx.save();
      ctx.globalAlpha *= pBio;
      drawParagraph(ctx, bio, 58, 410, {
        size: 27 * S,
        weight: 450,
        color: primary,
        maxWidth: 884,
        lineHeight: 37 * S,
        maxLines: 2,
      });
      ctx.restore();
    }

    // Follow button.
    const clickAt = at(0.95);
    const clicked = toggleFollow && t >= clickAt;
    const fp = toggleFollow ? ease("expo-out", clamp01((t - clickAt) / 0.24)) : 0;
    const press = pressAmount(t, clickAt);
    const bx = 48;
    const by = 520;
    const bw = 904;
    const bh = 92;
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    ctx.save();
    const bounce = clicked ? 0.03 * Math.max(0, 1 - Math.abs(t - clickAt - 0.15) / 0.17) : 0;
    const bs = 1 - 0.05 * press + bounce;
    ctx.translate(cx, cy);
    ctx.rotate((1 - ease("expo-out", clamp01((t - at(0.04)) / 0.45))) * 0.03);
    ctx.scale(bs, bs);
    ctx.translate(-cx, -cy);

    ctx.save();
    ctx.globalAlpha *= 1 - fp;
    fillRR(ctx, bx, by, bw, bh, 46, accent);
    drawText(ctx, followLabel, cx, cy + 1, { size: 31 * S, weight: 650, color: inkOn(accent), align: "center", baseline: "middle", maxWidth: bw - 80 });
    ctx.restore();
    if (fp > 0) {
      ctx.save();
      ctx.globalAlpha *= fp;
      fillRR(ctx, bx, by, bw, bh, 46, sc.glass ? "rgba(255,255,255,0.1)" : sc.theme.surface2);
      strokeRR(ctx, bx + 1, by + 1, bw - 2, bh - 2, 45, sc.theme.border, 2);
      ctx.restore();
      const tw = Math.min(measureWidth(ctx, followingLabel, 31 * S, 650), bw - 180);
      const total = 30 * S + 16 * S + tw;
      const sx = cx - total / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01((fp - 0.35) / 0.5);
      drawCheck(ctx, sx + 15 * S, cy, 30 * S, primary, 4.5 * S);
      drawText(ctx, followingLabel, sx + 30 * S + 16 * S, cy + 1, { size: 31 * S, weight: 650, color: primary, baseline: "middle", maxWidth: tw + 10 });
      ctx.restore();
    }
    ctx.restore();

    // Photo grid.
    const gridY = 660;
    const gridH = 430;
    const gap = 14;
    const tileW = (904 - gap * 2) / 3;
    for (let i = 0; i < 3; i++) {
      const p = pop(sc, at(1.28 + i * 0.09), 0.9, "memantul");
      if (p <= 0.002) continue;
      const x = 48 + i * (tileW + gap);
      const tcx = x + tileW / 2;
      const tcy = gridY + gridH / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(p * 2.2);
      ctx.translate(tcx, tcy);
      const s = 0.74 + 0.26 * p;
      ctx.scale(s, s);
      ctx.rotate((1 - ease("expo-out", clamp01(p))) * (i === 1 ? 0 : i === 0 ? -0.05 : 0.05));
      ctx.translate(-tcx, -tcy);
      drawRefPhoto(ctx, photoAt(sc, i, i + 4), x, gridY, tileW, gridH, { radius: photoRadius });
      ctx.restore();
    }

    if (toggleFollow) drawClickCursor(sc, bx + bw * 0.62, cy + 8, clickAt, { from: [760, 760], size: 64, tint: "#ffffff" });
    closeScene(sc);
  },
});
