import { ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillRR, linearGradient, measureWidth, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

export const collageReel: TemplateDef = defineTemplate({
  id: "reel",
  omitFields: ["color"],
  name: "Full screen reel",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Vertical reel 9:16: photos slide up one by one with a caption, account name, and a video app-style like-comment rail.",
  minPhotos: 2,
  maxPhotos: 8,
  schema: [
    ...photoFields(8, 2, false, ["photoStagger", "kenBurns"]),
    { key: "handle", label: "Account name", type: "text", group: "Content" },
    { key: "caption", label: "Description", type: "textarea", group: "Content" },
    { key: "track", label: "Music", type: "text", group: "Content" },
    { key: "likes", label: "Likes", type: "text", group: "Content" },
    { key: "comments", label: "Comments", type: "text", group: "Content" },
    { key: "follow", label: "Follow button (optional)", type: "text", group: "Content", placeholder: "Follow" },
    { key: "verified", label: "Verified badge", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    ratio: "9:16",
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 34,
    handle: "@studio.motion",
    caption: "One afternoon, many stories.",
    track: "Golden Hour · Sinta Prameswari",
    likes: "12.4k",
    comments: "318",
    follow: "",
    verified: false,
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 8);
    const n = photos.length;
    if (n === 0) return;
    const radius = Math.max(0, Number(params.radius) || 34) * u;
    const handle = str(params, "handle", "@studio.motion");
    const caption = str(params, "caption", "").trim();
    const track = str(params, "track", "").trim();
    const likes = str(params, "likes", "12.4k");
    const comments = str(params, "comments", "318");
    const follow = str(params, "follow", "").trim();
    const verified = bool(params, "verified", false);
    const fs = fontScale(params);

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const areaX = safe.x + margin;
    const areaY = safe.y + margin;
    const areaW = safe.w - margin * 2;
    const areaH = safe.h - margin * 2;
    const cardW = Math.min(areaW, areaH * 0.5625);
    const cardH = Math.min(areaH, cardW / 0.5625);
    const cardX = areaX + (areaW - cardW) / 2;
    const cardY = areaY + (areaH - cardH) / 2;

    const timing = contentTiming(c);
    const total = Math.max(0.3, timing.avail);
    const raw = (Math.max(0, timing.local) / total) * n;
    const i = Math.min(n - 1, Math.floor(raw));
    const frac = raw - i;
    // Slide terakhir berhenti di tempat (tidak ada geser keluar setelahnya).
    const tr = i >= n - 1 || frac < 0.82 ? 0 : ease("expo-out", (frac - 0.82) / 0.18);
    const k = cardW / 540;

    ctx.save();
    roundRectPath(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.clip();

    for (const idx of [i, i + 1]) {
      if (idx < 0 || idx >= n) continue;
      const top = cardY + (idx - i - tr) * (cardH + 30 * u);
      if (top > cardY + cardH) continue;
      drawPhotoInSlot(ctx, assets, photos[idx], cardX, top, cardW, cardH, 1, "zoom", 0);

      // Bottom legibility gradient.
      const grad = linearGradient(ctx, 0, top + cardH * 0.5, 0, top + cardH, [
        [0, "rgba(0,0,0,0)"],
        [1, "rgba(0,0,0,0.72)"],
      ]);
      ctx.fillStyle = grad;
      ctx.fillRect(cardX, top + cardH * 0.5, cardW, cardH * 0.5);

      // Right action rail.
      const railX = cardX + cardW - 44 * k;
      const railY = top + cardH - 330 * k;
      const rail = (slot: number, glyph: "heart" | "comment" | "share", label: string): void => {
        const cy = railY + slot * 96 * k;
        drawGlyph(ctx, glyph, railX, cy, 44 * k, "#ffffff", 4);
        if (label) {
          drawText(ctx, label, railX, cy + 42 * k, {
            size: 20 * k * fs,
            weight: 600,
            color: "#ffffff",
            align: "center",
            baseline: "middle",
            maxWidth: 96 * k,
          });
        }
      };
      rail(0, "heart", likes);
      rail(1, "comment", comments);
      rail(2, "share", "");

      // Bottom text block.
      const bx = cardX + 28 * k;
      const by = top + cardH - 178 * k;
      const textW = cardW - 28 * k - 110 * k;
      const followSize = 19 * k * fs;
      const followH = 40 * k;
      const followW = follow ? Math.min(textW * 0.45, measureWidth(ctx, follow, followSize, 700) + 36 * k) : 0;
      const badgeR = Math.max(9 * k, 15 * k);
      let handleMaxW = textW;
      if (followW > 0) handleMaxW -= followW + 16 * k;
      if (verified) handleMaxW -= badgeR * 2.5;
      const handleW = drawText(ctx, handle, bx, by, {
        size: 31 * k * fs,
        weight: 700,
        color: "#ffffff",
        baseline: "middle",
        maxWidth: Math.max(20 * k, handleMaxW),
      });
      if (verified) {
        const badgeX = bx + handleW + badgeR * 1.3;
        ctx.save();
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(badgeX, by, badgeR, 0, Math.PI * 2);
        ctx.fill();
        drawGlyph(ctx, "check", badgeX, by, badgeR * 1.4, "#ffffff", Math.max(2, 2.6 * k));
        ctx.restore();
      }
      if (followW > 0) {
        const fx = bx + textW - followW;
        const fy = by - followH / 2;
        fillRR(ctx, fx, fy, followW, followH, followH / 2, "rgba(255,255,255,0.16)");
        ctx.save();
        ctx.strokeStyle = withAlpha("#ffffff", 0.78);
        ctx.lineWidth = Math.max(1, 1.6 * k);
        roundRectPath(ctx, fx, fy, followW, followH, followH / 2);
        ctx.stroke();
        ctx.restore();
        drawText(ctx, follow, fx + followW / 2, by + 0.5 * k, {
          size: followSize,
          weight: 700,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
          maxWidth: followW - 18 * k,
        });
      }
      if (caption) {
        drawText(ctx, caption, bx, by + 44 * k, {
          size: 24 * k * fs,
          weight: 500,
          color: "rgba(255,255,255,0.92)",
          baseline: "middle",
          maxWidth: textW,
        });
      }
      if (track) {
        const ty = by + (caption ? 92 * k : 44 * k);
        drawGlyph(ctx, "volume", bx + 14 * k, ty, 26 * k, "rgba(255,255,255,0.88)", 3);
        drawText(ctx, track, bx + 38 * k, ty, {
          size: 21 * k * fs,
          weight: 500,
          color: "rgba(255,255,255,0.88)",
          baseline: "middle",
          maxWidth: textW - 40 * k,
        });
      }
    }
    ctx.restore();
  },
});
