import { clamp01, ease } from "../../../engine/easing";
import { drawText, fillRR, linearGradient, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

export const creditCard: TemplateDef = defineTemplate({
  id: "credit-card",
  name: "3D credit card",
  category: "notification",
  categoryLabel: "Notification",
  description: "A credit card flips in, catches a light sweep and settles with a gentle tilt: chip, number, holder, expiry and brand text are all editable.",
  schema: [
    { key: "brand", label: "Brand", type: "text", group: "Content" },
    { key: "holder", label: "Card holder", type: "text", group: "Content" },
    { key: "number", label: "Card number", type: "text", group: "Content" },
    { key: "expiry", label: "Expiry", type: "text", group: "Content" },
    { key: "radius", label: "Card corner radius", type: "slider", group: "Style", min: 20, max: 56, step: 1 },
    { key: "showContactless", label: "Contactless waves", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#1d1d1f",
    brand: "WELL",
    holder: "RAKA MAHENDRA",
    number: "4821 7742 1180 9042",
    expiry: "09/29",
    duration: 4.2,
    enter: "fade",
    exit: "fade",
    enterDur: 0.25,
    exitDur: 0.3,
    delay: 0.1,
    spring: "lembut",
    radius: 40,
    showContactless: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1.6);
    const { ctx, W, H, fs: S, t, avail, accent } = sc;
    const ts = timeScale(avail, 3.6);
    const at = (sec: number) => sec * ts;
    const brand = str(c.params, "brand", "WELL").trim();
    const holder = str(c.params, "holder", "").trim();
    const number = str(c.params, "number", "").trim();
    const expiry = str(c.params, "expiry", "").trim();
    const radius = Math.max(12, Math.min(56, num(c.params, "radius", 40)));
    const showContactless = bool(c.params, "showContactless", true);

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    // Soft studio backdrop.
    const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 620);
    bg.addColorStop(0, withAlpha(accent, 0.2));
    bg.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cardW = 700;
    const cardH = 436;
    const cx = W / 2;
    const cy = H / 2;

    // Flip in (rotateY via scaleX).
    const p = ease("expo-out", clamp01((t - at(0.06)) / (0.85 * ts)));
    const sx = Math.cos((1 - p) * Math.PI);
    const tiltY = Math.sin((t - at(0.5)) / (2.4 * ts)) * 0.02;

    if (Math.abs(sx) > 0.01) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.045 + tiltY);
      ctx.scale(sx, 1);

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 26;
      const g = linearGradient(ctx, -cardW / 2, -cardH / 2, cardW / 2, cardH / 2, [
        [0, "#2c2c34"],
        [0.45, accent],
        [1, "#0a0a0c"],
      ]);
      fillRR(ctx, -cardW / 2, -cardH / 2, cardW, cardH, radius, g);
      ctx.restore();

      // Light sweep across the card.
      const sh = (((t - at(0.55)) / (1.6 * ts)) % 1 + 1) % 1;
      if (t > at(0.55)) {
        ctx.save();
        roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, radius);
        ctx.clip();
        const x = -cardW / 2 + (sh * 1.6 - 0.3) * cardW;
        const sheen = ctx.createLinearGradient(x - 140, 0, x + 140, 0);
        sheen.addColorStop(0, "rgba(255,255,255,0)");
        sheen.addColorStop(0.5, "rgba(255,255,255,0.22)");
        sheen.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sheen;
        ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        ctx.restore();
      }

      // Chip.
      const chipX = -cardW / 2 + 56;
      const chipY = -cardH / 2 + 170;
      fillRR(ctx, chipX, chipY, 96, 72, 14, "#e7c873");
      fillRR(ctx, chipX + 14, chipY + 12, 68, 48, 8, "rgba(120,90,20,0.35)");
      fillRR(ctx, chipX + 42, chipY + 12, 8, 48, 4, "#e7c873");

      // Contactless waves.
      if (showContactless) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        for (const r of [16, 28, 40]) {
          ctx.beginPath();
          ctx.arc(chipX + 160, chipY + 36, r, -Math.PI * 0.3, Math.PI * 0.3);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (brand) {
        drawText(ctx, brand, cardW / 2 - 48, -cardH / 2 + 68, {
          size: 42 * S,
          weight: 800,
          color: "#ffffff",
          align: "right",
          baseline: "middle",
          maxWidth: 240,
          tracking: 2,
        });
      }
      if (number) {
        drawText(ctx, number, 0, -10, {
          size: 54 * S,
          weight: 600,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
          maxWidth: cardW - 100,
          tracking: 3,
        });
      }
      if (holder) {
        drawText(ctx, holder, -cardW / 2 + 48, cardH / 2 - 64, {
          size: 28 * S,
          weight: 600,
          color: "rgba(255,255,255,0.88)",
          baseline: "middle",
          maxWidth: cardW * 0.55,
          tracking: 1.6,
        });
      }
      if (expiry) {
        drawText(ctx, expiry, cardW / 2 - 48, cardH / 2 - 64, {
          size: 28 * S,
          weight: 600,
          color: "rgba(255,255,255,0.88)",
          align: "right",
          baseline: "middle",
          maxWidth: 160,
          tracking: 1.6,
        });
      }
      ctx.restore();
    }
    ctx.restore();
    void contentTiming;
    closeScene(sc);
  },
});
