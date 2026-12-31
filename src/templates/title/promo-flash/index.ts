import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, fontScale, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { drawSpark } from "../../_shared/design-kit";
import { tsInk } from "../../_shared/textsocial-ui";

export const promoFlash: TemplateDef = defineTemplate({
  id: "promo-flash",
  name: "Flash promo",
  category: "title",
  categoryLabel: "Title",
  description: "Tilted promo poster with big accent ribbons, giant bouncing discount numbers, dotted coupon code pills, and sparkling stars.",
  schema: [
    { key: "kicker", label: "Kicker", type: "text", group: "Content", placeholder: "PROMO TERBATAS" },
    { key: "value", label: "Large numbers/values", type: "text", group: "Content", placeholder: "50%" },
    { key: "headline", label: "Promo title", type: "text", group: "Content", placeholder: "DISCOUNT TODAY" },
    { key: "sub", label: "Subtitle", type: "text", group: "Content" },
    { key: "code", label: "Coupon code (optional)", type: "text", group: "Content", placeholder: "SAVE50" },
    { key: "note", label: "Small note", type: "text", group: "Content" },
    { key: "tilt", label: "Band tilt (degrees)", type: "slider", group: "Style", min: -8, max: 8, step: 0.5 },
    { key: "sparkles", label: "Sparkling stars", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#facc15",
    kicker: "LIMITED PROMOTION",
    value: "50%",
    headline: "DISCOUNT TODAY",
    sub: "For all selected products",
    code: "SAVE50",
    note: "Valid until the end of this month.",
    tilt: -4.5,
    sparkles: true,
    duration: 4.4,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const timing = contentTiming(c);
    if (timing.local <= 0) return;
    const { ctx, safe, u, params, theme } = c;
    const local = timing.local;
    const fs = fontScale(params);
    const accent = theme.accent;
    const ink = tsInk(accent);
    const primary = textColor(params, theme);
    const custom = str(params, "color", "").trim() !== "";
    const muted = custom ? withAlpha(primary, 0.62) : theme.muted;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + safe.h / 2;

    const kicker = str(params, "kicker", "").trim().toUpperCase();
    const value = str(params, "value", "").trim();
    const headline = str(params, "headline", "").trim().toUpperCase();
    const sub = str(params, "sub", "").trim();
    const code = str(params, "code", "").trim();
    const note = str(params, "note", "").trim();
    const tiltDeg = Math.min(8, Math.max(-8, num(params, "tilt", -4.5)));
    const sparkles = bool(params, "sparkles", true);

    const bandH = Math.min(safe.h * 0.48, 480 * u);
    const bandCenterY = cy - safe.h * 0.06;
    const rot = (tiltDeg * Math.PI) / 180;
    const bandReveal = ease("expo-out", clamp01(local / 0.45));
    const bandScale = 0.04 + 0.96 * bandReveal;

    // Tilted accent band + two thin stripes.
    ctx.save();
    ctx.translate(cx, bandCenterY);
    ctx.rotate(rot);
    const spanW = Math.hypot(c.width, c.height) * 1.15;
    ctx.save();
    ctx.scale(bandScale, 1);
    ctx.fillStyle = accent;
    ctx.fillRect(-spanW / 2, -bandH / 2, spanW, bandH);
    // Soft inner highlight along the top edge for a printed-poster feel.
    const stripeH = Math.max(5 * u, bandH * 0.018);
    ctx.fillStyle = accent;
    ctx.fillRect(-spanW / 2, -bandH / 2 - stripeH * 3.6, spanW, stripeH);
    ctx.fillRect(-spanW / 2, bandH / 2 + stripeH * 2.6, spanW, stripeH);
    ctx.restore();
    ctx.restore();

    // Content on the band, tilted with it.
    ctx.save();
    ctx.translate(cx, bandCenterY);
    ctx.rotate(rot);

    if (kicker) {
      const kIn = ease("expo-out", clamp01((local - 0.08) / 0.4));
      const kSize = Math.max(18 * u * fs, Math.min(safe.w * 0.03, 32 * u * fs));
      drawText(ctx, kicker, 0, -bandH * 0.355, {
        size: kSize,
        weight: 800,
        color: ink,
        align: "center",
        baseline: "middle",
        tracking: kSize * 0.18,
        alpha: kIn * 0.88,
        maxWidth: safe.w * 0.74,
      });
    }

    if (value) {
      const vSize = Math.min(safe.w * 0.34, bandH * 0.64, 380 * u) * fs;
      const sp = springProgress(local, 0.1, "memantul", 0.6);
      if (sp > 0.002) {
        const s = 0.55 + 0.45 * Math.min(1.1, sp);
        ctx.save();
        ctx.translate(0, bandH * 0.02);
        ctx.scale(s, s);
        drawText(ctx, value, 0, 0, {
          size: vSize,
          weight: 900,
          color: ink,
          align: "center",
          baseline: "middle",
          alpha: clamp01(sp * 3),
          maxWidth: safe.w * 0.78,
          tracking: -vSize * 0.02,
        });
        ctx.restore();
      }
    }

    if (headline) {
      const hIn = ease("expo-out", clamp01((local - 0.24) / 0.4));
      const hSize = Math.max(22 * u * fs, Math.min(safe.w * 0.06, bandH * 0.13, 68 * u * fs));
      drawText(ctx, headline, 0, bandH * 0.31 + (1 - hIn) * 16 * u, {
        size: hSize,
        weight: 800,
        color: ink,
        align: "center",
        baseline: "middle",
        alpha: hIn,
        maxWidth: safe.w * 0.78,
      });
    }
    ctx.restore();

    // Lower stack (not tilted) below the band's lowest edge.
    const tiltDrop = Math.tan(Math.abs(rot)) * (safe.w / 2);
    let y = bandCenterY + (bandH / 2) * Math.cos(rot) + tiltDrop + 24 * u;

    if (sub) {
      const subSize = Math.max(24 * u * fs, Math.min(safe.w * 0.045, 44 * u, safe.h * 0.055) * fs);
      const sp = ease("expo-out", clamp01((local - 0.34) / 0.42));
      if (sp > 0.002) {
        drawText(ctx, sub, cx, y + (1 - sp) * 16 * u, {
          size: subSize,
          weight: 700,
          color: primary,
          align: "center",
          baseline: "top",
          alpha: sp,
          maxWidth: safe.w * 0.82,
        });
      }
      y += subSize * 1.28;
    }

    if (code) {
      const cSize = Math.max(20 * u * fs, Math.min(safe.w * 0.036, 36 * u * fs));
      const cpy = y + 22 * u;
      const textW = measureWidth(ctx, code, cSize, 800) + code.length * cSize * 0.06;
      const pillW = Math.min(safe.w * 0.8, textW + cSize * 2.4);
      const pillH = cSize * 2.25;
      const pop = springProgress(local, 0.5, "memantul", 0.5);
      if (pop > 0.002) {
        ctx.save();
        ctx.translate(cx, cpy + pillH / 2);
        const s = 0.65 + 0.35 * Math.min(1.06, pop);
        ctx.scale(s, s);
        ctx.translate(-cx, -(cpy + pillH / 2));
        ctx.globalAlpha *= clamp01(pop * 2.6);
        fillRR(ctx, cx - pillW / 2, cpy, pillW, pillH, pillH / 2, theme.surfaceSolid);
        ctx.save();
        ctx.setLineDash([cSize * 0.46, cSize * 0.3]);
        ctx.lineCap = "round";
        strokeRR(ctx, cx - pillW / 2 + 2, cpy + 2, pillW - 4, pillH - 4, pillH / 2 - 2, accent, Math.max(2, 2.6 * u));
        ctx.restore();
        drawText(ctx, code, cx, cpy + pillH / 2 + cSize * 0.03, {
          size: cSize,
          weight: 800,
          color: accent,
          align: "center",
          baseline: "middle",
          tracking: cSize * 0.06,
          maxWidth: pillW - cSize * 1.4,
        });
        ctx.restore();
      }
      y = cpy + pillH;
    }

    if (note) {
      const nSize = Math.max(17 * u * fs, Math.min(safe.w * 0.028, 26 * u * fs));
      const np = ease("expo-out", clamp01((local - 0.64) / 0.42));
      if (np > 0.002) {
        const ny = Math.min(safe.y + safe.h - nSize * 1.3, y + 22 * u);
        drawText(ctx, note, cx, ny, {
          size: nSize,
          weight: 500,
          color: muted,
          align: "center",
          baseline: "top",
          alpha: np,
          maxWidth: safe.w * 0.8,
        });
      }
    }

    // Twinkling accent sparks in the open corners.
    const tw = ease("expo-out", clamp01((local - 0.2) / 0.4));
    if (tw > 0.002 && sparkles) {
      const s1 = Math.max(10 * u, Math.min(safe.w, safe.h) * 0.022);
      const p1 = 0.7 + 0.3 * Math.sin(local * 7.5);
      const p2 = 0.7 + 0.3 * Math.sin(local * 7.5 + 2.1);
      drawSpark(ctx, safe.x + safe.w * 0.09, safe.y + safe.h * 0.14, s1 * 1.25 * p1 * tw, accent, 4);
      drawSpark(ctx, safe.x + safe.w * 0.92, safe.y + safe.h * 0.9, s1 * p2 * tw, accent, 5);
      drawSpark(ctx, safe.x + safe.w * 0.88, safe.y + safe.h * 0.12, s1 * 0.7 * p1 * tw, withAlpha(accent, 0.7), 4);
    }
  },
});
