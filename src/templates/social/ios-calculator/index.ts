import { clamp01 } from "../../../engine/easing";
import { drawText, fillRR } from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";
import { drawIphoneChrome } from "../../_shared/ios-kit";

const KEYS: { label: string; kind: "fn" | "op" | "num" }[] = [
  { label: "AC", kind: "fn" }, { label: "+/−", kind: "fn" }, { label: "%", kind: "fn" }, { label: "÷", kind: "op" },
  { label: "7", kind: "num" }, { label: "8", kind: "num" }, { label: "9", kind: "num" }, { label: "×", kind: "op" },
  { label: "4", kind: "num" }, { label: "5", kind: "num" }, { label: "6", kind: "num" }, { label: "−", kind: "op" },
  { label: "1", kind: "num" }, { label: "2", kind: "num" }, { label: "3", kind: "num" }, { label: "+", kind: "op" },
  { label: "0", kind: "num" }, { label: ".", kind: "num" }, { label: "=", kind: "op" }, { label: "", kind: "num" },
];

export const iosCalculator: TemplateDef = defineTemplate({
  id: "ios-calculator",
  name: "iOS Calculator",
  category: "social",
  categoryLabel: "Social",
  description: "iOS Calculator in dark mode: big right-aligned display and a grid of round keys, with the equals key getting pressed at the end.",
  schema: [
    { key: "display", label: "Display text", type: "text", group: "Content" },
    { key: "history", label: "Previous expression (optional)", type: "text", group: "Content" },
    {
      key: "pressKey",
      label: "Key pressed at the end",
      type: "select",
      group: "Motion",
      options: [
        { value: "=", label: "Equals (=)" },
        { value: "+", label: "Plus (+)" },
        { value: "−", label: "Minus (−)" },
        { value: "×", label: "Multiply (×)" },
        { value: "÷", label: "Divide (÷)" },
        { value: "AC", label: "All clear (AC)" },
        { value: "0", label: "Zero (0)" },
      ],
    },
  ],
  defaults: {
    style: "light",
    accent: "#ff9f0a",
    display: "1.240",
    history: "",
    pressKey: "=",
    duration: 3.6,
    enter: "fade",
    exit: "fade",
    enterDur: 0.25,
    exitDur: 0.3,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.4615, { radius: 150 });
    const { ctx, W, H, fs: S, t, avail } = sc;
    const ts = timeScale(avail, 3.2);
    const at = (sec: number) => sec * ts;
    const display = str(c.params, "display", "1.240").trim() || "0";
    const history = str(c.params, "history", "").trim();
    const pressKey = str(c.params, "pressKey", "=");

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });

    // Display.
    const inP = clamp01((t - at(0.04)) / 0.35);
    if (history) {
      drawText(ctx, history, W - 54, 332, {
        size: 46 * S,
        weight: 500,
        color: "rgba(235,235,245,0.5)",
        align: "right",
        baseline: "middle",
        maxWidth: W - 108,
        alpha: inP,
      });
    }
    drawText(ctx, display, W - 54, 430, {
      size: 150 * S,
      weight: 300,
      color: "#ffffff",
      align: "right",
      baseline: "middle",
      maxWidth: W - 108,
      alpha: inP,
      tracking: -3,
    });

    // Keys.
    const cols = 4;
    const gap = 16;
    const margin = 26;
    const top = 520;
    const keyW = (W - margin * 2 - gap * (cols - 1)) / cols;
    const keyH = 196;
    const pressT = at(1.9);
    const pressed = t < pressT ? 0 : clamp01((t - pressT) / 0.12);

    KEYS.forEach((k, i) => {
      if (!k.label) return;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = margin + col * (keyW + gap);
      const y = top + row * (keyH + gap);
      const isPressed = k.label === pressKey ? pressed : 0;
      const appear = clamp01((t - at(0.06 + i * 0.012)) / 0.25);
      if (appear <= 0) return;
      ctx.save();
      ctx.globalAlpha *= appear;
      const s = 1 - 0.06 * isPressed;
      const cx = x + keyW / 2;
      const cy = y + keyH / 2;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
      const fill = k.kind === "op" ? "#ff9f0a" : k.kind === "fn" ? "#a5a5a5" : "#333333";
      const color = k.kind === "fn" ? "#000000" : "#ffffff";
      fillRR(ctx, x, y, keyW, keyH, keyH / 2, fill);
      if (isPressed > 0.01) {
        ctx.save();
        ctx.globalAlpha *= isPressed * 0.35;
        fillRR(ctx, x, y, keyW, keyH, keyH / 2, "#ffffff");
        ctx.restore();
      }
      drawText(ctx, k.label, cx, cy + 2, {
        size: (k.label.length > 1 ? 56 : 72) * S,
        weight: 500,
        color,
        align: "center",
        baseline: "middle",
        maxWidth: keyW - 24,
      });
      ctx.restore();
    });

    ctx.restore();
    void contentTiming;
    void H;
    closeScene(sc);
  },
});
