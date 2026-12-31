import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillRR, linearGradient, withAlpha } from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";
import { drawIphoneChrome } from "../../_shared/ios-kit";

export const iosAlarm: TemplateDef = defineTemplate({
  id: "ios-alarm",
  name: "iOS alarm ringing",
  category: "social",
  categoryLabel: "Social",
  description: "iOS alarm screen: dark backdrop, small Alarm label with a wobbling bell, huge time, and the Snooze / Stop pills.",
  schema: [
    { key: "time", label: "Time", type: "text", group: "Content" },
    { key: "label", label: "Alarm label", type: "text", group: "Content" },
    { key: "snoozeLabel", label: "Snooze button label", type: "text", group: "Content" },
    { key: "wobble", label: "Bell wobble", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#ff9f0a",
    time: "07:00",
    label: "Wake up",
    snoozeLabel: "Snooze",
    wobble: true,
    duration: 4.2,
    enter: "fade",
    exit: "fade",
    enterDur: 0.3,
    exitDur: 0.3,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const ts = timeScale(avail, 3.8);
    const at = (sec: number) => sec * ts;
    const time = str(c.params, "time", "07:00").trim() || "07:00";
    const label = str(c.params, "label", "Wake up").trim();
    const snoozeLabel = str(c.params, "snoozeLabel", "Snooze").trim() || "Snooze";
    const wobble = c.params.wobble !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    const g = linearGradient(ctx, 0, 0, W, H, [
      [0, "#1a1a2e"],
      [0.5, "#0f1020"],
      [1, "#05060c"],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
    const glow = ctx.createRadialGradient(W / 2, 620, 0, W / 2, 620, 560);
    glow.addColorStop(0, withAlpha(accent, 0.22));
    glow.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const inP = clamp01((t - at(0.04)) / 0.4);
    // Bell wobble.
    ctx.save();
    ctx.translate(W / 2, 190);
    ctx.rotate(wobble ? Math.sin(t * 14) * 0.18 * inP : 0);
    drawGlyph(ctx, "bell", 0, 0, 46, accent, 4);
    ctx.restore();
    drawText(ctx, "Alarm", W / 2, 262, {
      size: 30 * S,
      weight: 600,
      color: "rgba(235,235,245,0.7)",
      align: "center",
      baseline: "middle",
      maxWidth: 300,
      alpha: inP,
    });

    drawText(ctx, time, W / 2, 520, {
      size: 188 * S,
      weight: 300,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: W - 120,
      alpha: inP,
      tracking: -4,
    });
    if (label) {
      drawText(ctx, label, W / 2, 660, {
        size: 38 * S,
        weight: 500,
        color: "rgba(235,235,245,0.82)",
        align: "center",
        baseline: "middle",
        maxWidth: W - 160,
        alpha: inP,
      });
    }

    // Snooze / Stop pills.
    const p1 = clamp01(springProgress(t, at(0.3), spring, 0.55));
    const p2 = clamp01(springProgress(t, at(0.38), spring, 0.55));
    const pillW = W - 96;
    const pillH = 104;
    if (p1 > 0.002) {
      ctx.save();
      ctx.globalAlpha *= p1;
      fillRR(ctx, 48, H - 330, pillW, pillH, pillH / 2, "rgba(255,255,255,0.16)");
      drawText(ctx, snoozeLabel, W / 2, H - 330 + pillH / 2, { size: 38 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: pillW - 80 });
      ctx.restore();
    }
    if (p2 > 0.002) {
      ctx.save();
      ctx.globalAlpha *= p2;
      fillRR(ctx, 48, H - 210, pillW, pillH, pillH / 2, accent);
      drawText(ctx, "Stop", W / 2, H - 210 + pillH / 2, { size: 38 * S, weight: 700, color: "#1c1c1e", align: "center", baseline: "middle", maxWidth: pillW - 80 });
      ctx.restore();
    }
    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.7)");
    ctx.restore();
    closeScene(sc);
  },
});
