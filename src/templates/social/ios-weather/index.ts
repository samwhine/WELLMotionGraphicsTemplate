import { clamp01 } from "../../../engine/easing";
import { drawText, fillCircle, fillRR, linearGradient, withAlpha } from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

const HOURLY: { hour: string; temp: string; kind: number }[] = [
  { hour: "Now", temp: "28°", kind: 0 },
  { hour: "14", temp: "29°", kind: 0 },
  { hour: "15", temp: "29°", kind: 1 },
  { hour: "16", temp: "27°", kind: 1 },
  { hour: "17", temp: "26°", kind: 1 },
  { hour: "18", temp: "24°", kind: 2 },
];

function sun(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  fillCircle(ctx, cx, cy, r * 0.62, "#ffcc00");
  ctx.save();
  ctx.strokeStyle = withAlpha("#ffcc00", 0.9);
  ctx.lineWidth = r * 0.14;
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    ctx.lineTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

function cloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  fillCircle(ctx, cx - r * 0.45, cy + r * 0.1, r * 0.55, "#f2f6fb");
  fillCircle(ctx, cx + r * 0.15, cy - r * 0.2, r * 0.7, "#ffffff");
  fillCircle(ctx, cx + r * 0.6, cy + r * 0.15, r * 0.48, "#e8eef7");
  fillRR(ctx, cx - r * 0.9, cy + r * 0.1, r * 1.6, r * 0.5, r * 0.25, "#eef3fa");
}

export const iosWeather: TemplateDef = defineTemplate({
  id: "ios-weather",
  name: "iOS Weather app",
  category: "social",
  categoryLabel: "Social",
  description: "iOS Weather screen: big temperature on a deep sky gradient, condition line, and a glass hourly forecast card that pops in.",
  schema: [
    { key: "city", label: "City", type: "text", group: "Content" },
    { key: "temperature", label: "Temperature", type: "text", group: "Content" },
    { key: "condition", label: "Condition", type: "text", group: "Content" },
    { key: "range", label: "High / low", type: "text", group: "Content" },
    { key: "cardTitle", label: "Forecast card title", type: "text", group: "Content" },
    { key: "showHourly", label: "Show hourly forecast card", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    city: "Jakarta",
    temperature: "28°",
    condition: "Sunny",
    range: "H:31°  L:24°",
    cardTitle: "HOURLY FORECAST",
    showHourly: true,
    duration: 4.4,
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
    const pal = iosPalette(sc.theme);
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const city = str(c.params, "city", "Jakarta");
    const temperature = str(c.params, "temperature", "28°");
    const condition = str(c.params, "condition", "Sunny");
    const range = str(c.params, "range", "H:31°  L:24°");
    const cardTitle = str(c.params, "cardTitle", "HOURLY FORECAST").trim();
    const showHourly = c.params.showHourly !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    // Sky.
    const g = linearGradient(ctx, 0, 0, W * 0.6, H, [
      [0, "#3d7fd6"],
      [0.45, "#1f4e96"],
      [1, "#0b1733"],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
    const glow = ctx.createRadialGradient(760, 120, 0, 760, 120, 520);
    glow.addColorStop(0, "rgba(255,204,0,0.35)");
    glow.addColorStop(1, "rgba(255,204,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const inP = clamp01((t - at(0.04)) / 0.5);
    drawText(ctx, city, W / 2, 236, {
      size: 44 * S,
      weight: 600,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: W - 160,
      alpha: inP,
    });
    drawText(ctx, temperature, W / 2, 404, {
      size: 196 * S,
      weight: 300,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: W - 160,
      alpha: inP,
      tracking: -6,
    });
    drawText(ctx, condition, W / 2, 512, {
      size: 34 * S,
      weight: 500,
      color: "rgba(255,255,255,0.9)",
      align: "center",
      baseline: "middle",
      maxWidth: W - 200,
      alpha: inP,
    });
    drawText(ctx, range, W / 2, 566, {
      size: 28 * S,
      weight: 500,
      color: "rgba(235,235,245,0.72)",
      align: "center",
      baseline: "middle",
      maxWidth: W - 200,
      alpha: inP,
    });

    // Hourly forecast card.
    const pop = clamp01(springProgress(t, at(0.28), spring, 0.6));
    if (showHourly && pop > 0.002) {
      const cw = W - 96;
      const cx0 = 48;
      const cy0 = 640;
      const ch = 300;
      ctx.save();
      ctx.globalAlpha *= pop;
      ctx.translate(W / 2, cy0 + ch / 2);
      const s = 0.92 + 0.08 * Math.min(1.03, pop);
      ctx.scale(s, s);
      ctx.translate(-W / 2, -(cy0 + ch / 2));
      fillRR(ctx, cx0, cy0, cw, ch, 42, "rgba(255,255,255,0.14)");
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx0, cy0, cw, ch, 42);
      ctx.stroke();
      if (cardTitle) {
        drawText(ctx, cardTitle, cx0 + 40, cy0 + 48, {
          size: 23 * S,
          weight: 600,
          color: "rgba(235,235,245,0.7)",
          baseline: "middle",
          maxWidth: cw - 80,
          tracking: 1.4,
        });
      }
      const colW = (cw - 40) / HOURLY.length;
      HOURLY.forEach((h, i) => {
        const x = cx0 + 20 + colW * i + colW / 2;
        drawText(ctx, h.hour, x, cy0 + 108, { size: 26 * S, weight: 600, color: "rgba(235,235,245,0.8)", align: "center", baseline: "middle", maxWidth: colW - 20 });
        if (h.kind === 0) sun(ctx, x, cy0 + 172, 30);
        else if (h.kind === 1) cloud(ctx, x, cy0 + 172, 30);
        else {
          fillCircle(ctx, x, cy0 + 172, 22, pal.yellow);
          fillCircle(ctx, x + 12, cy0 + 166, 18, "rgba(28,46,92,0.9)");
        }
        drawText(ctx, h.temp, x, cy0 + 244, { size: 30 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: colW - 20 });
      });
      ctx.restore();
    }

    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.7)");
    ctx.restore();
    closeScene(sc);
  },
});
