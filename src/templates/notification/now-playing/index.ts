import { clamp01, ease, segment } from "../../../engine/easing";
import {
  drawGlyph,
  drawPanel,
  drawPhotoCover,
  drawText,
  fillCircle,
  fillRR,
  linearGradient,
  measureWidth,
  roundRectPath,
  withAlpha,
  wrapLines,
} from "../../../engine/draw";
import { hash01 } from "../../../engine/random";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { textColor } from "../../../engine/theme";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { notifClipRR, notifInk, notifMix } from "../../_shared/notif-ui";

function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

/** Deterministic procedural album art (retro sunset) used when no cover image is uploaded. */
function drawProceduralCover(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  accent: string,
  radius: number,
): void {
  const r = radius;
  ctx.save();
  notifClipRR(ctx, x, y, s, s, r);
  const bg = linearGradient(ctx, x, y, x + s * 0.25, y + s, [
    [0, "#171238"],
    [0.38, "#3a1f6e"],
    [0.62, notifMix(accent, [120, 60, 170], 0.55)],
    [0.84, "#ff8a6b"],
    [1, "#ffc27a"],
  ]);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, s, s);

  // Stars in the upper sky.
  for (let i = 0; i < 26; i++) {
    const sx = x + hash01(i, 1.7) * s;
    const sy = y + hash01(i, 4.3) * s * 0.42;
    const tw = 0.35 + 0.65 * hash01(i, 9.1);
    const sr = Math.max(0.8, s * 0.0032 * (0.6 + hash01(i, 2.2)));
    fillCircle(ctx, sx, sy, sr, `rgba(255,255,255,${(0.25 + 0.55 * tw).toFixed(3)})`);
  }

  // Retro sun with cut stripes.
  const sunX = x + s * 0.52;
  const sunY = y + s * 0.43;
  const sunR = s * 0.235;
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sunGrad.addColorStop(0, "#fff0b8");
  sunGrad.addColorStop(0.45, "#ffb45e");
  sunGrad.addColorStop(1, "#ff5d7a");
  fillCircle(ctx, sunX, sunY, sunR, sunGrad);
  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR + 1, 0, Math.PI * 2);
  ctx.clip();
  const stripeColor = notifMix(accent, [70, 35, 110], 0.72);
  for (let i = 0; i < 5; i++) {
    const sy = sunY + sunR * (0.08 + i * 0.19);
    const sh = sunR * (0.035 + i * 0.022);
    ctx.fillStyle = stripeColor;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(sunX - sunR, sy, sunR * 2, sh);
  }
  ctx.restore();

  // Horizon glow and dark water.
  const horizon = y + s * 0.66;
  const water = ctx.createLinearGradient(0, horizon, 0, y + s);
  water.addColorStop(0, withAlpha(accent, 0.5));
  water.addColorStop(0.3, "#241650");
  water.addColorStop(1, "#0d0a24");
  ctx.fillStyle = water;
  ctx.fillRect(x, horizon, s, s - (horizon - y));

  // Sun reflection on the water.
  for (let i = 0; i < 6; i++) {
    const ry = horizon + s * (0.025 + i * 0.042);
    const rw = sunR * (1.35 - i * 0.16);
    fillRR(ctx, sunX - rw / 2, ry, rw, Math.max(1.5, s * 0.012), s * 0.008, `rgba(255,178,110,${(0.5 - i * 0.07).toFixed(3)})`);
  }

  // Low hills silhouette on both sides.
  ctx.fillStyle = "#120c2c";
  ctx.beginPath();
  ctx.moveTo(x, horizon + s * 0.05);
  ctx.quadraticCurveTo(x + s * 0.2, horizon - s * 0.12, x + s * 0.44, horizon + s * 0.04);
  ctx.lineTo(x + s * 0.44, y + s);
  ctx.lineTo(x, y + s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + s, horizon - s * 0.02);
  ctx.quadraticCurveTo(x + s * 0.8, horizon - s * 0.16, x + s * 0.58, horizon + s * 0.05);
  ctx.lineTo(x + s * 0.58, y + s);
  ctx.lineTo(x + s, y + s);
  ctx.closePath();
  ctx.fill();

  // Soft diagonal sheen.
  const sheen = ctx.createLinearGradient(x, y, x + s * 0.7, y + s * 0.7);
  sheen.addColorStop(0, "rgba(255,255,255,0.14)");
  sheen.addColorStop(0.4, "rgba(255,255,255,0.02)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, s, s);
  ctx.restore();
}

