import { clamp01, ease } from "../../../engine/easing";
import { drawParagraph, drawText, fillCircle, fillRR, measureWidth } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  brandBadge,
  closeScene,
  drawClickCursor,
  drawThumb,
  formatThousands,
  openScene,
  pop,
  pressAmount,
  readComments,
  reveal,
  socialAvatar,
  timeScale,
  tonePanel,
  verifiedBadge,
} from "../../_shared/social-kit";

const TIMES = ["2 hours ago", "6 hours ago", "1 day ago"];

export const ytComment: TemplateDef = defineTemplate({
  id: "yt-comment",
  name: "YouTube Comments",
  category: "social",
  categoryLabel: "Social",
  description: "YouTube comments section with pins, avatars, a cursor-clicked like button, and an add comment field.",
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
      defaultItem: { user: "user.name", text: "Keren!", likes: 12, verified: false },
    },
    { key: "pinFirst", label: "Pin the first comment", type: "boolean", group: "Content" },
    { key: "likeFirst", label: "The cursor likes the first comment", type: "boolean", group: "Motion" },
    { key: "sortLabel", label: "Sequence labels", type: "text", group: "Content" },
    { key: "showReply", label: "Show the Reply button", type: "boolean", group: "Content" },
    { key: "showInput", label: "Show the add comment field", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#FF0000",
    comments: [
      { user: "@dimas.pratama", text: "The explanation is very coherent, I understand straight away. Continue with the next content!", likes: 1240, verified: false },
      { user: "@sarah.kreatif", text: "The transition section at 3:20 is a winner.", likes: 386, verified: true },
      { user: "@bima.works", text: "Can you discuss easing springs in more depth?", likes: 94, verified: false },
    ],
    pinFirst: true,
    likeFirst: true,
    sortLabel: "Teratas",
    showReply: true,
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
    const sc = openScene(c, 0.86);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.1);
    const at = (sec: number) => sec * ts;
    const comments = readComments(c.params).slice(0, 4);
    const pinFirst = c.params.pinFirst !== false;
    const likeFirst = c.params.likeFirst !== false;
    const sortLabel = str(c.params, "sortLabel", "Teratas");
    const showReply = bool(c.params, "showReply", true);
    const showInput = bool(c.params, "showInput", true);

    // Header.
    brandBadge(sc, "youtube", 80, 82, 24);
    drawText(ctx, "Comments", 122, 83, { size: 32 * S, weight: 700, color: primary, baseline: "middle", maxWidth: 260 });
    const sortW = Math.max(170, Math.min(300, measureWidth(ctx, sortLabel, 22 * S, 600) + 76 * S));
    fillRR(ctx, 952 - sortW, 58, sortW, 48, 24, sc.light ? "#ececef" : "#1e2027");
    // sort bars icon
    for (let i = 0; i < 3; i++) fillRR(ctx, 952 - sortW + 22 * S, 74 + i * 6, 18 - i * 4, 3, 1.5, muted);
    drawText(ctx, sortLabel, 952 - sortW + 52 * S, 83, { size: 22 * S, weight: 600, color: primary, baseline: "middle", maxWidth: sortW - 70 * S });
    fillRR(ctx, 48, 126, 904, 2, 1, theme.border);

    const clickAt = at(1.0);
    const likeP = likeFirst ? ease("expo-out", clamp01((t - clickAt) / 0.24)) : 0;
    const press = pressAmount(t, clickAt);

    const top = 162;
    const rowH = 216;
    let clickY = 366;
    for (let i = 0; i < comments.length; i++) {
      const item = comments[i];
      const p = reveal(t, at(0.1 + i * 0.09), 0.42);
      if (p <= 0.002) continue;
      const y = top + i * rowH;
      const liked = likeFirst && i === 0 && t >= clickAt;
      const isPinned = pinFirst && i === 0;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate((1 - p) * 26, 0);

      socialAvatar(ctx, 88, y + 46, 36, { name: item.user, accent });
      const cleanHandle = item.user.startsWith("@") ? item.user : `@${item.user.replace(/\s+/g, "").toLowerCase()}`;
      const nw = drawText(ctx, cleanHandle, 140, y + (isPinned ? 44 : 26), { size: 23 * S, weight: 650, color: primary, baseline: "middle", maxWidth: 420 });
      if (item.verified) verifiedBadge(ctx, 140 + nw + 16 * S, y + (isPinned ? 44 : 26), 10.5 * S, "#8f96a3");
      if (isPinned) {
        // Pin chip above the handle.
        ctx.save();
        ctx.translate(140, y + 8);
        ctx.rotate(-0.5);
        fillRR(ctx, -7, -10, 14, 20, 3, muted);
        ctx.restore();
        drawText(ctx, "Disematkan oleh kreator", 162, y + 10, { size: 19 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 420 });
      }
      drawText(ctx, TIMES[i % TIMES.length], 140, y + (isPinned ? 76 : 58), { size: 20 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 220 });

      const bodyTop = y + (isPinned ? 96 : 86);
      const textH = drawParagraph(ctx, item.text, 140, bodyTop, {
        size: 27 * S,
        weight: 450,
        color: primary,
        maxWidth: 700,
        lineHeight: 36 * S,
        maxLines: 2,
      });

      // Action row.
      const ay = bodyTop + textH + 34;
      if (i === 0) clickY = ay;
      const likeScale = liked ? 1 + 0.3 * Math.sin(Math.min(1, likeP) * Math.PI) : 1;
      ctx.save();
      ctx.translate(158, ay);
      ctx.scale(likeScale, likeScale);
      if (liked) {
        drawThumb(ctx, 0, 0, 34 * S, accent, { filled: true, up: true });
      } else {
        drawThumb(ctx, 0, 0, 34 * S, primary, { filled: false, up: true });
      }
      ctx.restore();
      drawText(ctx, formatThousands(item.likes + (liked ? 1 : 0)), 186, ay + 1, { size: 23 * S, weight: 600, color: liked ? accent : muted, baseline: "middle", maxWidth: 130 });
      if (showReply) {
        drawThumb(ctx, 300, ay, 34 * S, primary, { filled: false, up: false });
        drawText(ctx, "Reply", 358, ay, { size: 23 * S, weight: 650, color: muted, baseline: "middle", maxWidth: 160 });
      }

      if (i < comments.length - 1) fillRR(ctx, 140, y + rowH - 36, 770, 1.5, 1, theme.border);
      ctx.restore();
    }

    // Add comment bar.
    const barIn = reveal(t, at(0.44), 0.45);
    if (showInput && barIn > 0.002) {
      const barY = H - 190;
      ctx.save();
      ctx.globalAlpha *= barIn;
      socialAvatar(ctx, 88, barY + 48, 34, { name: "You", accent });
      drawText(ctx, "Add a comment...", 144, barY + 48, { size: 26 * S, weight: 450, color: muted, baseline: "middle", maxWidth: 560 });
      fillRR(ctx, 144, barY + 76, 700, 2, 1, theme.border);
      tonePanel(sc, 876, barY + 18, 76, 60, 30);
      drawThumb(ctx, 914, barY + 48, 30 * S, accent, { filled: true, up: true });
      ctx.restore();
    }

    if (likeFirst) drawClickCursor(sc, 158, clickY + 6, clickAt, { from: [560, 330], size: 58, tint: accent });
    void fillCircle;
    void pop;
    void press;
    void W;
    closeScene(sc);
  },
});
