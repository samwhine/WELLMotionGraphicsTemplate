import { clamp01, ease } from "../../../engine/easing";
import { drawCheck, drawParagraph, drawText, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  brandBadge,
  closeScene,
  drawClickCursor,
  formatCompact,
  normalizeHandle,
  openScene,
  pop,
  pressAmount,
  readAccounts,
  reveal,
  socialAvatar,
  timeScale,
  tonePanel,
  verifiedBadge,
} from "../../_shared/social-kit";

export const xFollow: TemplateDef = defineTemplate({
  id: "x-follow",
  name: "Follow account X",
  category: "social",
  categoryLabel: "Social",
  description: "A list of X account suggestions with avatar, bio, number of followers, and a Follow button that changes to Following when the cursor clicks.",
  schema: [
    {
      key: "accounts",
      label: "Register account",
      type: "list",
      group: "Content",
      minItems: 1,
      maxItems: 4,
      itemLabelKey: "name",
      itemFields: [
        { key: "name", label: "Display name", type: "text" },
        { key: "handle", label: "Username", type: "text", placeholder: "@account" },
        { key: "bio", label: "Bio", type: "textarea" },
        { key: "followers", label: "Followers", type: "number", min: 0, max: 999999999, step: 100 },
        { key: "verified", label: "Verified", type: "boolean" },
      ],
      defaultItem: { name: "New Account", handle: "@akunbaru", bio: "Content creator.", followers: 1200, verified: false },
    },
    { key: "followLabel", label: "Follow button text", type: "text", group: "Content" },
    { key: "followingLabel", label: "Text after following", type: "text", group: "Content" },
    { key: "clickFirst", label: "The cursor follows the first account", type: "boolean", group: "Motion" },
    { key: "showBio", label: "Show bio", type: "boolean", group: "Content" },
    { key: "showFollowers", label: "Show follower count", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#1d9bf0",
    accounts: [
      {
        name: "Nadia Kusuma",
        handle: "@nadia.motion",
        bio: "Motion designer. Create smooth transitions and visual stories.",
        followers: 24800,
        verified: true,
      },
      {
        name: "Dimas Pratama",
        handle: "@dimas.edits",
        bio: "Video editor & colorist. Share presets and breakdowns.",
        followers: 8300,
        verified: false,
      },
      {
        name: "Motion Studio",
        handle: "@studiogerak",
        bio: "Motion graphics tutorials every week.",
        followers: 184000,
        verified: true,
      },
      {
        name: "Sarah Creative",
        handle: "@sarah.kreatif",
        bio: "Illustrator & character designer.",
        followers: 12400,
        verified: false,
      },
    ],
    followLabel: "Follow",
    followingLabel: "Following",
    clickFirst: true,
    showBio: true,
    showFollowers: true,
    duration: 6,
    enter: "slide-up",
    enterDur: 0.55,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.15,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.78);
    const { ctx, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.6);
    const at = (sec: number) => sec * ts;

    const accounts = readAccounts(c.params, "accounts").slice(0, 4);
    const followLabel = str(c.params, "followLabel", "Follow");
    const followingLabel = str(c.params, "followingLabel", "Following");
    const clickFirst = c.params.clickFirst !== false;
    const showBio = bool(c.params, "showBio", true);
    const showFollowers = bool(c.params, "showFollowers", true);

    // Header.
    const hIn = reveal(t, at(0.03), 0.42);
    ctx.save();
    ctx.globalAlpha *= hIn;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    brandBadge(sc, "x", 80, 86, 30);
    ctx.restore();
    drawText(ctx, "Recommended for you", 128, 76, { size: 33 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 620 });
    drawText(ctx, "Who to follow", 128, 112, { size: 23 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 620 });
    drawText(ctx, "All", 952, 90, { size: 23 * S, weight: 650, color: accent, align: "right", baseline: "middle", maxWidth: 160 });
    ctx.restore();

    const top = 158;
    const rowH = 268;
    const rowBoxH = rowH - 18;
    const clickAt = at(1.25);
    const press = pressAmount(t, clickAt);
    const fp = clickFirst ? ease("expo-out", clamp01((t - clickAt) / 0.24)) : 0;

    for (let i = 0; i < accounts.length; i++) {
      const a = accounts[i];
      const p = reveal(t, at(0.1 + i * 0.1), 0.45);
      if (p <= 0.002) continue;
      const ry = top + i * rowH;
      const handle = normalizeHandle(a.handle);
      const isFirst = i === 0;

      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(0, (1 - p) * 26);

      tonePanel(sc, 40, ry, 920, rowBoxH, 32);

      // Avatar.
      const avIn = pop(sc, at(0.16 + i * 0.1), 0.9, "memantul");
      if (avIn > 0.002) {
        ctx.save();
        ctx.globalAlpha *= clamp01(avIn * 2.2);
        const avx = 120;
        const avy = ry + 92;
        ctx.translate(avx, avy);
        const s = 0.72 + 0.28 * Math.min(1.08, avIn);
        ctx.scale(s, s);
        ctx.translate(-avx, -avy);
        socialAvatar(ctx, avx, avy, 46, {
          img: avatarImg(sc),
          name: a.name,
          accent,
          ring: sc.light ? "#ffffff" : theme.isGlass ? "rgba(255,255,255,0.1)" : theme.surface2,
          ringWidth: 4,
        });
        ctx.restore();
      }

      // Name + badge + handle + followers + bio.
      const nw = drawText(ctx, a.name, 198, ry + 52, { size: 32 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 430 });
      if (a.verified) verifiedBadge(ctx, 198 + Math.min(nw, 430) + 22 * S, ry + 52, 12.5 * S, accent);
      drawText(ctx, handle, 198, ry + 88, { size: 24 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 420 });
      if (showFollowers) {
        drawText(ctx, `${formatCompact(a.followers)} pengikut`, 198, ry + 120, { size: 22 * S, weight: 550, color: primary, baseline: "middle", maxWidth: 420, alpha: 0.82 });
      }
      if (showBio) {
        drawParagraph(ctx, a.bio, 198, ry + 148, {
          size: 24 * S,
          weight: 450,
          color: muted,
          maxWidth: 520,
          lineHeight: 32 * S,
          maxLines: 2,
        });
      }

      // Follow button.
      const bx = 744;
      const by = ry + 34;
      const bw = 184;
      const bh = 64;
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      const clicked = isFirst && clickFirst && t >= clickAt;
      const btnP = isFirst ? fp : 0;
      ctx.save();
      ctx.translate(cx, cy);
      const bounce = clicked ? 0.045 * Math.max(0, 1 - Math.abs(t - clickAt - 0.14) / 0.16) : 0;
      const bs = 1 - (isFirst ? 0.05 * press : 0) + bounce;
      ctx.scale(bs, bs);
      ctx.translate(-cx, -cy);

      // Fill state.
      fillRR(ctx, bx, by, bw, bh, 32, clicked ? theme.surface : accent);
      if (btnP > 0.001) {
        ctx.save();
        ctx.globalAlpha *= btnP;
        strokeRR(ctx, bx + 1, by + 1, bw - 2, bh - 2, 31, withAlpha(primary, 0.36), 2);
        ctx.restore();
      }
      if (btnP < 0.66) {
        drawText(ctx, followLabel, cx, cy + 1, {
          size: 25 * S,
          weight: 700,
          color: clicked ? primary : "#ffffff",
          align: "center",
          baseline: "middle",
          maxWidth: bw - 36,
          alpha: 1 - clamp01(btnP / 0.5),
        });
      }
      if (btnP > 0.3) {
        const label = followingLabel;
        const tw = Math.min(measureWidth(ctx, label, 23 * S, 650), bw - 64);
        const total = 22 * S + 10 * S + tw;
        const sx = cx - total / 2;
        ctx.save();
        ctx.globalAlpha *= clamp01((btnP - 0.3) / 0.5);
        drawCheck(ctx, sx + 11 * S, cy, 22 * S, primary, 3.6 * S);
        drawText(ctx, label, sx + 22 * S + 10 * S, cy + 1, {
          size: 23 * S,
          weight: 650,
          color: primary,
          baseline: "middle",
          maxWidth: tw + 10,
        });
        ctx.restore();
      }
      ctx.restore();
      ctx.restore();
    }

    if (clickFirst && accounts.length > 0) {
      drawClickCursor(sc, 744 + 184 * 0.56, top + 34 + 38, clickAt, { from: [900, top + 170], size: 60, tint: "#ffffff" });
    }
    closeScene(sc);
  },
});
