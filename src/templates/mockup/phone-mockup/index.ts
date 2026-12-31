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
import { drawPhoneFrame } from "../../_shared/design-kit";
import { closeScene, inkOn, openScene, pop, reveal, timeScale } from "../../_shared/social-kit";

export const phoneMockup: TemplateDef = defineTemplate({
  id: "phone-mockup",
  name: "Cell phone mockup",
  category: "mockup",
  categoryLabel: "Mockup",
  description: "Generic phone mockup with photo screen, badge, title, subtitle and feature chips.",
  schema: [
    { key: "photo", label: "Screen shot", type: "image", group: "Content" },
    { key: "badge", label: "Badges", type: "text", group: "Content", placeholder: "New" },
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "subtitle", label: "Subtitle", type: "textarea", group: "Content" },
    { key: "chips", label: "Feature chips (comma separated)", type: "text", group: "Content", placeholder: "Design, Motion, 3D" },
    { key: "caption", label: "Account name on screen", type: "text", group: "Content", placeholder: "studio.you" },
    { key: "showCaption", label: "Show account caption on screen", type: "boolean", group: "Content" },
    { key: "tilt", label: "Tilt strength", type: "slider", group: "Motion", min: 0, max: 2, step: 0.05 },
  ],
  defaults: {
    photo: "",
    badge: "Baru",
    title: "Looks different on every screen",
    subtitle: "Clean look, smooth motion, ready for feeds and stories.",
    chips: "Design, Motion, 3D",
    caption: "your.studio",
    showCaption: true,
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
    const sc = openScene(c, land ? 1.5 : 0.82, { panel: false, maxW: 0.94, maxH: 0.9 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, spring, theme } = sc;
    const ts = timeScale(avail, 2.7);
    const at = (s: number) => s * ts;
    const img = c.assets.getImage(str(c.params, "photo", ""));
    const badge = str(c.params, "badge", "").trim();
    const title = str(c.params, "title", "");
    const subtitle = str(c.params, "subtitle", "");
    const chips = str(c.params, "chips", "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const caption = str(c.params, "caption", "");
    const showCaption = c.params.showCaption !== false;
    const tiltAmt = Math.max(0, num(c.params, "tilt", 1));

    const pw = land ? 272 : 330;
    const ph = land ? 556 : 680;
    const px = land ? W - pw - 92 : (W - pw) / 2;
    const py = land ? (H - ph) / 2 - 4 : 26;

    // Text block.
    const textX = land ? 70 : 86;
    const textW = land ? px - 70 - 44 : W - 172;
    const textY = land ? 112 : py + ph + 46;
    const titleSize = (land ? 58 : 56) * S;
    const subSize = (land ? 26 : 27) * S;

    const pin = pop(sc, at(0.06), 0.95, spring);
    const textIn = reveal(t, at(0.26), 0.45);

    // Badge pill above title.
    if (badge) {
      const bp = pop(sc, at(0.42), 0.8, "memantul");
      if (bp > 0.002) {
        const bSize = 22 * S;
        const bw = Math.min(textW * 0.7, measureWidth(ctx, badge, bSize, 650) + 40 * S);
        const bh = 46 * S;
        ctx.save();
        ctx.globalAlpha *= clamp01(bp * 2);
        const s = 0.8 + 0.2 * Math.min(1.08, bp);
        ctx.translate(textX + bw / 2, textY - 38 * S);
        ctx.scale(s, s);
        fillRR(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, withAlpha(accent, 0.16));
        strokeRR(ctx, -bw / 2 + 1, -bh / 2 + 1, bw - 2, bh - 2, bh / 2 - 1, withAlpha(accent, 0.45), 2);
        drawText(ctx, badge, 0, 1 * S, { size: bSize, weight: 650, color: accent, align: "center", baseline: "middle", maxWidth: bw - 28 * S });
        ctx.restore();
      }
    }

    // Title + subtitle.
    if (textIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= textIn;
      ctx.translate(0, (1 - textIn) * 26);
      const th = drawParagraph(ctx, title, textX, textY, {
        size: titleSize,
        weight: 700,
        color: primary,
        maxWidth: textW,
        lineHeight: titleSize * 1.12,
        maxLines: land ? 3 : 2,
      });
      if (subtitle) {
        drawParagraph(ctx, subtitle, textX, textY + th + 20 * S, {
          size: subSize,
          weight: 450,
          color: muted,
          maxWidth: textW,
          lineHeight: subSize * 1.38,
          maxLines: 3,
        });
      }
      ctx.restore();
    }

    // Chips sit below the measured title + subtitle block.
    const titleLines = Math.min(land ? 3 : 2, wrapLines(ctx, title, textW, titleSize, 700).length);
    const subLines = subtitle.trim() ? Math.min(3, wrapLines(ctx, subtitle, textW, subSize, 450).length) : 0;
    const chipY = textY + titleLines * titleSize * 1.12 + (subLines > 0 ? 20 * S + subLines * subSize * 1.38 : 0) + 32 * S;
    let chipX = textX;
    let chipRow = 0;
    for (let i = 0; i < chips.length; i++) {
      const cp = pop(sc, at(0.62 + i * 0.09), 0.8, "memantul");
      if (cp <= 0.002) continue;
      const size = 21 * S;
      const w = measureWidth(ctx, chips[i], size, 600) + 38 * S;
      const h = 46 * S;
      if (chipX + w > textX + textW + 1) {
        chipRow += 1;
        chipX = textX;
      }
      const cy = chipY + chipRow * (h + 12 * S);
      ctx.save();
      ctx.globalAlpha *= clamp01(cp * 2);
      ctx.translate(chipX + w / 2, cy + h / 2);
      ctx.scale(0.84 + 0.16 * Math.min(1.06, cp), 0.84 + 0.16 * Math.min(1.06, cp));
      fillRR(ctx, -w / 2, -h / 2, w, h, h / 2, theme.isGlass ? "rgba(255,255,255,0.1)" : withAlpha(accent, theme.dark ? 0.14 : 0.1));
      strokeRR(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, h / 2, theme.border, 1.6);
      drawText(ctx, chips[i], 0, 1 * S, { size, weight: 600, color: primary, align: "center", baseline: "middle", maxWidth: w - 24 * S });
      ctx.restore();
      chipX += w + 12 * S;
    }

    // Phone.
    if (pin > 0.002) {
      const cx = px + pw / 2;
      const cy = py + ph / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(pin * 2.4);
      ctx.translate(cx, cy);
      const tilt = ((1 - ease("expo-out", clamp01(pin))) * -0.07 + Math.sin(t * 0.9) * 0.012) * tiltAmt;
      ctx.rotate(tilt);
      const s = 0.86 + 0.14 * Math.min(1.06, pin);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);

      const screen = drawPhoneFrame(ctx, px, py, pw, ph, theme);
      ctx.save();
      roundRectPath(ctx, screen.x, screen.y, screen.w, screen.h, pw * 0.125);
      ctx.clip();
      // Photo with slow Ken Burns zoom.
      const kb = 1 + 0.07 * ease("ease-out", clamp01(t / Math.max(0.5, avail)));
      drawPhotoCover(ctx, img, screen.x, screen.y, screen.w, screen.h, { zoom: kb });
      // Bottom scrim + mini caption chip.
      if (showCaption) {
        const g = linearGradient(ctx, 0, screen.y + screen.h * 0.62, 0, screen.y + screen.h, [
          [0, "rgba(6,8,14,0)"],
          [1, "rgba(6,8,14,0.72)"],
        ]);
        ctx.fillStyle = g;
        ctx.fillRect(screen.x, screen.y + screen.h * 0.55, screen.w, screen.h * 0.45);
        const capY = screen.y + screen.h - 64 * S;
        const initial = (caption.trim()[0] ?? "S").toUpperCase();
        fillRR(ctx, screen.x + 22 * S, capY, 36 * S, 36 * S, 12 * S, accent);
        drawText(ctx, initial, screen.x + 40 * S, capY + 19 * S, { size: 20 * S, weight: 700, color: inkOn(accent), align: "center", baseline: "middle" });
        drawText(ctx, caption, screen.x + 68 * S, capY + 18 * S, {
          size: 21 * S,
          weight: 600,
          color: "#ffffff",
          baseline: "middle",
          maxWidth: screen.w - 110 * S,
        });
      }
      ctx.restore();

      // Glass edge highlight on the frame.
      strokeRR(ctx, px + 2, py + 2, pw - 4, ph - 4, pw * 0.16 - 2, "rgba(255,255,255,0.14)", 2);
      ctx.restore();
    }

    void H;
    closeScene(sc);
  },
});
