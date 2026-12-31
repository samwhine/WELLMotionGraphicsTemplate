import { clamp01 } from "../../../engine/easing";
import { drawText, fillCircle, fillRR, measureWidth, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { closeScene, openScene, timeScale } from "../../_shared/social-kit";

export const locationPill: TemplateDef = defineTemplate({
  id: "location-pill",
  name: "iOS location pill",
  category: "notification",
  categoryLabel: "Notification",
  description: "iOS-style location pill on a soft map: blue arrow icon, place name, and a pulsing accuracy dot that drops in with a spring.",
  schema: [
    { key: "place", label: "Place", type: "text", group: "Content" },
    { key: "detail", label: "Detail", type: "text", group: "Content" },
    { key: "mapTint", label: "Map color", type: "color", group: "Style" },
    { key: "showPulse", label: "Pulsing accuracy dot", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    place: "Jakarta",
    detail: "You are here",
    duration: 4.2,
    enter: "fade",
    exit: "fade",
    enterDur: 0.25,
    exitDur: 0.3,
    delay: 0.1,
    spring: "memantul",
    mapTint: "#e9efe6",
    showPulse: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1.6);
    const { ctx, W, H, fs: S, t, avail, accent } = sc;
    const ts = timeScale(avail, 3.6);
    const at = (sec: number) => sec * ts;
    const place = str(c.params, "place", "Jakarta").trim() || "Jakarta";
    const detail = str(c.params, "detail", "").trim();
    const mapTint = str(c.params, "mapTint", "#e9efe6").trim() || "#e9efe6";
    const showPulse = bool(c.params, "showPulse", true);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    // Soft map base.
    ctx.fillStyle = mapTint;
    ctx.fillRect(0, 0, W, H);
    // Park.
    fillRR(ctx, 60, 300, 250, 220, 44, "#c7e4c5");
    fillRR(ctx, 790, 40, 190, 150, 34, "#c7e4c5");
    // River.
    ctx.save();
    ctx.strokeStyle = "#bfdcf3";
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-20, 520);
    ctx.bezierCurveTo(280, 400, 560, 640, W + 20, 470);
    ctx.stroke();
    ctx.restore();
    // Roads.
    ctx.save();
    ctx.lineCap = "round";
    for (const [lw, col] of [
      [44, "#ffffff"],
      [30, "#f8f8f8"],
    ] as [number, string][]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-20, 130);
      ctx.lineTo(W + 20, 430);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(160, -20);
      ctx.lineTo(520, H + 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W - 60, -20);
      ctx.lineTo(W - 420, H + 20);
      ctx.stroke();
    }
    ctx.restore();

    // Pulsing accuracy dot.
    const dotX = W / 2;
    const dotY = H / 2 + 96;
    const pulse = clamp01((t - at(0.12)) / 0.4);
    if (showPulse) {
      for (let k = 0; k < 2; k++) {
        const ph = (((t * 0.7 + k / 2) % 1) + 1) % 1;
        ctx.save();
        ctx.globalAlpha *= (1 - ph) * 0.4 * pulse;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 26 + ph * 90, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    fillCircle(ctx, dotX, dotY, 22 * pulse, "#ffffff");
    fillCircle(ctx, dotX, dotY, 13 * pulse, accent);

    // Pill.
    const sp = clamp01(springProgress(t, at(0.08), "memantul", 0.6));
    if (sp > 0.002) {
      const textSize = 34 * S;
      const detailSize = 22 * S;
      const padX = 22;
      const icon = 58;
      const placeW = measureWidth(ctx, place, textSize, 700);
      const detailW = detail ? measureWidth(ctx, detail, detailSize, 500) : 0;
      const textW = Math.min(430, Math.max(placeW, detailW));
      const pw = padX * 2 + icon + 18 + textW + 26;
      const ph2 = 96;
      const px = W / 2 - pw / 2;
      const restY = dotY - 190;
      const py = restY - (1 - Math.min(1, sp)) * 220 - Math.max(0, sp - 1) * 8;
      ctx.save();
      ctx.globalAlpha *= clamp01(sp * 2.4);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.25)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      fillRR(ctx, px, py, pw, ph2, ph2 / 2, "#ffffff");
      ctx.restore();
      // Blue arrow icon.
      fillCircle(ctx, px + padX + icon / 2, py + ph2 / 2, icon / 2, accent);
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      const ax = px + padX + icon / 2;
      const ay = py + ph2 / 2;
      ctx.moveTo(ax - 13, ay + 15);
      ctx.lineTo(ax + 1, ay - 16);
      ctx.lineTo(ax + 14, ay + 15);
      ctx.lineTo(ax + 1, ay + 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawText(ctx, place, px + padX + icon + 18, py + (detail ? 38 : ph2 / 2), {
        size: textSize,
        weight: 700,
        color: "#1c1c1e",
        baseline: "middle",
        maxWidth: textW,
      });
      if (detail) {
        drawText(ctx, detail, px + padX + icon + 18, py + 66, {
          size: detailSize,
          weight: 500,
          color: "rgba(60,60,67,0.62)",
          baseline: "middle",
          maxWidth: textW,
        });
      }
      ctx.restore();
    }

    ctx.restore();
    void contentTiming;
    void roundRectPath;
    void withAlpha;
    closeScene(sc);
  },
});
