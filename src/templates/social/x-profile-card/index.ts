import { clamp01, ease } from "../../../engine/easing";
import { drawCheck, drawParagraph, drawText, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  brandBadge,
  clipCard,
  closeScene,
  countValue,
  drawClickCursor,
  drawRefPhoto,
  formatCompact,
  formatThousands,
  inkOn,
  mixHex,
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

export const xProfileCard: TemplateDef = defineTemplate({
  id: "x-profile-card",
  name: "X profile card",
  category: "social",
  categoryLabel: "Social",
  description: "X profile card with cover photo, avatar, bio, stats, and a follow button.",
  schema: [
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "name", label: "Display name", type: "text", group: "Content" },
    { key: "username", label: "Username", type: "text", group: "Content", placeholder: "@username" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "bio", label: "Bio", type: "textarea", group: "Content" },
    { key: "following", label: "Following", type: "number", group: "Content", min: 0, max: 99999999, step: 1 },
    { key: "followers", label: "Followers", type: "number", group: "Content", min: 0, max: 999999999, step: 1 },
    { key: "followLabel", label: "Follow button text", type: "text", group: "Content" },
    { key: "followingLabel", label: "Text after following", type: "text", group: "Content" },
    { key: "toggleFollow", label: "Buttons change when clicked", type: "boolean", group: "Motion" },
    { key: "photos", label: "Photo grid (3 photos)", type: "photos", group: "Content", maxPhotos: 3, minPhotos: 1 },
    { key: "showStats", label: "Show following & follower counts", type: "boolean", group: "Content" },
    { key: "showPhotoGrid", label: "Show photo grid", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#1d9bf0",
    avatar: "",
    name: "Raka Mahendra",
    username: "@raka.frames",
    verified: true,
    bio: "Motion designer. Create smooth transitions, motion systems, and visual stories that are enjoyable to watch.",
    following: 312,
    followers: 24800,
    followLabel: "Follow",
    followingLabel: "Following",
    toggleFollow: true,
    showStats: true,
    showPhotoGrid: true,
    photos: [
      { src: "sample:3", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:5", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:8", zoom: 1, panX: 0, panY: 0 },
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
    const { ctx, W, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.2);
    const at = (sec: number) => sec * ts;

    const name = str(c.params, "name", "Raka Mahendra");
    const username = normalizeHandle(str(c.params, "username", "raka.frames"));
    const verified = bool(c.params, "verified", true);
    const bio = str(c.params, "bio", "");
    const following = num(c.params, "following", 312);
    const followers = num(c.params, "followers", 24800);
    const followLabel = str(c.params, "followLabel", "Follow");
    const followingLabel = str(c.params, "followingLabel", "Following");
    const toggleFollow = bool(c.params, "toggleFollow", true);
    const showStats = bool(c.params, "showStats", true);
    const showPhotoGrid = bool(c.params, "showPhotoGrid", true);

    // Banner: deep gradient tinted by the accent, clipped to the card corners.
    clipCard(sc, 44);
    ctx.fillStyle = mixHex(accent, "#070b12", 0.8);
    ctx.fillRect(0, 0, W, 330);
    const glow = ctx.createRadialGradient(760, 90, 0, 760, 90, 520);
    glow.addColorStop(0, accent.replace(/^#/, "#") + "80");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalAlpha *= 0.85;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 330);
    ctx.restore();
    // Angular X-style streaks.
    ctx.save();
    ctx.globalAlpha *= 0.1;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 22;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(60 + i * 150, 330);
      ctx.lineTo(330 + i * 150, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.fillRect(0, 268, W, 62);
    ctx.restore();

    brandBadge(sc, "x", 916, 76, 28, { bg: "rgba(255,255,255,0.1)" });
    drawText(ctx, "Postingan", 62, 70, { size: 27 * S, weight: 600, color: "rgba(255,255,255,0.92)", baseline: "middle", maxWidth: 260 });
    fillRR(ctx, 62, 104, 120, 5, 2.5, accent);

    // Avatar overlapping the banner bottom.
    const pAvatar = pop(sc, at(0.06), 0.9, "memantul");
    if (pAvatar > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(pAvatar * 2.2);
      ctx.translate(122, 300);
      const s = 0.66 + 0.34 * Math.min(1.12, pAvatar);
      ctx.scale(s, s);
      ctx.translate(-122, -300);
      socialAvatar(ctx, 122, 300, 86, {
        img: avatarImg(sc),
        name,
        accent,
        ring: theme.isGlass ? "#151b26" : theme.surface,
        ringWidth: 10,
      });
      ctx.restore();
    }

    // Name + verified, handle, bio.
    const pText = reveal(t, at(0.2), 0.42);
    if (pText > 0.001) {
      ctx.save();
      ctx.globalAlpha *= pText;
      ctx.translate(0, (1 - pText) * 22);
      const nw = drawText(ctx, name, 60, 404, { size: 46 * S, weight: 700, color: primary, baseline: "top", maxWidth: 760 });
      if (verified) verifiedBadge(ctx, 60 + nw + 28 * S, 404 + 21 * S, 17 * S, accent);
      drawText(ctx, username, 60, 468, { size: 27 * S, weight: 500, color: muted, baseline: "top", maxWidth: 760 });
      ctx.restore();
    }
    const pBio = reveal(t, at(0.3), 0.42);
    if (pBio > 0.001) {
      ctx.save();
      ctx.globalAlpha *= pBio;
      drawParagraph(ctx, bio, 60, 520, {
        size: 27 * S,
        weight: 450,
        color: primary,
        maxWidth: 880,
        lineHeight: 37 * S,
        maxLines: 2,
      });
      ctx.restore();
    }

    // Following / followers line with count-up.
    const statIn = reveal(t, at(0.38), 0.4);
    const cnt = countValue(t, 0, followers, at(0.42), 1.15 * ts);
    const cntText = `${formatCompact(cnt)} Pengikut`;
    ctx.save();
    ctx.globalAlpha *= statIn;
    if (showStats) {
      const fgText = `${formatThousands(following)} Following`;
      const fgW = drawText(ctx, fgText, 60, 630, { size: 26 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 500 });
      fillRR(ctx, 60 + fgW + 16 * S, 626, 4, 4, 2, muted);
      drawText(ctx, cntText, 60 + fgW + 36 * S, 630, { size: 26 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 420 });
    }
    ctx.restore();

    // Follow button.
    const clickAt = at(1.05);
    const clicked = toggleFollow && t >= clickAt;
    const fp = toggleFollow ? ease("expo-out", clamp01((t - clickAt) / 0.24)) : 0;
    const press = pressAmount(t, clickAt);
    const bx = 60;
    const by = 700;
    const bw = 880;
    const bh = 92;
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    const btnIn = ease("expo-out", clamp01((t - at(0.46)) / 0.45));
    ctx.save();
    ctx.globalAlpha *= btnIn;
    ctx.translate(cx, cy);
    const bounce = clicked ? 0.028 * Math.max(0, 1 - Math.abs(t - clickAt - 0.15) / 0.17) : 0;
    const bs = 1 - 0.045 * press + bounce;
    ctx.scale(bs, bs);
    ctx.translate(-cx, -cy);

    ctx.save();
    ctx.globalAlpha *= 1 - fp;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    fillRR(ctx, bx, by, bw, bh, 46, accent);
    ctx.restore();
    drawText(ctx, followLabel, cx, cy + 1, { size: 31 * S, weight: 700, color: inkOn(accent), align: "center", baseline: "middle", maxWidth: bw - 80 });
    ctx.restore();

    if (fp > 0) {
      ctx.save();
      ctx.globalAlpha *= fp;
      fillRR(ctx, bx, by, bw, bh, 46, theme.isGlass ? "rgba(255,255,255,0.06)" : withAlpha(primary, 0.04));
      strokeRR(ctx, bx + 1, by + 1, bw - 2, bh - 2, 45, withAlpha(primary, 0.34), 2);
      ctx.restore();
      const tw = Math.min(measureWidth(ctx, followingLabel, 31 * S, 700), bw - 200);
      const total = 30 * S + 16 * S + tw;
      const sx = cx - total / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01((fp - 0.35) / 0.5);
      drawCheck(ctx, sx + 15 * S, cy, 30 * S, primary, 4.5 * S);
      drawText(ctx, followingLabel, sx + 30 * S + 16 * S, cy + 1, { size: 31 * S, weight: 700, color: primary, baseline: "middle", maxWidth: tw + 12 });
      ctx.restore();
    }
    ctx.restore();

    // Photo grid.
    const gridY = 838;
    const gridH = 274;
    const gap = 14;
    const tileW = (880 - gap * 2) / 3;
    if (showPhotoGrid) {
      for (let i = 0; i < 3; i++) {
        const p = pop(sc, at(1.24 + i * 0.09), 0.9, "memantul");
        if (p <= 0.002) continue;
        const x = 60 + i * (tileW + gap);
        const tcx = x + tileW / 2;
        const tcy = gridY + gridH / 2;
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 2.2);
        ctx.translate(tcx, tcy);
        const s = 0.72 + 0.28 * p;
        ctx.scale(s, s);
        ctx.translate(-tcx, -tcy);
        drawRefPhoto(ctx, photoAt(sc, i, i + 3), x, gridY, tileW, gridH, { radius: 26 });
        ctx.restore();
      }
    }

    if (toggleFollow) drawClickCursor(sc, bx + bw * 0.64, cy + 8, clickAt, { from: [800, 860], size: 64, tint: "#ffffff" });
    closeScene(sc);
  },
});

