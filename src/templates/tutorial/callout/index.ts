import { clamp01, ease, lerp } from "../../../engine/easing";
import {
  drawParagraph,
  drawText,
  fillCircle,
  fillRR,
  strokeRR,
  withAlpha,
} from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import { drawPulseRing } from "../../_shared/design-kit";
import { closeScene, openScene, pop, reveal, timeScale } from "../../_shared/social-kit";

export const tutorialCallout: TemplateDef = defineTemplate({
  id: "callout",
  name: "Callouts",
  category: "tutorial",
  categoryLabel: "Tutorial",
  description: "Numbered highlight cards with lines pointing to one button in the example interface.",
  schema: [
    { key: "number", label: "Step number", type: "text", group: "Content", placeholder: "1" },
    { key: "title", label: "Step title", type: "text", group: "Content" },
    { key: "text", label: "Explanation", type: "textarea", group: "Content" },
    { key: "targetLabel", label: "Target button label", type: "text", group: "Content" },
    { key: "appTitle", label: "Example window title", type: "text", group: "Content" },
    { key: "showLeader", label: "Leader line to target", type: "boolean", group: "Style" },
    { key: "pulse", label: "Target pulse ring", type: "boolean", group: "Style" },
  ],
  defaults: {
    number: "1",
    title: "Save changes",
    text: "Click this button every time you finish editing so that the results are immediately saved.",
    targetLabel: "Save",
    appTitle: "Dasbor",
    showLeader: true,
    pulse: true,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.4,
    exitDur: 0.35,
    delay: 0.1,
    spring: "tegas",
  },
  getDuration: simpleDuration,
  render(c) {
    const land = c.width >= c.height * 1.1;
    const sc = openScene(c, land ? 1.5 : 0.82, { panel: false, maxW: 0.94, maxH: 0.92 });
    const { ctx, W, H, fs: S, t, avail, accent, primary, muted, theme } = sc;
    const ts = timeScale(avail, 3.0);
    const at = (s: number) => s * ts;
    const number = str(c.params, "number", "1");
    const title = str(c.params, "title", "");
    const text = str(c.params, "text", "");
    const targetLabel = str(c.params, "targetLabel", "Save");
    const appTitle = str(c.params, "appTitle", "Dasbor");
    const showLeader = bool(c.params, "showLeader", true);
    const pulse = bool(c.params, "pulse", true);

    // App mock geometry.
    const app = land ? { x: 56, y: 46, w: 888, h: 574 } : { x: 56, y: 50, w: 888, h: 528 };
    const target = land ? { x: 642, y: 252, w: 226, h: 88 } : { x: 618, y: 398, w: 240, h: 92 };
    const card = land ? { x: 96, y: 388, w: 452, h: 220 } : { x: 86, y: 660, w: 828, h: 236 };

    // App window mock.
    const appIn = ease("expo-out", clamp01((t - at(0.03)) / 0.5));
    if (appIn > 0.002) {
      ctx.save();
      ctx.globalAlpha *= appIn;
      ctx.translate(0, (1 - appIn) * 30);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.26)";
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      fillRR(ctx, app.x, app.y, app.w, app.h, 34, theme.surfaceSolid);
      ctx.restore();
      fillRR(ctx, app.x, app.y, app.w, app.h, 34, theme.isGlass ? "rgba(18,20,28,0.76)" : theme.surface);
      strokeRR(ctx, app.x + 1, app.y + 1, app.w - 2, app.h - 2, 33, theme.border, 2);

      // Window header.
      for (let i = 0; i < 3; i++) {
        fillCircle(ctx, app.x + 38 + i * 26, app.y + 38, 7, withAlpha(theme.muted, 0.45));
      }
      drawText(ctx, appTitle, app.x + app.w / 2, app.y + 39, {
        size: 21 * S,
        weight: 600,
        color: muted,
        align: "center",
        baseline: "middle",
        maxWidth: app.w * 0.4,
      });
      ctx.fillStyle = theme.border;
      ctx.fillRect(app.x + 1, app.y + 72, app.w - 2, 1.5);

      // Sidebar skeleton.
      const sideX = app.x + 34;
      const sideTop = app.y + 100;
      const sideW = 190;
      fillRR(ctx, sideX, sideTop, sideW, 54, 16, withAlpha(accent, 0.16));
      strokeRR(ctx, sideX + 1, sideTop + 1, sideW - 2, 52, 15, withAlpha(accent, 0.35), 1.5);
      for (let i = 0; i < 4; i++) {
        const yy = sideTop + 78 + i * 46;
        fillCircle(ctx, sideX + 22, yy + 10, 9, withAlpha(theme.muted, i === 0 ? 0.4 : 0.22));
        fillRR(ctx, sideX + 44, yy + 3, sideW - 70 - i * 18, 14, 7, withAlpha(theme.muted, i === 0 ? 0.34 : 0.18));
      }

      // Main content skeleton.
      const mainX = app.x + 268;
      const mainW = app.w - 268 - 40;
      fillRR(ctx, mainX, app.y + 104, mainW * 0.46, 26, 10, withAlpha(primary, 0.62));
      fillRR(ctx, mainX, app.y + 144, mainW * 0.3, 14, 7, withAlpha(theme.muted, 0.35));
      for (let i = 0; i < 2; i++) {
        const yy = app.y + 196 + i * 112;
        fillRR(ctx, mainX, yy, mainW, 92, 20, withAlpha(theme.muted, 0.1));
        fillCircle(ctx, mainX + 42, yy + 46, 18, withAlpha(theme.muted, 0.22));
        fillRR(ctx, mainX + 78, yy + 26, mainW * 0.42, 14, 7, withAlpha(theme.muted, 0.3));
        fillRR(ctx, mainX + 78, yy + 52, mainW * 0.3, 12, 6, withAlpha(theme.muted, 0.2));
      }
      // Skeleton blocks fade where the callout card sits.
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      const fade = ctx.createLinearGradient(card.x - 30, card.y - 30, card.x + card.w + 20, card.y + card.h);
      fade.addColorStop(0, "rgba(0,0,0,0.55)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fade;
      ctx.fillRect(card.x - 40, card.y - 30, card.w + 60, card.h + 60);
      ctx.restore();
      ctx.restore();
    }

    // Target button + pulse.
    const tPop = pop(sc, at(0.3), 0.85, "memantul");
    const tcx = target.x + target.w / 2;
    const tcy = target.y + target.h / 2;
    if (tPop > 0.002) {
      ctx.save();
      ctx.globalAlpha *= clamp01(tPop * 2.2);
      ctx.translate(tcx, tcy);
      ctx.scale(0.82 + 0.18 * Math.min(1.06, tPop), 0.82 + 0.18 * Math.min(1.06, tPop));
      ctx.save();
      ctx.shadowColor = withAlpha(accent, 0.45);
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 8;
      fillRR(ctx, -target.w / 2, -target.h / 2, target.w, target.h, 22, accent);
      ctx.restore();
      drawText(ctx, targetLabel, 0, 1.5, { size: 27 * S, weight: 650, color: "#ffffff", align: "center", baseline: "middle", maxWidth: target.w - 34 });
      ctx.restore();
      if (pulse && t >= at(0.3)) drawPulseRing(ctx, tcx, tcy, Math.max(target.w, target.h) * 0.52, t - at(0.3), accent, 3.5, 1.5);
    }

    // Leader line from card corner to target.
    const lead = ease("expo-out", clamp01((t - at(0.4)) / 0.38));
    const from = { x: card.x + card.w * (land ? 0.86 : 0.52), y: card.y + (land ? 4 : 0) };
    const to = { x: tcx - target.w * 0.18, y: tcy - target.h * 0.42 };
    if (showLeader && lead > 0.002) {
      const ex = lerp(from.x, to.x, lead);
      const ey = lerp(from.y, to.y, lead);
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      fillCircle(ctx, from.x, from.y, 8, accent);
      if (lead > 0.9) {
        fillCircle(ctx, to.x, to.y, 9, "#ffffff");
        fillCircle(ctx, to.x, to.y, 5, accent);
      }
      ctx.restore();
    }

    // Callout card.
    const cPop = pop(sc, at(0.52), 0.95, "tegas");
    if (cPop > 0.002) {
      const cx = card.x + card.w / 2;
      const cy = card.y + card.h / 2;
      ctx.save();
      ctx.globalAlpha *= clamp01(cPop * 2.4);
      ctx.translate(cx, cy);
      const s = 0.88 + 0.12 * Math.min(1.04, cPop);
      ctx.scale(s, s);
      ctx.rotate((1 - ease("expo-out", clamp01(cPop))) * 0.03);
      ctx.translate(-cx, -cy);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 20;
      fillRR(ctx, card.x, card.y, card.w, card.h, 32, theme.surfaceSolid);
      ctx.restore();
      fillRR(ctx, card.x, card.y, card.w, card.h, 32, theme.isGlass ? "rgba(20,22,32,0.8)" : theme.surface);
      strokeRR(ctx, card.x + 1.2, card.y + 1.2, card.w - 2.4, card.h - 2.4, 31, theme.border, 2);

      const pad = 32;
      const badge = 52;
      fillCircle(ctx, card.x + pad + badge / 2, card.y + pad + badge / 2, badge / 2, accent);
      drawText(ctx, number, card.x + pad + badge / 2, card.y + pad + badge / 2 + 1.5, {
        size: 28 * S,
        weight: 700,
        color: "#ffffff",
        align: "center",
        baseline: "middle",
        maxWidth: badge - 8,
      });
      drawText(ctx, title, card.x + pad + badge + 18, card.y + pad + badge / 2 + 1, {
        size: 30 * S,
        weight: 650,
        color: primary,
        baseline: "middle",
        maxWidth: card.w - pad * 2 - badge - 18,
      });
      drawParagraph(ctx, text, card.x + pad, card.y + pad + badge + 22, {
        size: 23 * S,
        weight: 450,
        color: muted,
        maxWidth: card.w - pad * 2,
        lineHeight: 23 * S * 1.42,
        maxLines: 3,
      });
      ctx.restore();
    }
    void reveal;
    void num;
    void H;
    closeScene(sc);
  },
});
