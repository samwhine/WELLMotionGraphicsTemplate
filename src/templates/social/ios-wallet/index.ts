import { clamp01 } from "../../../engine/easing";
import { drawText, fillRR, linearGradient, withAlpha } from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";
import { drawIphoneChrome } from "../../_shared/ios-kit";

export const iosWallet: TemplateDef = defineTemplate({
  id: "ios-wallet",
  name: "iOS Wallet stack",
  category: "social",
  categoryLabel: "Social",
  description: "Apple Wallet-style card stack: three coloured cards fan in under a clean white card with brand, balance, holder, and last digits.",
  schema: [
    { key: "cardName", label: "Card name", type: "text", group: "Content" },
    { key: "balance", label: "Balance text", type: "text", group: "Content" },
    { key: "holder", label: "Card holder", type: "text", group: "Content" },
    { key: "last4", label: "Last 4 digits", type: "text", group: "Content" },
    { key: "showHeader", label: "Show Wallet header", type: "boolean", group: "Style" },
    { key: "showCardStack", label: "Show cards behind", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#1c1c1e",
    cardName: "WELL Card",
    balance: "$1,240.50",
    holder: "Raka Mahendra",
    last4: "4821",
    showHeader: true,
    showCardStack: true,
    duration: 4.2,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail, spring } = sc;
    const ts = timeScale(avail, 3.8);
    const at = (sec: number) => sec * ts;
    const cardName = str(c.params, "cardName", "WELL Card").trim();
    const balance = str(c.params, "balance", "").trim();
    const holder = str(c.params, "holder", "").trim();
    const last4 = str(c.params, "last4", "4821").trim();
    const showHeader = c.params.showHeader !== false;
    const showCardStack = c.params.showCardStack !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    const bg = linearGradient(ctx, 0, 0, W, H, [
      [0, "#0d1324"],
      [0.5, "#151b2e"],
      [1, "#07090f"],
    ]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });

    // Header.
    if (showHeader) {
      drawText(ctx, "Wallet", 54, 216, { size: 60 * S, weight: 800, color: "#ffffff", baseline: "middle", maxWidth: W - 220, tracking: -1.4 });
      drawText(ctx, "+", W - 60, 216, { size: 62 * S, weight: 300, color: "rgba(255,255,255,0.7)", align: "right", baseline: "middle", maxWidth: 80 });
    }

    // Cards.
    const cw = W - 110;
    const ch = cw * 0.62;
    const cx0 = (W - cw) / 2;
    const baseY = 760;
    const stack = [
      { y: baseY + 240, h: 60, fill: "#2c2c35" },
      { y: baseY + 130, h: 110, fill: "#4c3b9c" },
      { y: baseY, h: 170, fill: "#1e64d8" },
    ];
    stack.forEach((s, i) => {
      if (!showCardStack) return;
      const p = clamp01(springProgress(t, at(0.08 + i * 0.12), spring, 0.55));
      if (p <= 0.002) return;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(0, (1 - p) * 60);
      fillRR(ctx, cx0 + i * 10, s.y, cw - i * 20, ch, 36, s.fill);
      ctx.restore();
    });

    // Front white card.
    const p = clamp01(springProgress(t, at(0.4), spring, 0.6));
    if (p > 0.002) {
      const top = baseY - 470;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.translate(W / 2, top + ch / 2);
      const s = 0.88 + 0.12 * Math.min(1.03, p);
      ctx.scale(s, s);
      ctx.translate(-W / 2, -(top + ch / 2));
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 22;
      fillRR(ctx, cx0, top, cw, ch, 38, "#f7f7fa");
      ctx.restore();
      drawText(ctx, cardName, cx0 + 44, top + 60, { size: 34 * S, weight: 700, color: "#1c1c1e", baseline: "middle", maxWidth: cw - 88 });
      if (balance) {
        drawText(ctx, balance, cx0 + 44, top + ch * 0.42, { size: 72 * S, weight: 700, color: "#1c1c1e", baseline: "middle", maxWidth: cw - 88, tracking: -1.6 });
      }
      if (holder) {
        drawText(ctx, holder.toUpperCase(), cx0 + 44, top + ch - 56, { size: 26 * S, weight: 600, color: "rgba(60,60,67,0.62)", baseline: "middle", maxWidth: cw - 180, tracking: 1.2 });
      }
      drawText(ctx, `•••• ${last4}`, cx0 + cw - 44, top + ch - 56, { size: 26 * S, weight: 600, color: "rgba(60,60,67,0.62)", align: "right", baseline: "middle", maxWidth: 180 });
      ctx.restore();
    }

    // Wallet corner hint.
    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, withAlpha("#ffffff", 0.7));
    ctx.restore();
    closeScene(sc);
  },
});
