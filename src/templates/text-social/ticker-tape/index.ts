import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawText, fillCircle, fillRR, measureWidth, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { drawSpark } from "../../_shared/design-kit";

const ANGLES = [-2.4, 1.7, -1.1, 2.2];

export const tickerTape: TemplateDef = defineTemplate({
  id: "ticker-tape",
  name: "Ticker tape running",
  category: "text-social",
  categoryLabel: "Text & social",
  description: "Strips of text run in alternating directions like a news ticker, with live labels pulsing. All items and labels can be changed.",
  schema: [
    { key: "label", label: "Live labels", type: "text", group: "Content", placeholder: "INFO TERBARU" },
    { key: "items", label: "Ticker items (separate with | or newline)", type: "textarea", group: "Content", placeholder: "Item one | Item two | Item three" },
    { key: "rows", label: "Number of strips", type: "slider", group: "Motion", min: 1, max: 4, step: 1 },
    { key: "speed", label: "Scroll speed", type: "slider", group: "Motion", min: 0.4, max: 3, step: 0.05 },
    {
      key: "separator",
      label: "Item separator",
      type: "select",
      group: "Style",
      options: [
        { value: "spark", label: "Spark" },
        { value: "dot", label: "Dot" },
        { value: "none", label: "None" },
      ],
    },
    { key: "angled", label: "Tilted strips", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#ff3b30",
    label: "LATEST INFORMATION",
    items: "New templates every week | All words can be changed | Export MP4, WebM, GIF | Free and local",
    rows: 3,
    speed: 1,
    separator: "spark",
    angled: true,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.25,
    exitDur: 0.3,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, u, theme } = c;
    const timing = contentTiming(c);
    const local = timing.local;
    if (local <= 0) return;
    const W = c.width;
    const H = c.height;
    const fs = Math.max(0.5, num(c.params, "fontSize", 100) / 100);
    const accent = theme.accent;
    const primary = textColor(c.params, theme);
    const invText = theme.mode === "dark" ? "#0b0d12" : "#ffffff";
    const spring = str(c.params, "spring", "memantul");

    const label = str(c.params, "label", "").trim();
    const rows = clamp(Math.round(num(c.params, "rows", 3)), 1, 4);
    const speed = clamp(num(c.params, "speed", 1), 0.4, 3);
    const angled = bool(c.params, "angled", true);
    const sepRaw = str(c.params, "separator", "spark");
    const separator = sepRaw === "dot" || sepRaw === "none" ? sepRaw : "spark";
    const rawItems = str(c.params, "items", "");
    let segs = rawItems
      .split(/[|\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (segs.length === 0) segs = ["Write the ticker item here"];

    // Strip geometry.
    let rowH = Math.min(H * 0.17, 112 * u * fs);
    let gap = rowH * 0.2;
    let totalH = rows * rowH + (rows - 1) * gap;
    const maxBlock = H * 0.8;
    if (totalH > maxBlock) {
      const k = maxBlock / totalH;
      rowH *= k;
      gap *= k;
      totalH = rows * rowH + (rows - 1) * gap;
    }
    const cx = W / 2;
    const cy = H / 2;
    const spanW = Math.hypot(W, H) + rowH * 5;
    const textSize = rowH * 0.4;
    const sepGap = textSize * 0.85;
    const sepW = textSize * 0.78;
    const segWidths = segs.map((s) => measureWidth(ctx, s, textSize, 800));
    const patternLen = Math.max(1, segs.reduce((sum, _s, i) => sum + segWidths[i] + sepGap * 2 + sepW, 0));
    const travel = textSize * 2.6 * speed;
    const shift = (((local + 0.55) * travel) % patternLen + patternLen) % patternLen;

    for (let r = 0; r < rows; r++) {
      const rowCy = cy - totalH / 2 + rowH / 2 + r * (rowH + gap);
      const tone = r % 3;
      const dir = r % 2 === 0 ? -1 : 1;
      const bgCol = tone === 0 ? accent : tone === 1 ? theme.surfaceSolid : primary;
      const bodyCol = tone === 0 ? pickInk(accent) : tone === 1 ? primary : invText;
      const sepCol = tone === 0 ? bodyCol : accent;

      const e = ease("expo-out", clamp01((local - r * 0.07) / 0.55));
      if (e <= 0.002) continue;

      ctx.save();
      // Screen-space wipe: even rows reveal from the left, odd rows from the right.
      ctx.beginPath();
      if (dir < 0) ctx.rect(0, 0, W * e, H);
      else ctx.rect(W * (1 - e), 0, W * e, H);
      ctx.clip();

      ctx.save();
      ctx.translate(cx, rowCy);
      if (angled) ctx.rotate((ANGLES[r % ANGLES.length] * Math.PI) / 180);

      // Strip body.
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = rowH * 0.34;
      ctx.shadowOffsetY = rowH * 0.1;
      fillRR(ctx, -spanW / 2, -rowH / 2, spanW, rowH, 0, bgCol);
      ctx.restore();
      fillRR(ctx, -spanW / 2, -rowH / 2, spanW, rowH, 0, bgCol);
      if (tone === 1) {
        // Subtle edge lines on the surface strip.
        ctx.fillStyle = theme.border;
        ctx.fillRect(-spanW / 2, -rowH / 2, spanW, Math.max(1.5, 2 * u));
        ctx.fillRect(-spanW / 2, rowH / 2 - Math.max(1.5, 2 * u), spanW, Math.max(1.5, 2 * u));
      }

      // Scrolling content (repeats seamlessly every patternLen).
      const x0 = -spanW / 2 - (dir > 0 ? patternLen - shift : shift);
      let x = x0;
      let idx = 0;
      while (x < spanW / 2 && idx < 400) {
        const i = idx % segs.length;
        const tw = segWidths[i];
        if (x + tw > -spanW / 2 - 4) {
          drawText(ctx, segs[i], x, textSize * 0.035, {
            size: textSize,
            weight: 800,
            color: bodyCol,
            baseline: "middle",
          });
        }
        x += tw + sepGap;
        if (separator !== "none" && x + sepW > -spanW / 2 - 4) {
          if (separator === "dot") fillCircle(ctx, x + sepW / 2, 0, sepW * 0.24, sepCol);
          else drawSpark(ctx, x + sepW / 2, 0, sepW * 0.56, sepCol, 4);
        }
        x += sepW + sepGap;
        idx++;
      }
      ctx.restore();
      ctx.restore();
    }

    // Live label badge pinned near the left edge of the middle strip.
    if (label) {
      const midRow = Math.floor((rows - 1) / 2);
      const midCy = cy - totalH / 2 + rowH / 2 + midRow * (rowH + gap);
      const badgeTone = midRow % 3;
      const badgeBg = badgeTone === 0 ? (theme.mode === "dark" ? "#12141b" : "#ffffff") : accent;
      const badgeInk = badgeBg === accent ? pickInk(accent) : badgeTone === 0 ? primary : "#ffffff";
      const h = rowH * 0.68;
      const size = h * 0.46;
      const tracked = label.toUpperCase();
      const tw = measureWidth(ctx, tracked, size, 800) + tracked.length * size * 0.08;
      const dotR = h * 0.14;
      const padX = h * 0.4;
      const pillW = padX * 2 + dotR * 2 + h * 0.28 + tw;
      const x0 = safe.x + 8 * u;
      const yMid = clamp(midCy, safe.y + h / 2 + 6 * u, safe.y + safe.h - h / 2 - 6 * u);

      const sp = springProgress(local, 0.26, spring, 0.5);
      if (sp > 0.002) {
        const s = 0.7 + 0.3 * Math.min(1.08, sp);
        ctx.save();
        ctx.globalAlpha *= clamp01(sp * 2.6);
        ctx.translate(x0 + pillW / 2, yMid);
        ctx.scale(s, s);
        ctx.translate(-(x0 + pillW / 2), -yMid);

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.38)";
        ctx.shadowBlur = h * 0.5;
        ctx.shadowOffsetY = h * 0.14;
        fillRR(ctx, x0, yMid - h / 2, pillW, h, h / 2, badgeBg);
        ctx.restore();
        fillRR(ctx, x0, yMid - h / 2, pillW, h, h / 2, badgeBg);

        // Pulsing live dot.
        const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(local * 6.5));
        const dotCx = x0 + padX + dotR;
        fillCircle(ctx, dotCx, yMid, dotR * 1.9, withAlpha(badgeInk, 0.22 * pulse));
        fillCircle(ctx, dotCx, yMid, dotR, badgeInk);
        drawText(ctx, tracked, dotCx + dotR + h * 0.28, yMid + size * 0.04, {
          size,
          weight: 800,
          color: badgeInk,
          baseline: "middle",
          tracking: size * 0.08,
          maxWidth: tw + 4,
        });
        ctx.restore();
      }
    }
  },
});

/** White or near-black text for a solid strip colour. */
function pickInk(hex: string): string {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((ch) => ch + ch).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return "#ffffff";
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? "#0b0d12" : "#ffffff";
}
