import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawText, fillRR, linearGradient, roundRectPath, wrapLines } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

export const iosAlert: TemplateDef = defineTemplate({
  id: "ios-alert",
  omitFields: ["color"],
  name: "iOS Alerts",
  category: "notification",
  categoryLabel: "Notification",
  description: "The iOS alert dialog at the top of the home screen is blurry: title, message, and two parallel buttons that spring.",
  schema: [
    { key: "title", label: "Title", type: "text", group: "Content" },
    { key: "message", label: "Message", type: "textarea", group: "Content" },
    { key: "cancelLabel", label: "Left button", type: "text", group: "Content" },
    { key: "confirmLabel", label: "Right button", type: "text", group: "Content" },
    {
      key: "screen",
      label: "Phone screen",
      type: "select",
      group: "Style",
      options: [
        { value: "full", label: "Full screen (blurred wallpaper)" },
        { value: "bare", label: "Alert only (no phone)" },
      ],
    },
    { key: "radius", label: "Alert corner radius", type: "slider", group: "Style", min: 20, max: 56, step: 1 },
    { key: "accentButtons", label: "Accent color for buttons", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    screen: "full",
    title: "Update System?",
    message: "The update is available to install tonight. The device will restart when finished.",
    cancelLabel: "Later",
    confirmLabel: "Update",
    duration: 4.2,
    enter: "fade",
    enterDur: 0.35,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
    radius: 44,
    accentButtons: false,
  },
  getDuration: simpleDuration,
  render(c) {
    const bare = str(c.params, "screen", "full") === "bare";
    const sc = openScene(c, bare ? c.width / c.height : 0.5625, bare ? { panel: false } : { panel: true, radius: 44 });
    const { ctx, W, H, fs: S, t, avail, spring, theme } = sc;
    const pal = iosPalette(theme);
    const dark = theme.dark || theme.isGlass;
    const ts = timeScale(avail, 3.6);
    const at = (sec: number) => sec * ts;
    const title = str(c.params, "title", "").trim();
    const message = str(c.params, "message", "").trim();
    const cancelLabel = str(c.params, "cancelLabel", "Later").trim();
    const confirmLabel = str(c.params, "confirmLabel", "Update").trim();
    const radius = Math.max(16, num(c.params, "radius", 44));
    const accentButtons = bool(c.params, "accentButtons", false);
    const btnInk = accentButtons ? theme.accent : pal.blue;

    if (!bare) {
      clipCard(sc, 44);
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();

      // Blurred home screen behind the alert.
      const g = linearGradient(ctx, 0, 0, W, H, [
        [0, "#1d3f8f"],
        [0.5, "#4b3fa6"],
        [1, "#b04a86"],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    if (!bare) drawIphoneChrome(ctx, W, { color: "#ffffff" });
      const b1 = ctx.createRadialGradient(240, 120, 0, 240, 120, 420);
      b1.addColorStop(0, "rgba(255,214,10,0.35)");
      b1.addColorStop(1, "rgba(255,214,10,0)");
      ctx.fillStyle = b1;
      ctx.fillRect(0, 0, W, H);
      const b2 = ctx.createRadialGradient(820, 560, 0, 820, 560, 460);
      b2.addColorStop(0, "rgba(0,199,190,0.32)");
      b2.addColorStop(1, "rgba(0,199,190,0)");
      ctx.fillStyle = b2;
      ctx.fillRect(0, 0, W, H);

      // Dim layer fades in first.
      const dim = clamp01((t - at(0.02)) / 0.3);
      ctx.fillStyle = `rgba(0,0,0,${0.22 * dim})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Alert card.
    const sp = springProgress(t, at(0.1), spring, 0.6);
    const alpha = clamp01(sp * 2.4);
    if (alpha > 0.002) {
      const cw = 580;
      const padX = 38;
      const titleSize = 35 * S;
      const msgSize = 26 * S;
      const msgLH = msgSize * 1.32;
      const btnH = 86;
      const msgLines = message ? wrapLines(ctx, message, cw - padX * 2, msgSize, 450).slice(0, 3) : [];
      const titleH = title ? titleSize * 1.3 : 0;
      const headH = 36 + titleH + (msgLines.length ? 10 : 0) + msgLines.length * msgLH + 34;
      const ch = headH + btnH;
      const cx0 = (W - cw) / 2;
      const cy0 = (H - ch) / 2;
      const scale = 0.86 + 0.14 * Math.min(1.05, sp);
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(W / 2, H / 2);
      ctx.scale(scale, scale);
      ctx.translate(-W / 2, -H / 2);
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 24;
      fillRR(ctx, cx0, cy0, cw, ch, radius, dark ? "rgba(44,44,46,0.96)" : "rgba(249,249,249,0.97)");
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(W / 2, H / 2);
      ctx.scale(scale, scale);
      ctx.translate(-W / 2, -H / 2);
      const ink = dark ? "#ffffff" : "#000000";
      const muted = dark ? "rgba(235,235,245,0.66)" : "rgba(60,60,67,0.68)";
      let ty = cy0 + 36;
      if (title) {
        drawText(ctx, title, W / 2, ty + titleH / 2, {
          size: titleSize,
          weight: 700,
          color: ink,
          align: "center",
          baseline: "middle",
          maxWidth: cw - padX * 2,
        });
        ty += titleH + (msgLines.length ? 10 : 0);
      }
      if (msgLines.length) {
        drawParagraph(ctx, message, W / 2, ty, {
          size: msgSize,
          weight: 450,
          color: muted,
          maxWidth: cw - padX * 2,
          lineHeight: msgLH,
          maxLines: 3,
          align: "center",
        });
      }

      // Divider + buttons.
      const btnY = cy0 + headH;
      ctx.fillStyle = dark ? "rgba(255,255,255,0.14)" : "rgba(60,60,67,0.2)";
      ctx.fillRect(cx0, btnY, cw, 1.5);
      ctx.fillRect(W / 2 - 0.75, btnY, 1.5, btnH);
      drawText(ctx, cancelLabel, cx0 + cw / 4, btnY + btnH / 2, {
        size: 30 * S,
        weight: 500,
        color: btnInk,
        align: "center",
        baseline: "middle",
        maxWidth: cw / 2 - 40,
      });
      drawText(ctx, confirmLabel, cx0 + (cw * 3) / 4, btnY + btnH / 2, {
        size: 30 * S,
        weight: 700,
        color: btnInk,
        align: "center",
        baseline: "middle",
        maxWidth: cw / 2 - 40,
      });
      ctx.restore();
    }
    closeScene(sc);
  },
});