export const notificationNowPlaying: TemplateDef = defineTemplate({
  id: "now-playing",
  name: "Now playing",
  category: "notification",
  categoryLabel: "Notification",
  description: "Now Playing cards with cover, title, artist, decorative audio bar, and running progress bar.",
  schema: [
    { key: "title", label: "Song title", type: "text", group: "Content", placeholder: "Title" },
    { key: "artist", label: "Artist", type: "text", group: "Content", placeholder: "Artist name" },
    { key: "cover", label: "Cover (optional)", type: "image", group: "Content" },
    { key: "startPercent", label: "Initial progress (%)", type: "slider", group: "Motion", min: 0, max: 85, step: 1 },
    { key: "totalTime", label: "Song duration (seconds)", type: "number", group: "Content", min: 30, max: 900, step: 1 },
    { key: "showBars", label: "Decorative audio bar", type: "boolean", group: "Content" },
    { key: "label", label: "Header text", type: "text", group: "Content", placeholder: "NOW PLAYING" },
    { key: "radius", label: "Corner radius", type: "slider", group: "Style", min: 20, max: 60, step: 1 },
  ],
  defaults: {
    title: "Golden Hour",
    artist: "Juniper Lane",
    cover: "",
    startPercent: 18,
    totalTime: 222,
    showBars: true,
    duration: 6,
    enter: "slide-up",
    exit: "fade",
    enterDur: 0.5,
    exitDur: 0.35,
    delay: 0.12,
    spring: "lembut",
    label: "NOW PLAYING",
    radius: 40,
  },
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, theme, assets, u } = c;
    const fs = num(c.params, "fontSize", 100) / 100;
    const accent = theme.accent;
    const primary = textColor(c.params, theme);
    const muted = theme.muted;
    const { local, avail } = contentTiming(c);
    if (local < 0) return;
    const springPreset = str(c.params, "spring", "lembut");
    const k = Math.max(0.45, Math.min(1.3, avail / 5));

    const title = str(c.params, "title", "Golden Hour");
    const artist = str(c.params, "artist", "Juniper Lane");
    const totalTime = Math.max(10, num(c.params, "totalTime", 222));
    const startPercent = Math.max(0, Math.min(90, num(c.params, "startPercent", 18)));
    const showBars = bool(c.params, "showBars", true);
    const labelText = str(c.params, "label", "NOW PLAYING").trim() || "NOW PLAYING";
    const radius = Math.max(16, num(c.params, "radius", 40)) * u;
    const coverImg = assets.getImage(str(c.params, "cover", ""));

    const p0 = startPercent / 100;
    const pEnd = 0.96;
    const progress = p0 + (pEnd - p0) * clamp01(local / Math.max(0.5, avail * 0.94));

    const horizontal = safe.w / safe.h >= 1.2;
    const pop = (at: number): number => clamp01(springProgress(local, at * k, springPreset, 0.8));
    const fade = (at: number): number => clamp01(ease("expo-out", segment(local, at * k, at * k + 0.35)));

    const drawBars = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      count: number,
      playFraction: number,
   ): void => {
    if (!showBars || bw <= 10 * u || bh <= 6 * u) return;
    const gap = bw / count;
    const barW = Math.max(2.5 * u, Math.min(6 * u, gap * 0.42));
    for (let i = 0; i < count; i++) {
      const phase = i * 0.73 + hash01(i, 2.3) * 2.2;
      const speed = 1.6 + hash01(i, 5.1) * 1.8;
      const w1 = 0.5 + 0.5 * Math.sin(local * speed + phase);
      const w2 = 0.5 + 0.5 * Math.sin(local * 0.8 + i * 0.45 + 1.3);
      const env = 0.2 + 0.8 * w1 * (0.55 + 0.45 * w2);
      const h = Math.max(barW, bh * env);
      const x = bx + i * gap + (gap - barW) / 2;
      const played = (i + 0.5) / count <= playFraction;
      const color = played ? accent : withAlpha(muted, 0.4);
      fillRR(ctx, x, by + (bh - h), barW, h, barW / 2, withAlpha(color, played ? 0.95 : 0.75));
    }
  };

    const drawControls = (
      cx: number,
      cy: number,
      alpha: number,
      popScale: number,
    ): void => {
      if (alpha <= 0.001) return;
      const sizes = { prev: 26 * u, play: 24 * u, next: 26 * u };
      ctx.save();
      ctx.globalAlpha *= alpha;
      drawGlyph(ctx, "prev", cx - 86 * u, cy, sizes.prev, muted, 2.4 * u);
      drawGlyph(ctx, "next", cx + 86 * u, cy, sizes.next, muted, 2.4 * u);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(popScale, popScale);
      ctx.shadowColor = withAlpha(accent, 0.4);
      ctx.shadowBlur = 16 * u;
      ctx.shadowOffsetY = 5 * u;
      fillCircle(ctx, 0, 0, 28 * u, accent);
      ctx.restore();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(popScale, popScale);
      drawGlyph(ctx, "pause", 0, 0, sizes.play, notifInk(accent), 2.6 * u);
      ctx.restore();
      ctx.restore();
    };

    const drawLabel = (x: number, y: number, align: CanvasTextAlign, alpha: number): void => {
      if (alpha <= 0.001) return;
      const text = labelText;
      const labelSize = 18 * u * fs;
      const textW = Math.min(240 * u, measureWidth(ctx, text, labelSize, 650));
      const textX = align === "center" ? x : x + 24 * u;
      const eqX = align === "center" ? x - textW / 2 - 24 * u : x;
      ctx.save();
      ctx.globalAlpha *= alpha;
      // Three tiny live equalizer bars before the label.
      for (let i = 0; i < 3; i++) {
        const h = (5 + 8 * (0.5 + 0.5 * Math.sin(local * 5 + i * 1.3))) * u;
        fillRR(ctx, eqX + i * 6 * u, y - h / 2 + 1 * u, 3.5 * u, h, 1.75 * u, accent);
      }
      drawText(ctx, text, textX, y, {
        size: labelSize,
        weight: 650,
        color: withAlpha(accent, 0.95),
        align,
        baseline: "middle",
        maxWidth: 240 * u,
        tracking: 1.6 * u,
      });
      ctx.restore();
    };

    const drawProgress = (px: number, pw: number, progY: number, timeY: number, alpha: number): void => {
      if (alpha <= 0.001) return;
      const trackH = 8 * u;
      ctx.save();
      ctx.globalAlpha *= alpha;
      fillRR(ctx, px, progY - trackH / 2, pw, trackH, trackH / 2, withAlpha(muted, 0.28));
      const fillW = Math.max(trackH, pw * progress);
      const grad = linearGradient(ctx, px, 0, px + pw, 0, [
        [0, withAlpha(accent, 0.85)],
        [1, accent],
      ]);
      fillRR(ctx, px, progY - trackH / 2, fillW, trackH, trackH / 2, grad);
      // Knob.
      const knobX = px + fillW;
      ctx.save();
      ctx.shadowColor = withAlpha(accent, 0.5);
      ctx.shadowBlur = 10 * u;
      fillCircle(ctx, knobX, progY, 8 * u, "#ffffff");
      ctx.restore();
      fillCircle(ctx, knobX, progY, 4 * u, accent);

      const timeSize = 18 * u * fs;
      drawText(ctx, formatTime(totalTime * progress), px, timeY, {
        size: timeSize,
        weight: 500,
        color: muted,
        align: "left",
        baseline: "middle",
        maxWidth: pw * 0.4,
      });
      drawText(ctx, formatTime(totalTime), px + pw, timeY, {
        size: timeSize,
        weight: 500,
        color: muted,
        align: "right",
        baseline: "middle",
        maxWidth: pw * 0.4,
      });
      ctx.restore();
    };

    if (horizontal) {
      const cardW = Math.min(safe.w * 0.86, 960 * u);
      const cardH = 380 * u;
      const pad = 36 * u;
      const coverS = cardH - pad * 2;
      const cardX = safe.x + (safe.w - cardW) / 2;
      const cardY = safe.y + (safe.h - cardH) / 2;

      drawPanel(ctx, cardX, cardY, cardW, cardH, theme, {
        radius,
        shadow: true,
        border: true,
        tone: theme.isGlass ? "glass" : "surface",
      });

      // Cover.
      const cp = pop(0.05);
      const coverX = cardX + pad;
      const coverY = cardY + pad;
      ctx.save();
      ctx.globalAlpha *= clamp01(cp * 2.4);
      const cs = 0.9 + 0.1 * cp;
      ctx.translate(coverX + coverS / 2, coverY + coverS / 2);
      ctx.scale(cs, cs);
      ctx.translate(-(coverX + coverS / 2), -(coverY + coverS / 2));
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.32)";
      ctx.shadowBlur = 26 * u;
      ctx.shadowOffsetY = 12 * u;
      fillRR(ctx, coverX, coverY, coverS, coverS, 26 * u, "#1a1235");
      ctx.restore();
      if (coverImg) drawPhotoCover(ctx, coverImg, coverX, coverY, coverS, coverS, { radius: 26 * u });
      else drawProceduralCover(ctx, coverX, coverY, coverS, accent, 26 * u);
      // Hairline border around the cover.
      ctx.save();
      roundRectPath(ctx, coverX, coverY, coverS, coverS, 26 * u);
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.5 * u;
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // Info column.
      const infoX = coverX + coverS + 38 * u;
      const infoR = cardX + cardW - pad;
      const infoW = infoR - infoX;
      const infoTop = cardY + pad;
      const infoBottom = cardY + cardH - pad;

      drawLabel(infoX, infoTop + 10 * u, "left", fade(0.12));

      const titleSize = 40 * u * fs;
      const titleLH = titleSize * 1.2;
      const titleAll = wrapLines(ctx, title, infoW, titleSize, 700);
      const titleLines = Math.min(2, titleAll.length);
      const titleY = infoTop + 32 * u;
      const titleP = fade(0.16);
      ctx.save();
      ctx.globalAlpha *= titleP;
      ctx.translate(0, (1 - titleP) * 14 * u);
      for (let i = 0; i < titleLines; i++) {
        let line = titleAll[i] ?? "";
        if (i === titleLines - 1 && titleAll.length > titleLines) line = `${line.slice(0, Math.max(1, line.length - 1))}…`;
        drawText(ctx, line, infoX, titleY + i * titleLH, {
          size: titleSize,
          weight: 700,
          color: primary,
          baseline: "top",
          maxWidth: infoW,
        });
      }
      ctx.restore();

      const artistSize = 26 * u * fs;
      const artistY = titleY + titleLines * titleLH + 6 * u;
      const artistP = fade(0.22);
      ctx.save();
      ctx.globalAlpha *= artistP;
      ctx.translate(0, (1 - artistP) * 10 * u);
      drawText(ctx, artist, infoX, artistY, {
        size: artistSize,
        weight: 450,
        color: muted,
        baseline: "top",
        maxWidth: infoW,
      });
      ctx.restore();

      // Audio bars between artist and progress.
      const barsTop = artistY + artistSize * 1.25 + 12 * u;
      const progY = infoBottom - 96 * u;
      const barsBottom = progY - 26 * u;
      const barsP = fade(0.3);
      if (barsP > 0) {
        ctx.save();
        ctx.globalAlpha *= barsP;
        drawBars(infoX, barsTop, Math.min(infoW, 460 * u), Math.max(18 * u, barsBottom - barsTop), 34, progress);
        ctx.restore();
      }

      drawProgress(infoX, infoW, progY, progY + 24 * u, fade(0.26));
      const ctrlP = pop(0.34);
      drawControls(infoX + infoW / 2, infoBottom - 28 * u, fade(0.32), 0.7 + 0.3 * ctrlP);
    } else {
      const cardW = Math.min(safe.w * 0.86, 620 * u);
      const pad = 36 * u;
      const infoW = cardW - pad * 2;
      const titleSize = 38 * u * fs;
      const titleLH = titleSize * 1.2;
      const artistSize = 25 * u * fs;
      const titleAll = wrapLines(ctx, title, infoW, titleSize, 700);
      const titleLines = Math.min(2, titleAll.length);
      const titleH = titleLines * titleLH;
      const artistH = artistSize * 1.3;
      const coverS = Math.min(infoW, safe.h * 0.43);
      const labelH = 24 * u;
      const barsH = 46 * u;
      const controlsH = 56 * u;
      const cardH =
        pad +
        coverS +
        30 * u +
        labelH +
        10 * u +
        titleH +
        4 * u +
        artistH +
        14 * u +
        barsH +
        16 * u +
        22 * u +
        8 * u +
        10 * u +
        22 * u +
        controlsH +
        pad;

      const cardX = safe.x + (safe.w - cardW) / 2;
      const cardY = safe.y + (safe.h - cardH) / 2;
      const cx = cardX + cardW / 2;

      drawPanel(ctx, cardX, cardY, cardW, cardH, theme, {
        radius: radius + 2 * u,
        shadow: true,
        border: true,
        tone: theme.isGlass ? "glass" : "surface",
      });

      // Cover.
      const cp = pop(0.05);
      const coverX = cx - coverS / 2;
      const coverY = cardY + pad;
      ctx.save();
      ctx.globalAlpha *= clamp01(cp * 2.4);
      const cs = 0.9 + 0.1 * cp;
      ctx.translate(cx, coverY + coverS / 2);
      ctx.scale(cs, cs);
      ctx.translate(-cx, -(coverY + coverS / 2));
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.32)";
      ctx.shadowBlur = 26 * u;
      ctx.shadowOffsetY = 12 * u;
      fillRR(ctx, coverX, coverY, coverS, coverS, 28 * u, "#1a1235");
      ctx.restore();
      if (coverImg) drawPhotoCover(ctx, coverImg, coverX, coverY, coverS, coverS, { radius: 28 * u });
      else drawProceduralCover(ctx, coverX, coverY, coverS, accent, 28 * u);
      ctx.save();
      roundRectPath(ctx, coverX, coverY, coverS, coverS, 28 * u);
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.5 * u;
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      let y = coverY + coverS + 30 * u;
      drawLabel(cx, y + labelH / 2, "center", fade(0.12));
      y += labelH + 10 * u;

      const titleP = fade(0.16);
      ctx.save();
      ctx.globalAlpha *= titleP;
      ctx.translate(0, (1 - titleP) * 14 * u);
      for (let i = 0; i < titleLines; i++) {
        let line = titleAll[i] ?? "";
        if (i === titleLines - 1 && titleAll.length > titleLines) line = `${line.slice(0, Math.max(1, line.length - 1))}…`;
        drawText(ctx, line, cx, y + i * titleLH, {
          size: titleSize,
          weight: 700,
          color: primary,
          align: "center",
          baseline: "top",
          maxWidth: infoW,
        });
      }
      ctx.restore();
      y += titleH + 4 * u;

      const artistP = fade(0.22);
      ctx.save();
      ctx.globalAlpha *= artistP;
      ctx.translate(0, (1 - artistP) * 10 * u);
      drawText(ctx, artist, cx, y, {
        size: artistSize,
        weight: 450,
        color: muted,
        align: "center",
        baseline: "top",
        maxWidth: infoW,
      });
      ctx.restore();
      y += artistH + 14 * u;

      const barsP = fade(0.3);
      if (barsP > 0) {
        ctx.save();
        ctx.globalAlpha *= barsP;
        const bw = Math.min(infoW, 420 * u);
        drawBars(cx - bw / 2, y, bw, barsH, 28, progress);
        ctx.restore();
      }
      y += barsH + 16 * u;

      // Progress + times.
      const progY = y + 10 * u;
      drawProgress(cx - infoW / 2, infoW, progY, y + 22 * u + 10 * u, fade(0.26));
      y += 22 * u + 8 * u + 10 * u + 22 * u;

      const ctrlP = pop(0.34);
      drawControls(cx, y + controlsH / 2, fade(0.32), 0.7 + 0.3 * ctrlP);
    }
  },
});
