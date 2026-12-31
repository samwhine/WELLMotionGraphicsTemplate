import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawText, fillRR, wrapLines } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

export const iosNotes: TemplateDef = defineTemplate({
  id: "ios-notes",
  name: "iOS Notes app",
  category: "social",
  categoryLabel: "Social",
  description: "iOS Notes screen: yellow-accent header, big bold note title, date line, and body text that reveals line by line while a caret blinks.",
  schema: [
    { key: "title", label: "Note title", type: "text", group: "Content" },
    { key: "date", label: "Date line", type: "text", group: "Content" },
    { key: "body", label: "Note body", type: "textarea", group: "Content" },
    { key: "bodyScale", label: "Body text size", type: "slider", group: "Style", min: 0.8, max: 1.4, step: 0.05 },
    { key: "showCaret", label: "Show blinking caret", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#ffcc00",
    title: "Ideas for the week",
    date: "Today, 9:41 AM",
    body: "Launch the new landing page, storyboard the next reel, and send the updated deck to the team before Friday.",
    bodyScale: 1,
    showCaret: true,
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
    const { ctx, W, H, fs: S, t, avail, theme } = sc;
    const pal = iosPalette(theme);
    const ts = timeScale(avail, 3.8);
    const at = (sec: number) => sec * ts;
    const title = str(c.params, "title", "Ideas for the week").trim();
    const date = str(c.params, "date", "").trim();
    const body = str(c.params, "body", "").trim();
    const dark = theme.dark || theme.isGlass;
    const bodyScale = Math.max(0.6, num(c.params, "bodyScale", 1));
    const showCaret = c.params.showCaret !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    ctx.fillStyle = dark ? "#000000" : "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Top bar.
    ctx.fillStyle = dark ? "#1c1c1e" : "#f7f7f9";
    ctx.fillRect(0, 0, W, 210);
    drawText(ctx, "‹ Notes", 50, 96, { size: 32 * S, weight: 500, color: pal.yellow, baseline: "middle", maxWidth: 300 });
    drawText(ctx, "Share", W - 50, 170, { size: 32 * S, weight: 500, color: pal.yellow, align: "right", baseline: "middle", maxWidth: 200 });
    drawIphoneChrome(ctx, W, { color: "#1c1c1e" });

    // Title + date.
    const inP = clamp01((t - at(0.04)) / 0.4);
    if (title) {
      drawParagraph(ctx, title, 54, 220, {
        size: 58 * S,
        weight: 800,
        color: dark ? "#ffffff" : "#1c1c1e",
        maxWidth: W - 108,
        lineHeight: 66 * S,
        maxLines: 2,
        alpha: inP,
      });
    }
    if (date) {
      drawText(ctx, date, 56, 380, {
        size: 26 * S,
        weight: 500,
        color: pal.gray,
        baseline: "middle",
        maxWidth: W - 120,
        alpha: inP,
      });
    }

    // Body with line-by-line reveal.
    if (body) {
      const bodySize = 34 * S * bodyScale;
      const lh = bodySize * 1.5;
      const lines = wrapLines(ctx, body, W - 112, bodySize, 450);
      lines.forEach((line, i) => {
        const lineIn = clamp01((t - at(0.3 + i * 0.12)) / 0.35);
        if (lineIn <= 0) return;
        drawText(ctx, line, 56, 452 + i * lh, {
          size: bodySize,
          weight: 450,
          color: dark ? "rgba(235,235,245,0.86)" : "#1c1c1e",
          baseline: "middle",
          maxWidth: W - 112,
          alpha: lineIn,
        });
      });
      // Blinking caret after the last visible line.
      const shown = lines.filter((_, i) => t >= at(0.3 + i * 0.12)).length;
      if (showCaret && shown > 0 && Math.floor(t * 2) % 2 === 0) {
        const lastIdx = shown - 1;
        ctx.fillStyle = pal.yellow;
        ctx.fillRect(56 + 4, 452 + lastIdx * lh + 18, 4, bodySize);
      }
    }

    // Bottom toolbar (yellow accent hint).
    fillRR(ctx, 54, H - 132, 72, 12, 6, dark ? "#3a3a3c" : "#e5e5ea");
    fillRR(ctx, 54, H - 102, 44, 12, 6, dark ? "#3a3a3c" : "#e5e5ea");
    fillRR(ctx, W - 130, H - 130, 76, 48, 16, pal.yellow);
    ctx.restore();
    void fillRR;
    void contentTiming;
    closeScene(sc);
  },
});
