import { clamp01, ease } from "../../../engine/easing";
import {
  drawParagraph,
  drawText,
  fillRR,
  measureWidth,
  strokeRR,
  withAlpha,
  wrapLines,
} from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { avatarImg, closeScene, openScene, pop, reveal, socialAvatar, timeScale } from "../../_shared/social-kit";

export const quoteCard: TemplateDef = defineTemplate({
  id: "quote-card",
  name: "Quote card",
  category: "title",
  categoryLabel: "Title",
  description: "Elegant quote card with large quotation marks, graduated text, accent line and author identity.",
  schema: [
    { key: "quote", label: "Quote", type: "textarea", group: "Content" },
    { key: "author", label: "Author", type: "text", group: "Content" },
    { key: "role", label: "Position / description", type: "text", group: "Content" },
    { key: "avatar", label: "Author's photo (optional)", type: "image", group: "Content" },
    { key: "showMark", label: "Large quotation mark", type: "boolean", group: "Style" },
    {
      key: "barPos",
      label: "Accent bar position",
      type: "select",
      group: "Style",
      options: [
        { value: "left", label: "Left side" },
        { value: "top", label: "Top edge" },
        { value: "bottom", label: "Bottom edge" },
      ],
    },
  ],
  defaults: {
    quote: "Good design not only looks beautiful, but makes people feel clear.",
    author: "Raka Mahendra",
    role: "Motion Designer",
    avatar: "",
    showMark: true,
    barPos: "left",
    duration: 6,
    enter: "fade",
    exit: "fade",
    enterDur: 0.45,
    exitDur: 0.4,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.38 : 0.86, { panel: true, maxW: 0.9, maxH: 0.88 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted } = sc;
    const ts = timeScale(avail, 3.2);
    const at = (s: number) => s * ts;
    const quote = str(c.params, "quote", "").trim();
    const author = str(c.params, "author", "Anonim").trim();
    const role = str(c.params, "role", "").trim();
    const img = avatarImg(sc, "avatar");
    const showMark = bool(c.params, "showMark", true);
    const barPos = str(c.params, "barPos", "left");

    // Accent bar on the chosen edge of the card; it grows in from zero.
    const pBar = ease("expo-out", clamp01(t / at(0.5)));
    if (barPos === "top") fillRR(ctx, 0, 0, W * pBar, 12 * S, 0, accent);
    else if (barPos === "bottom") fillRR(ctx, W * (1 - pBar), H - 12 * S, W * pBar, 12 * S, 0, accent);
    else fillRR(ctx, 0, 0, 12 * S, H * pBar, 0, accent);

    const pad = 86;
    const contentW = W - pad - 76;

    // Big opening quote mark.
    const qmPop = pop(sc, at(0.04), 0.8, "memantul");
    if (qmPop > 0.002 && showMark) {
      ctx.save();
      ctx.globalAlpha *= clamp01(qmPop * 2);
      ctx.translate(pad, pad * 0.72);
      const qs = 0.8 + 0.2 * Math.min(1.08, qmPop);
      ctx.scale(qs, qs);
      drawText(ctx, "“", 0, 0, { size: 170 * S, weight: 700, color: accent, baseline: "top" });
      ctx.restore();
    }

    // Measure quote and author to center the block vertically in the lower area.
    const qSize = (land ? 40 : 42) * S;
    const qLH = qSize * 1.34;
    const qLines = wrapLines(ctx, quote, contentW, qSize, 550);
    const qShown = qLines.slice(0, 6);
    const qH = qShown.length * qLH;
    const authorH = 86 * S;
    const gap = 34 * S;
    const totalH = qH + gap + authorH;
    const areaTop = pad * 2.05;
    const startY = Math.max(areaTop, areaTop + (H - areaTop - 58 - totalH) / 2);

    // Quote lines slide up with a small stagger.
    for (let i = 0; i < qShown.length; i++) {
      const lp = ease("expo-out", clamp01((t - at(0.2 + i * 0.075)) / 0.45));
      if (lp <= 0.002) continue;
      drawText(ctx, qShown[i], pad, startY + i * qLH + (1 - lp) * 22, {
        size: qSize,
        weight: 550,
        color: primary,
        baseline: "top",
        maxWidth: contentW,
        alpha: lp,
      });
    }

    // Divider + author row.
    const dY = startY + qH + gap * 0.42;
    const dP = ease("expo-out", clamp01((t - at(0.5)) / 0.45));
    if (dP > 0.001) {
      fillRR(ctx, pad, dY, 64 * S * dP, 5 * S, 2.5 * S, accent);
    }
    const aP = reveal(t, at(0.58), 0.45);
    if (aP > 0.002) {
      const rowY = startY + qH + gap + authorH / 2 - 6 * S;
      ctx.save();
      ctx.globalAlpha *= aP;
      ctx.translate(0, (1 - aP) * 16);
      if (img) {
        socialAvatar(ctx, pad + 38 * S, rowY, 38 * S, { img, name: author, accent });
        strokeRR(ctx, pad + 1.5 * S, rowY - 36.5 * S, 73 * S, 73 * S, 36.5 * S, withAlpha(accent, 0.5), 2);
      } else {
        const g = ctx.createLinearGradient(pad, rowY - 38 * S, pad + 76 * S, rowY + 38 * S);
        g.addColorStop(0, accent);
        g.addColorStop(1, withAlpha(accent, 0.55));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pad + 38 * S, rowY, 38 * S, 0, Math.PI * 2);
        ctx.fill();
        drawText(ctx, author.slice(0, 1).toUpperCase(), pad + 38 * S, rowY + 2 * S, {
          size: 34 * S,
          weight: 700,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
        });
      }
      const tx = pad + 96 * S;
      const tw = contentW - 96 * S;
      drawText(ctx, author, tx, rowY - (role ? 15 * S : 0), {
        size: 30 * S,
        weight: 650,
        color: primary,
        baseline: "middle",
        maxWidth: tw,
      });
      if (role) {
        drawText(ctx, role, tx, rowY + 22 * S, {
          size: 22 * S,
          weight: 500,
          color: muted,
          baseline: "middle",
          maxWidth: tw,
        });
      }
      ctx.restore();
    }

    void drawParagraph;
    void measureWidth;
    void H;
    closeScene(sc);
  },
});
