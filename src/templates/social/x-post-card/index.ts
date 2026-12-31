import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillCircle, fillRR, measureWidth } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  closeScene,
  drawBars,
  drawClickCursor,
  drawHeart,
  drawRefPhoto,
  drawReplyArrow,
  drawRepost,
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
  verifiedBadge,
} from "../../_shared/social-kit";

export const xPostCard: TemplateDef = defineTemplate({
  id: "x-post-card",
  name: "Post X",
  category: "social",
  categoryLabel: "Sosmed",
  description: "Post X dengan teks, foto, baris aksi balas/repost/suka/tayangan, dan kursor yang menyukai postingan.",
  schema: [
    { key: "avatar", label: "Foto avatar (opsional)", type: "image", group: "Konten" },
    { key: "name", label: "Nama tampilan", type: "text", group: "Konten" },
    { key: "username", label: "Username", type: "text", group: "Konten" },
    { key: "verified", label: "Centang terverifikasi", type: "boolean", group: "Konten" },
    { key: "text", label: "Isi postingan", type: "textarea", group: "Konten" },
    { key: "time", label: "Waktu posting", type: "text", group: "Konten", placeholder: "2 j" },
    { key: "likes", label: "Jumlah suka", type: "number", group: "Konten", min: 0, max: 99999999, step: 1 },
    { key: "reposts", label: "Jumlah repost", type: "number", group: "Konten", min: 0, max: 9999999, step: 1 },
    { key: "comments", label: "Jumlah balasan", type: "number", group: "Konten", min: 0, max: 9999999, step: 1 },
    { key: "views", label: "Tayangan", type: "number", group: "Konten", min: 0, max: 999999999, step: 100 },
    { key: "withPhoto", label: "Tampilkan foto", type: "boolean", group: "Konten" },
    { key: "photo", label: "Foto postingan", type: "image", group: "Konten" },
    { key: "likeDemo", label: "Kursor menyukai postingan", type: "boolean", group: "Gerak" },
  ],
  defaults: {
    style: "light",
    accent: "#1d9bf0",
    avatar: "",
    name: "Raka Mahendra",
    username: "@raka.frames",
    verified: true,
    text: "Baru selesai bikin sistem gerak yang bisa dipakai ulang untuk semua konten. Sekali atur, tinggal ganti cerita.",
    time: "2 j",
    likes: 1280,
    reposts: 96,
    comments: 42,
    views: 48200,
    withPhoto: true,
    photo: "",
    likeDemo: true,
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
    const sc = openScene(c, 0.95);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.1);
    const at = (sec: number) => sec * ts;
    const name = str(c.params, "name", "Raka Mahendra");
    const username = normalizeHandle(str(c.params, "username", "raka.frames"));
    const verified = bool(c.params, "verified", true);
    const text = str(c.params, "text", "");
    const time = str(c.params, "time", "2 j");
    const likes = num(c.params, "likes", 1280);
    const reposts = num(c.params, "reposts", 96);
    const comments = num(c.params, "comments", 42);
    const views = num(c.params, "views", 48200);
    const withPhoto = c.params.withPhoto !== false;
    const likeDemo = c.params.likeDemo !== false;

    // Header.
    const hIn = reveal(t, at(0.04), 0.42);
    ctx.save();
    ctx.globalAlpha *= hIn;
    socialAvatar(ctx, 88, 92, 36, { img: avatarImg(sc), name, accent });
    const nw = drawText(ctx, name, 142, 74, { size: 31 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 480 });
    if (verified) verifiedBadge(ctx, 142 + nw + 18 * S, 74, 13 * S, accent);
    const handleW = drawText(ctx, username, 142, 112, { size: 24 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 420 });
    drawText(ctx, `· ${time}`, 142 + handleW + 12 * S, 112, { size: 24 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 160 });
    drawGlyph(ctx, "more", 932, 92, 38, muted, 4);
    ctx.restore();

    // Body text.
    const bodyIn = reveal(t, at(0.14), 0.46);
    const bodySize = 37 * S;
    const bodyY = 182;
    let bodyH = 0;
    if (bodyIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= bodyIn;
      ctx.translate(0, (1 - bodyIn) * 18);
      bodyH = drawParagraph(ctx, text, 56, bodyY, {
        size: bodySize,
        weight: 450,
        color: primary,
        maxWidth: 888,
        lineHeight: bodySize * 1.32,
        maxLines: 5,
      });
      ctx.restore();
    } else {
      bodyH = bodySize * 1.32 * 2;
    }

    // Photo.
    const photoY = bodyY + bodyH + 34;
    const photoH = withPhoto ? 372 : 0;
    if (withPhoto) {
      const pIn = pop(sc, at(0.22), 0.9, "lembut");
      if (pIn > 0.002) {
        const ph = photoH;
        ctx.save();
        ctx.globalAlpha *= clamp01(pIn * 2.2);
        const cx = W / 2;
        const cy = photoY + ph / 2;
        ctx.translate(cx, cy);
        ctx.scale(0.9 + 0.1 * Math.min(1.03, pIn), 0.9 + 0.1 * Math.min(1.03, pIn));
        ctx.translate(-cx, -cy);
        drawRefPhoto(ctx, photoAt(sc, 0), 56, photoY, 888, ph, { radius: 28 });
        ctx.restore();
      }
    }

    // Action row.
    const ay = photoY + photoH + (withPhoto ? 64 : 70);
    const clickAt = at(1.12);
    const liked = likeDemo && t >= clickAt;
    const likeP = likeDemo ? ease("expo-out", clamp01((t - clickAt) / 0.24)) : 0;
    const press = pressAmount(t, clickAt);
    const likeX = 448;
    const likeBurst = 1 + 0.3 * Math.sin(Math.min(1, likeP) * Math.PI);

    ctx.save();
    ctx.globalAlpha *= reveal(t, at(0.34), 0.4);
    // Reply
    drawReplyArrow(ctx, 78, ay, 34 * S, muted);
    drawText(ctx, formatCompact(comments), 106, ay + 1, { size: 23 * S, weight: 550, color: muted, baseline: "middle", maxWidth: 110 });
    // Repost
    drawRepost(ctx, 244, ay, 34 * S, muted);
    drawText(ctx, formatCompact(reposts), 272, ay + 1, { size: 23 * S, weight: 550, color: muted, baseline: "middle", maxWidth: 110 });
    // Like
    ctx.save();
    ctx.translate(likeX, ay + 2 * S);
    ctx.scale(likeBurst * (1 - 0.08 * press), likeBurst * (1 - 0.08 * press));
    if (liked) drawHeart(ctx, 0, 0, 36 * S, { filled: true, color: "#f91880" });
    else drawHeart(ctx, 0, 0, 36 * S, { filled: false, stroke: muted });
    ctx.restore();
    drawText(ctx, formatCompact(likes + (liked ? 1 : 0)), likeX + 28, ay + 1, { size: 23 * S, weight: 550, color: liked ? "#f91880" : muted, baseline: "middle", maxWidth: 110 });
    // Views
    drawBars(ctx, 614, ay, 32 * S, muted);
    drawText(ctx, formatCompact(views), 640, ay + 1, { size: 23 * S, weight: 550, color: muted, baseline: "middle", maxWidth: 120 });
    // Bookmark + share
    drawGlyph(ctx, "bookmark", 862, ay, 34 * S, muted, 4);
    drawGlyph(ctx, "share", 926, ay, 34 * S, muted, 4);
    ctx.restore();

    // Metadata footer.
    fillRR(ctx, 56, ay + 56, 888, 1.5, 1, theme.border);
    const meta = `09.41 · 25 Des 2026 · ${formatThousands(views)} Tayangan`;
    drawText(ctx, meta, 56, ay + 92, { size: 22 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 760 });
    // tiny accent tick
    fillCircle(ctx, 872, ay + 92, 7 * S, accent);
    drawText(ctx, "X", 872, ay + 93, { size: 13 * S, weight: 800, color: "#ffffff", align: "center", baseline: "middle" });

    if (likeDemo) {
      drawClickCursor(sc, likeX + 2, ay + 8 * S, clickAt, { from: [700, fineY(photoY, photoH, ay)], size: 60, tint: "#f91880" });
    }
    void H;
    void measureWidth;
    closeScene(sc);
  },
});

function fineY(photoY: number, photoH: number, ay: number): number {
  return photoH > 0 ? photoY + photoH - 40 : ay + 70;
}
