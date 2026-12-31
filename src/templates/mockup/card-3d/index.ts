import { clamp01, ease } from "../../../engine/easing";
import {
  drawParagraph,
  drawPhotoCover,
  drawText,
  fillRR,
  linearGradient,
  measureWidth,
  roundRectPath,
  strokeRR,
  withAlpha,
  wrapLines,
} from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, openScene, pop, timeScale } from "../../_shared/social-kit";

export const card3d: TemplateDef = defineTemplate({
  id: "card-3d",
  omitFields: ["color"],
  name: "3D Card",
  category: "mockup",
  categoryLabel: "Mockup",
  description: "Floating photo cards with 3D tilt, moving glitter, badges, titles and subtitles.",
  schema: [
    { key: "photo", label: "Card photo", type: "image", group: "Content" },
    { key: "badge", label: "Badges", type: "text", group: "Content" },
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "subtitle", label: "Subtitle", type: "textarea", group: "Content" },
    { key: "ghostCards", label: "Shadow card on back", type: "boolean", group: "Style" },
    { key: "glint", label: "Light glint sweep", type: "boolean", group: "Style" },
    { key: "tilt", label: "Tilt strength", type: "slider", group: "Motion", min: 0, max: 2, step: 0.05 },
  ],
  defaults: {
    photo: "",
    badge: "Unggulan",
    title: "Product cards that make you stop scrolling",
    subtitle: "Photo, title, and accents in one balanced card.",
    ghostCards: true,
    glint: true,
    tilt: 1,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.45 : 0.86, { panel: false, maxW: 0.94, maxH: 0.92 });
    const { ctx, W, H, fs: S, t, avail, accent, spring, theme } = sc;
    const ts = timeScale(avail, 2.8);
    const at = (s: number) => s * ts;
    const img = c.assets.getImage(str(c.params, "photo", ""));
    const badge = str(c.params, "badge", "").trim();
    const title = str(c.params, "title", "");
    const subtitle = str(c.params, "subtitle", "");
    const ghostCards = c.params.ghostCards !== false;
    const glintOn = c.params.glint !== false;
    const tiltAmt = Math.max(0, num(c.params, "tilt", 1)) * (land ? 1 : 0.72);

    const cw = land ? 392 : 584;
    const ch = land ? 552 : 812;
    const cx = W / 2;
    const cy = H / 2 + 4;
    const x = cx - cw / 2;
    const y = cy - ch / 2;

    // Ambient accent glow behind.
    const glowA = ease("ease-out", clamp01(t / at(0.8)));
    ctx.save();
    ctx.globalAlpha *= 0.5 * glowA;
    const glow = ctx.createRadialGradient(cx, cy, cw * 0.1, cx, cy, cw * 1.25);
    glow.addColorStop(0, withAlpha(accent, theme.dark ? 0.5 : 0.34));
    glow.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const floatIn = pop(sc, at(0.06), 1.0, spring);
    if (floatIn <= 0.002) {
      closeScene(sc);
      return;
    }
    const appear = clamp01(floatIn * 2.2);
    const tilt = ((1 - ease("expo-out", clamp01(floatIn))) * -0.16 + Math.sin(t * 1.05) * 0.028) * tiltAmt;

    // Ghost cards behind.
    if (ghostCards) {
      const drawGhost = (offset: number, rot: number, alpha: number) => {
        ctx.save();
        ctx.globalAlpha *= alpha * appear;
        ctx.translate(cx + offset, cy + 6);
        ctx.rotate(rot + tilt * 0.6);
        ctx.translate(-cw / 2, -ch / 2);
        fillRR(ctx, 0, 0, cw, ch, 44, theme.isGlass ? "rgba(255,255,255,0.1)" : theme.dark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.62)");
        strokeRR(ctx, 1, 1, cw - 2, ch - 2, 43, theme.border, 2);
        ctx.restore();
      };
      drawGhost(-cw * 0.14, -0.1, 0.7);
      drawGhost(cw * 0.14, 0.1, 0.7);
    }

    // Main card.
    ctx.save();
    ctx.globalAlpha *= appear;
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    const scIn = 0.82 + 0.18 * Math.min(1.05, floatIn);
    // Fake depth: squash X slightly when rotated, giving a 3D turn.
    ctx.scale(scIn * (1 - Math.abs(tilt) * 0.22), scIn);
    ctx.translate(-cw / 2, -ch / 2);

    // Soft layered shadow.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.42)";
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 30;
    fillRR(ctx, 0, 0, cw, ch, 44, "#141824");
    ctx.restore();

    // Photo + scrims.
    ctx.save();
    roundRectPath(ctx, 0, 0, cw, ch, 44);
    ctx.clip();
    const kb = 1.06 + 0.05 * ease("ease-out", clamp01(t / Math.max(0.5, avail)));
    drawPhotoCover(ctx, img, 0, 0, cw, ch, { zoom: kb });
    ctx.fillStyle = linearGradient(ctx, 0, ch * 0.42, 0, ch, [
      [0, "rgba(6,8,14,0)"],
      [0.55, "rgba(6,8,14,0.72)"],
      [1, "rgba(6,8,14,0.94)"],
    ]);
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, ch * 0.24, [
      [0, "rgba(6,8,14,0.34)"],
      [1, "rgba(6,8,14,0)"],
    ]);
    ctx.fillRect(0, 0, cw, ch * 0.24);

    // Glint sweep.
    if (glintOn) {
      const glintP = ((t / Math.max(0.8, avail)) * 1.25) % 1;
      const gx = -cw * 0.6 + glintP * cw * 2.2;
      const glint = ctx.createLinearGradient(gx - cw * 0.22, 0, gx + cw * 0.22, ch * 0.6);
      glint.addColorStop(0, "rgba(255,255,255,0)");
      glint.addColorStop(0.5, "rgba(255,255,255,0.2)");
      glint.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glint;
      ctx.fillRect(0, 0, cw, ch);
    }

    // Badge chip.
    const bp = pop(sc, at(0.55), 0.8, "memantul");
    if (badge && bp > 0.002) {
      const bSize = 21 * S;
      const bw = Math.min(cw - 80 * S, measureWidth(ctx, badge, bSize, 650) + 38 * S);
      const bh = 46 * S;
      ctx.save();
      ctx.globalAlpha *= clamp01(bp * 2);
      ctx.translate(28 * S + bw / 2, 30 * S + bh / 2);
      ctx.scale(0.8 + 0.2 * Math.min(1.08, bp), 0.8 + 0.2 * Math.min(1.08, bp));
      fillRR(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, "rgba(255,255,255,0.18)");
      strokeRR(ctx, -bw / 2 + 1, -bh / 2 + 1, bw - 2, bh - 2, bh / 2, "rgba(255,255,255,0.36)", 1.5);
      drawText(ctx, badge, 0, 1 * S, { size: bSize, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: bw - 26 * S });
      ctx.restore();
    }

    // Title and subtitle.
    const tIn = ease("expo-out", clamp01((t - at(0.34)) / 0.5));
    if (tIn > 0.002) {
      const padX = 34 * S;
      const titleSize = (land ? 38 : 44) * S;
      const subSize = (land ? 23 : 25) * S;
      const subW = cw - padX * 2;
      const subLines = subtitle.trim() ? 2 : 0;
      const subBlockH = subLines * subSize * 1.36;
      const titleLineH = titleSize * 1.14;
      const titleLines = title.trim() ? Math.min(3, wrapLines(ctx, title, subW, titleSize, 700).length) : 0;
      const baseY = ch - 34 * S - (subBlockH > 0 ? subBlockH + 14 * S : 0);
      ctx.save();
      ctx.globalAlpha *= tIn;
      ctx.translate(0, (1 - tIn) * 24);
      drawParagraph(ctx, title, padX, baseY - titleLines * titleLineH + 4 * S, {
        size: titleSize,
        weight: 700,
        color: "#ffffff",
        maxWidth: subW,
        lineHeight: titleLineH,
        maxLines: 3,
      });
      if (subtitle.trim()) {
        drawParagraph(ctx, subtitle, padX, baseY + 12 * S, {
          size: subSize,
          weight: 450,
          color: "rgba(255,255,255,0.82)",
          maxWidth: subW,
          lineHeight: subSize * 1.36,
          maxLines: 2,
        });
      }
      ctx.restore();
    }
    ctx.restore();

    // Card rim.
    strokeRR(ctx, 1, 1, cw - 2, ch - 2, 43, "rgba(255,255,255,0.22)", 2);
    ctx.restore();
    closeScene(sc);
  },
});
