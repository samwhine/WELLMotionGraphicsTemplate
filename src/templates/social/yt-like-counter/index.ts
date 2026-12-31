import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { counterValueAt } from "../../_shared/counter-motion";
import { drawCounterNumber } from "../../_shared/counter-ui";
import { layoutGreenNumber } from "../../_shared/green-counter";
import {
  brandBadge,
  closeScene,
  drawClickCursor,
  drawHeart,
  drawThumb,
  inkOn,
  openScene,
  pressAmount,
  reveal,
  timeScale,
} from "../../_shared/social-kit";

export const ytLikeCounter: TemplateDef = defineTemplate({
  id: "yt-like-counter",
  name: "YouTube likes counter",
  category: "social",
  categoryLabel: "Social",
  description: "The row of YouTube-style Like / Dislike / Share buttons that the cursor clicks on then the like numbers scroll smoothly like an odometer.",
  schema: [
    { key: "title", label: "Video title", type: "text", group: "Content" },
    { key: "label", label: "Number labels", type: "text", group: "Content", placeholder: "Like it" },
    { key: "from", label: "Initial value", type: "number", group: "Content", min: 0, max: 100000000, step: 1 },
    { key: "to", label: "Final value", type: "number", group: "Content", min: 0, max: 100000000, step: 1 },
    { key: "prefix", label: "Prefix", type: "text", group: "Content" },
    { key: "suffix", label: "Suffix", type: "text", group: "Content" },
    { key: "separator", label: "Thousands separator (dot)", type: "boolean", group: "Content" },
    { key: "speed", label: "Calculation speed", type: "slider", group: "Motion", min: 0.5, max: 2, step: 0.05 },
    { key: "note", label: "Notes after completion", type: "text", group: "Content" },
    { key: "likeDemo", label: "The cursor presses Like", type: "boolean", group: "Motion" },
    { key: "showHeader", label: "Show the YouTube header", type: "boolean", group: "Content" },
    { key: "showUnderline", label: "Show the underline track", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#ff2d3a",
    title: "The secret to a smooth transition in 60 seconds",
    label: "Like it",
    from: 0,
    to: 128000,
    prefix: "",
    suffix: "",
    separator: true,
    speed: 1,
    note: "Thanks for liking!",
    likeDemo: true,
    showHeader: true,
    showUnderline: true,
    duration: 5.2,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1.18);
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.2);
    const at = (sec: number) => sec * ts;

    const title = str(c.params, "title", "").trim();
    const label = str(c.params, "label", "Like").trim().toUpperCase();
    const prefix = str(c.params, "prefix", "");
    const suffix = str(c.params, "suffix", "");
    const separator = c.params.separator !== false;
    const speed = Math.max(0.5, num(c.params, "speed", 1));
    const from = Math.round(num(c.params, "from", 0));
    const to = Math.round(num(c.params, "to", 128000));
    const note = str(c.params, "note", "").trim();
    const likeDemo = c.params.likeDemo !== false;
    const showHeader = bool(c.params, "showHeader", true);
    const showUnderline = bool(c.params, "showUnderline", true);
    const cx = W / 2;

    // Header: brand badge + name + live caption.
    if (showHeader) {
      const hIn = reveal(t, at(0.03), 0.42);
      ctx.save();
      ctx.globalAlpha *= hIn;
      ctx.translate(0, (1 - hIn) * -12);
      brandBadge(sc, "youtube", 92, 88, 32);
      drawText(ctx, "YouTube", 138, 76, { size: 31 * S, weight: 750, color: primary, baseline: "middle", maxWidth: 320 });
      drawText(ctx, "Like this video", 138, 112, { size: 22 * S, weight: 500, color: muted, baseline: "middle", maxWidth: 420 });
      // Live dot + "baru saja".
      const dotX = 866;
      const pulse = 0.65 + 0.35 * Math.sin(t * 5.5);
      fillCircle(ctx, dotX, 88, 9, withAlpha(accent, 0.35 * pulse + 0.25));
      fillCircle(ctx, dotX, 88, 5.5, accent);
      drawText(ctx, "baru saja", 948, 88, { size: 21 * S, weight: 600, color: muted, align: "right", baseline: "middle", maxWidth: 120 });
      ctx.restore();
    }

    // Video title.
    if (title) {
      const tIn = reveal(t, at(0.1), 0.45);
      ctx.save();
      ctx.globalAlpha *= tIn;
      ctx.translate(0, (1 - tIn) * 14);
      drawText(ctx, title, cx, 172, { size: 35 * S, weight: 750, color: primary, align: "center", baseline: "middle", maxWidth: 860 });
      ctx.restore();
    }

    // Action pills: Suka (hero), Tidak suka, Bagikan.
    const clickAt = at(1.05);
    const liked = likeDemo ? t >= clickAt : true;
    const likeP = likeDemo ? ease("expo-out", clamp01((t - clickAt) / 0.28)) : 1;
    const press = likeDemo ? pressAmount(t, clickAt) : 0;
    const burst = likeDemo ? Math.sin(clamp01((t - clickAt) / 0.42) * Math.PI) : 0;

    const pillH = 98;
    const pillY = 222;
    const gap = 20;
    const likeW = 312;
    const dislikeW = 250;
    const shareW = 220;
    const rowW = likeW + dislikeW + shareW + gap * 2;
    const startX = cx - rowW / 2;
    const likeX = startX;
    const likeCy = pillY + pillH / 2;

    const rowIn = reveal(t, at(0.16), 0.45);
    ctx.save();
    ctx.globalAlpha *= rowIn;
    ctx.translate(0, (1 - rowIn) * 18);

    // Like pill: base outline, then accent fill wipes in with a scale pop.
    ctx.save();
    ctx.translate(likeX + likeW / 2, likeCy);
    const likeScale = 1 + 0.07 * burst - 0.06 * press;
    ctx.scale(likeScale, likeScale);
    ctx.translate(-(likeX + likeW / 2), -likeCy);

    fillRR(ctx, likeX, pillY, likeW, pillH, pillH / 2, theme.surfaceSolid);
    strokeRR(ctx, likeX + 1, pillY + 1, likeW - 2, pillH - 2, pillH / 2 - 1, theme.border, Math.max(2, 2.4));
    if (likeP > 0.002) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(likeX - 4, pillY - 4, (likeW + 8) * likeP, pillH + 8);
      ctx.clip();
      fillRR(ctx, likeX, pillY, likeW, pillH, pillH / 2, accent);
      ctx.restore();
    }
    const likeInk = liked && likeP > 0.6 ? inkOn(accent) : primary;
    const thumbSize = 46 * S;
    const likeText = liked ? "Liked" : "Like";
    const likeTextSize = 31 * S;
    const likeTextW = measureWidth(ctx, likeText, likeTextSize, 750);
    const likeInnerW = thumbSize + 18 + likeTextW;
    const likeContentX = likeX + (likeW - likeInnerW) / 2;
    ctx.save();
    ctx.translate(likeContentX + thumbSize / 2, likeCy);
    const thumbPop = 1 + 0.2 * burst;
    ctx.scale(thumbPop, thumbPop);
    if (liked) drawThumb(ctx, 0, 0, thumbSize, likeInk, { up: true });
    else drawThumb(ctx, 0, 0, thumbSize, likeInk, { up: true, filled: false });
    ctx.restore();
    drawText(ctx, likeText, likeContentX + thumbSize + 18, likeCy + likeTextSize * 0.03, {
      size: likeTextSize,
      weight: 750,
      color: likeInk,
      baseline: "middle",
      maxWidth: likeW - 80,
    });
    ctx.restore();

    // Dislike pill.
    const dislikeX = likeX + likeW + gap;
    fillRR(ctx, dislikeX, pillY, dislikeW, pillH, pillH / 2, withAlpha(theme.surfaceSolid, 0.72));
    strokeRR(ctx, dislikeX + 1, pillY + 1, dislikeW - 2, pillH - 2, pillH / 2 - 1, theme.border, Math.max(2, 2.4));
    const dSize = 28 * S;
    const dText = "Don't like it";
    const dTextW = measureWidth(ctx, dText, dSize, 620);
    const dInner = 40 * S + 14 + dTextW;
    const dX = dislikeX + (dislikeW - dInner) / 2;
    drawThumb(ctx, dX + 20 * S, likeCy, 40 * S, muted, { up: false });
    drawText(ctx, dText, dX + 40 * S + 14, likeCy + dSize * 0.03, { size: dSize, weight: 620, color: muted, baseline: "middle", maxWidth: dislikeW - 60 });

    // Share pill.
    const shareX = dislikeX + dislikeW + gap;
    fillRR(ctx, shareX, pillY, shareW, pillH, pillH / 2, withAlpha(theme.surfaceSolid, 0.72));
    strokeRR(ctx, shareX + 1, pillY + 1, shareW - 2, pillH - 2, pillH / 2 - 1, theme.border, Math.max(2, 2.4));
    const sSize = 28 * S;
    const sText = "Share";
    const sTextW = measureWidth(ctx, sText, sSize, 620);
    const sInner = 38 * S + 14 + sTextW;
    const sX = shareX + (shareW - sInner) / 2;
    drawGlyph(ctx, "share", sX + 19 * S, likeCy, 38 * S, muted, Math.max(2.6, 3.2 * S));
    drawText(ctx, sText, sX + 38 * S + 14, likeCy + sSize * 0.03, { size: sSize, weight: 620, color: muted, baseline: "middle", maxWidth: shareW - 60 });
    ctx.restore();

    // Click ripple around the like pill.
    if (likeDemo && t >= clickAt && t < clickAt + 0.6) {
      const rp = ease("ease-out", clamp01((t - clickAt) / 0.6));
      ctx.save();
      ctx.globalAlpha *= (1 - rp) * 0.55;
      strokeRR(
        ctx,
        likeX - 16 * rp,
        pillY - 16 * rp,
        likeW + 32 * rp,
        pillH + 32 * rp,
        pillH / 2 + 16 * rp,
        accent,
        Math.max(2, 4 * (1 - rp)),
      );
      ctx.restore();
    }

    // Spark bursts near the like pill on click.
    if (likeDemo && t >= clickAt && t < clickAt + 0.55) {
      const bp = ease("expo-out", clamp01((t - clickAt) / 0.55));
      const fade = 1 - clamp01((t - clickAt - 0.28) / 0.27);
      const s = 11 * S * (0.6 + 0.8 * bp);
      ctx.save();
      ctx.globalAlpha *= fade;
      drawHeart(ctx, likeX - 6 - 10 * bp, pillY + 8 - 6 * bp, s * 1.5, { filled: true, color: accent });
      drawHeart(ctx, likeX + likeW + 10 + 12 * bp, pillY + pillH - 4 + 8 * bp, s, { filled: true, color: accent });
      drawHeart(ctx, likeX + likeW - 26 + 8 * bp, pillY - 12 - 10 * bp, s * 0.8, { filled: true, color: accent });
      ctx.restore();
    }

    // Label above the rolling number.
    const labelIn = reveal(t, at(0.24), 0.42);
    if (label) {
      drawText(ctx, label, cx, 392, {
        size: 25 * S,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
        tracking: 3.6 * S,
        alpha: labelIn,
        maxWidth: 820,
      });
    }

    // Rolling odometer number.
    const lay = layoutGreenNumber(ctx, {
      cx,
      cy: 512,
      maxW: 840,
      maxSize: Math.min(178 * S, H * 0.24),
      prefix,
      suffix,
      from,
      to,
      separator,
      weight: 800,
      auxScale: 0.46,
      gapScale: 0.07,
    });
    const countStart = likeDemo ? clickAt + 0.06 : 0.14;
    const dur = Math.max(0.5, Math.min(Math.max(0.4, avail - countStart - 0.3), 2.3 / speed));
    const rawP = clamp01((t - countStart) / dur);
    const value = counterValueAt(from, to, ease("ease-out", rawP));
    const numIn = reveal(t, at(0.2), 0.42);
    ctx.save();
    ctx.globalAlpha *= numIn;
    drawCounterNumber(ctx, {
      slots: lay.slots,
      value,
      cx: lay.numberCx,
      cy: 512,
      size: lay.size,
      digitW: lay.digitW,
      sepW: lay.sepW,
      direction: to >= from ? 1 : -1,
      style: {
        color: primary,
        separatorColor: accent,
        weight: 800,
      },
    });
    // Prefix / suffix at the aux size.
    const auxSize = lay.auxSize;
    const paintAux = (text: string, x: number, w: number): void => {
      if (!text || w <= 0) return;
      drawText(ctx, text, x + w / 2, 512 + auxSize * 0.03, {
        size: auxSize,
        weight: 800,
        color: accent,
        align: "center",
        baseline: "middle",
      });
    };
    paintAux(prefix, lay.prefixX, lay.prefixW);
    paintAux(suffix, lay.suffixX, lay.suffixW);
    ctx.restore();

    // Underline that fills with the count progress.
    if (showUnderline) {
      const lineP = ease("ease-out", rawP);
      const maxLineW = Math.min(lay.totalW * 0.52, 560);
      const lineH = 10;
      const lineY = 648;
      fillRR(ctx, cx - maxLineW / 2, lineY - lineH / 2, maxLineW, lineH, lineH / 2, withAlpha(primary, 0.12));
      if (lineP > 0.002) {
        fillRR(ctx, cx - maxLineW / 2, lineY - lineH / 2, Math.max(lineH, maxLineW * lineP), lineH, lineH / 2, accent);
      }
    }

    // Note appears when the counter lands.
    const completeAt = countStart + dur;
    if (note) {
      const np = ease("expo-out", clamp01((t - completeAt - 0.05) / 0.42));
      if (np > 0.002) {
        drawText(ctx, note, cx, 730 + (1 - np) * 14, {
          size: 25 * S,
          weight: 600,
          color: muted,
          align: "center",
          baseline: "middle",
          alpha: np,
          maxWidth: 840,
        });
      }
    }

    if (likeDemo) {
      drawClickCursor(sc, likeX + likeW - 78, likeCy + 12, clickAt, { from: [820, 520], size: 62, tint: accent });
    }
    closeScene(sc);
  },
});
