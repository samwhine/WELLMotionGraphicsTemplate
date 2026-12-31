import {
  clamp01,
} from "../../../engine/easing";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { drawCheck, drawParagraph, drawText, fillRR, measureWidth, strokeRR } from "../../../engine/draw";
import {
  avatarImg,
  brandBadge,
  clipCard,
  closeScene,
  countValue,
  drawClickCursor,
  formatThousands,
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
  tonePanel,
  verifiedBadge,
  drawRefPhoto,
} from "../../_shared/social-kit";

export const igProfileCard: TemplateDef = defineTemplate({
  id: "ig-profile-card",
  name: "Instagram profile card",
  category: "social",
  categoryLabel: "Social",
  description: "Instagram-style profile card with gradient banner, avatar, bio, count-up stats, follow button, and 3-photo grid.",
  schema: [
    { key: "avatar", label: "Avatar photo (optional)", type: "image", group: "Content" },
    { key: "name", label: "Name", type: "text", group: "Content" },
    { key: "username", label: "Username", type: "text", group: "Content", placeholder: "@username" },
    { key: "bio", label: "Bio", type: "textarea", group: "Content" },
    { key: "verified", label: "Check verified", type: "boolean", group: "Content" },
    { key: "posts", label: "Number of posts", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "followers", label: "Followers", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "following", label: "Following", type: "number", group: "Content", min: 0, max: 1000000000, step: 1 },
    { key: "followLabel", label: "Follow button text", type: "text", group: "Content" },
    { key: "followingLabel", label: "Text after following", type: "text", group: "Content" },
    { key: "secondaryLabel", label: "Second button text", type: "text", group: "Content" },
    { key: "toggleFollow", label: "Buttons change when clicked", type: "boolean", group: "Motion" },
    { key: "photos", label: "Photo grid (3 photos)", type: "photos", group: "Content", maxPhotos: 3, minPhotos: 1 },
    { key: "showStats", label: "Show stats panel", type: "boolean", group: "Content" },
    { key: "showPhotoGrid", label: "Show photo grid", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#E1306C",
    avatar: "",
    name: "Kayla Putri",
    username: "@kayla.works",
    bio: "Motion designer & content creator.\\nCreate visuals that make people stop scrolling.",
    verified: true,
    posts: 128,
    followers: 12480,
    following: 312,
    followLabel: "Follow",
    followingLabel: "Following",
    secondaryLabel: "Message",
    toggleFollow: true,
    showStats: true,
    showPhotoGrid: true,
    photos: [
      { src: "sample:1", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:2", zoom: 1, panX: 0, panY: 0 },
      { src: "sample:3", zoom: 1, panX: 0, panY: 0 },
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
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted } = sc;
    const ts = timeScale(avail, 3.0);
    const at = (sec: number) => sec * ts;

    const name = str(c.params, "name", "Kayla Putri");
    const username = normalizeHandle(str(c.params, "username", "kayla.works"));
    const bio = str(c.params, "bio", "");
    const verified = bool(c.params, "verified", true);
    const posts = num(c.params, "posts", 128);
    const followers = num(c.params, "followers", 12480);
    const following = num(c.params, "following", 312);
    const followLabel = str(c.params, "followLabel", "Follow");
    const followingLabel = str(c.params, "followingLabel", "Following");
    const secondaryLabel = str(c.params, "secondaryLabel", "Message");
    const toggleFollow = bool(c.params, "toggleFollow", true);
    const showStats = bool(c.params, "showStats", true);
    const showPhotoGrid = bool(c.params, "showPhotoGrid", true);

    // Cover banner (clipped to the card corners).
    clipCard(sc, 44);
    ctx.fillStyle = igGradient(ctx, 0, 0, W, 290, accent);
    ctx.fillRect(0, 0, W, 290);
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.beginPath();
    ctx.arc(846, 52, 132, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(936, 226, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.07)";
    ctx.beginPath();
    ctx.arc(88, 250, 120, 0, Math.PI * 2);
    ctx.fill();
    brandBadge(sc, "instagram", 926, 62, 27, { bg: "rgba(255,255,255,0.22)" });
    drawText(ctx, "Instagram", 58, 64, { size: 27 * S, weight: 600, color: "rgba(255,255,255,0.94)", baseline: "middle" });
    ctx.restore();

    // Avatar with story ring.
    const pAvatar = pop(sc, at(0.08), 0.85, "memantul");
    if (pAvatar > 0.002) {
      const ringBg = sc.light ? "#ffffff" : sc.dark ? "#1c1c1f" : "rgba(18,20,28,0.88)";
      const ringGrad = igGradient(ctx, 22, 182, 202, 362, accent);
      ctx.save();
      ctx.globalAlpha *= clamp01(pAvatar * 2.2);
      ctx.translate(112, 272);
      const sA = 0.66 + 0.34 * Math.min(1.15, pAvatar);
      ctx.scale(sA, sA);
      ctx.translate(-112, -272);
      socialAvatar(ctx, 112, 272, 90, {
        img: avatarImg(sc),
        name,
        accent,
        ring: ringBg,
        ringWidth: 9,
        ringGradient: ringGrad,
        ringGradientWidth: 6,
      });
      ctx.restore();
    }

    // Name, handle, bio.
    const pText = reveal(t, at(0.26), 0.4);
    if (pText > 0.001) {
      ctx.save();
      ctx.globalAlpha *= pText;
      ctx.translate(0, (1 - pText) * 20);
      const nw = drawText(ctx, name, 44, 392, { size: 43 * S, weight: 700, color: primary, baseline: "top", maxWidth: 600 });
      if (verified) verifiedBadge(ctx, 44 + nw + 26 * S, 392 + 19 * S, 16 * S, "#1d9bf0");
      drawText(ctx, username, 44, 452, { size: 26 * S, weight: 500, color: muted, baseline: "top", maxWidth: 720 });
      ctx.restore();
    }
    const pBio = reveal(t, at(0.36), 0.4);
    if (pBio > 0.001) {
      ctx.save();
      ctx.globalAlpha *= pBio;
      drawParagraph(ctx, bio, 44, 500, {
        size: 26 * S,
        color: primary,
        weight: 450,
        maxWidth: 890,
        lineHeight: 34 * S,
        maxLines: 2,
      });
      ctx.restore();
    }

    // Stats panel with count-up.
    if (showStats) {
      tonePanel(sc, 40, 612, 920, 140, 32);
      const stats: [number, string][] = [
        [posts, "Postingan"],
        [followers, "Pengikut"],
        [following, "Following"],
      ];
      const countStart = at(0.32);
      for (let i = 0; i < 3; i++) {
        const cx = 193.33 + i * 306.67;
        const v = countValue(t, 0, stats[i][0], countStart + i * 0.07 * ts, 1.0 * ts);
        drawText(ctx, formatThousands(v), cx, 660, {
          size: 36 * S,
          weight: 700,
          color: primary,
          align: "center",
          baseline: "middle",
          maxWidth: 270,
        });
        drawText(ctx, stats[i][1], cx, 706, {
          size: 21 * S,
          weight: 500,
          color: muted,
          align: "center",
          baseline: "middle",
          maxWidth: 270,
        });
      }
    }

    // Buttons.
    const clickAt = at(1.05);
    const followOn = toggleFollow && t >= clickAt;
    const fp = toggleFollow ? clamp01((t - clickAt) / 0.22) : 0;
    const press = pressAmount(t, clickAt);
    const bx = 320;
    const by = 828;
    ctx.save();
    const bounce = followOn ? 0.035 * Math.max(0, 1 - Math.abs(t - clickAt - 0.14) / 0.16) : 0;
    const bs = 1 - 0.05 * press + bounce;
    ctx.translate(bx, by);
    ctx.scale(bs, bs);
    ctx.translate(-bx, -by);
    ctx.save();
    ctx.globalAlpha *= 1 - fp;
    fillRR(ctx, 40, 784, 560, 88, 44, accent);
    ctx.restore();
    if (fp > 0) {
      ctx.save();
      ctx.globalAlpha *= fp;
      fillRR(ctx, 40, 784, 560, 88, 44, sc.theme.surface2);
      strokeRR(ctx, 41, 785, 558, 86, 43, sc.theme.border, 2);
      ctx.restore();
    }
    if (fp < 0.5) {
      drawText(ctx, followLabel, bx, by, {
        size: 28 * S,
        weight: 650,
        color: inkOn(accent),
        align: "center",
        baseline: "middle",
        maxWidth: 500,
        alpha: 1 - fp * 2,
      });
    } else {
      const tw = Math.min(measureWidth(ctx, followingLabel, 28 * S, 650), 420);
      const total = 26 * S + 14 * S + tw;
      const sx = bx - total / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01((fp - 0.5) * 2);
      drawCheck(ctx, sx + 13 * S, by, 26 * S, primary, 4 * S);
      drawText(ctx, followingLabel, sx + 26 * S + 14 * S, by, {
        size: 28 * S,
        weight: 650,
        color: primary,
        baseline: "middle",
        maxWidth: 420,
      });
      ctx.restore();
    }
    ctx.restore();

    tonePanel(sc, 620, 784, 340, 88, 44);
    drawText(ctx, secondaryLabel, 790, 828, {
      size: 27 * S,
      weight: 600,
      color: primary,
      align: "center",
      baseline: "middle",
      maxWidth: 280,
    });

    // Mini photo grid with stagger pop.
    const gridY = 932;
    const tileH = 196;
    const gap = 14;
    const tileW = (920 - gap * 2) / 3;
    if (showPhotoGrid) {
      for (let i = 0; i < 3; i++) {
        const p = pop(sc, at(1.22 + i * 0.09), 0.85, "memantul");
        if (p <= 0.002) continue;
        const x = 40 + i * (tileW + gap);
        const cx = x + tileW / 2;
        const cy = gridY + tileH / 2;
        ctx.save();
        ctx.globalAlpha *= clamp01(p * 2.2);
        ctx.translate(cx, cy);
        const s = 0.72 + 0.28 * p;
        ctx.scale(s, s);
        ctx.translate(-cx, -cy);
        drawRefPhoto(ctx, photoAt(sc, i, i + 1), x, gridY, tileW, tileH, { radius: 22 });
        ctx.restore();
      }
    }

    if (toggleFollow) drawClickCursor(sc, bx, by, clickAt, { from: [600, 1060], size: 64, tint: "#ffffff" });
    void H;
    closeScene(sc);
  },
});
