import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, fontString, withAlpha } from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

export const iosReminders: TemplateDef = defineTemplate({
  id: "ios-reminders",
  name: "iOS Reminders app",
  category: "social",
  categoryLabel: "Social",
  description: "iOS Reminders list: tasks appear as rows with coloured circles, then tick off one by one with a spring-filled checkmark.",
  schema: [
    { key: "heading", label: "Heading", type: "text", group: "Content" },
    { key: "items", label: "Tasks (one per line)", type: "textarea", group: "Content" },
    { key: "showCount", label: "Show task counter", type: "boolean", group: "Style" },
    { key: "showAddRow", label: "Show '+ New Reminder' row", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#0a84ff",
    heading: "Reminders",
    items: "Buy groceries\nSend the invoice\nPlan the week",
    showCount: true,
    showAddRow: true,
    duration: 4.4,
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
    const pal = iosPalette(sc.theme);
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const heading = str(c.params, "heading", "Reminders").trim();
    const items = str(c.params, "items", "Buy groceries\nSend the invoice\nPlan the week")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 7);
    const dark = sc.theme.dark || sc.theme.isGlass;
    const ink = dark ? "#ffffff" : "#1c1c1e";
    const colors = [pal.blue, pal.orange, pal.green, pal.purple, pal.pink, pal.teal, pal.red];
    const showCount = c.params.showCount !== false;
    const showAddRow = c.params.showAddRow !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();
    ctx.fillStyle = dark ? "#000000" : "#ffffff";
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#1c1c1e" });

    // Header.
    drawText(ctx, heading, 54, 150, { size: 62 * S, weight: 800, color: ink, baseline: "middle", maxWidth: W - 200, tracking: -1.4 });
    if (showCount) {
      drawText(ctx, `${items.length}`, W - 54, 150, { size: 40 * S, weight: 600, color: accent, align: "right", baseline: "middle", maxWidth: 120 });
    }

    // Rows.
    const rowY0 = 300;
    const rowH = 118;
    items.forEach((item, i) => {
      const inP = clamp01((t - at(0.14 + i * 0.1)) / 0.4);
      if (inP <= 0) return;
      const done = t > at(1.1 + i * 0.28);
      const doneP = clamp01((t - at(1.1 + i * 0.28)) / 0.25);
      const y = rowY0 + i * rowH;
      ctx.save();
      ctx.globalAlpha *= inP;
      ctx.translate(0, (1 - inP) * 22);

      // Circle.
      const cx = 92;
      const cy = y + 44;
      ctx.save();
      ctx.strokeStyle = colors[i % colors.length];
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * (done ? 1 - doneP * 0.15 : 1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (done) {
        fillCircle(ctx, cx, cy, 26 * doneP, colors[i % colors.length]);
        ctx.save();
        ctx.globalAlpha *= doneP;
        drawGlyph(ctx, "check", cx, cy, 30, "#ffffff", 4);
        ctx.restore();
      }

      // Text.
      drawText(ctx, item, 148, cy, {
        size: 36 * S,
        weight: 500,
        color: done ? withAlpha(ink, 0.42) : ink,
        baseline: "middle",
        maxWidth: W - 190,
      });
      // Divider.
      ctx.fillStyle = dark ? "rgba(255,255,255,0.1)" : "rgba(60,60,67,0.12)";
      ctx.fillRect(148, y + 88, W - 190, 2);
      ctx.restore();
    });

    // Add row.
    if (showAddRow && items.length < 7) {
      const addY = rowY0 + items.length * rowH;
      ctx.save();
      ctx.font = fontString(34 * S, 500);
      ctx.fillStyle = withAlpha(accent, 0.9);
      ctx.textBaseline = "middle";
      ctx.fillText("+ New Reminder", 64, addY + 44);
      ctx.restore();
    }

    // Quick-add bar.
    fillRR(ctx, 54, H - 140, W - 108, 76, 38, dark ? "#1c1c1e" : "#f2f2f7");
    drawText(ctx, "Quick add", 86, H - 102, { size: 28 * S, weight: 500, color: pal.gray, baseline: "middle", maxWidth: 300 });
    ctx.restore();
    void spring;
    void contentTiming;
    closeScene(sc);
  },
});
