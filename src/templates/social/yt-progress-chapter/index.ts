import { clamp, clamp01, ease } from "../../../engine/easing";
import { drawText, fillCircle, fillRR, linearGradient, roundRectPath, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  brandBadge,
  clipCard,
  closeScene,
  drawRefPhoto,
  formatTimeCode,
  openScene,
  parseTimeCode,
  photoAt,
  pop,
  readChapters,
  timeScale,
} from "../../_shared/social-kit";

export const ytProgressChapter: TemplateDef = defineTemplate({
  id: "yt-progress-chapter",
  omitFields: ["color"],
  name: "YouTube chapter progress",
  category: "social",
  categoryLabel: "Social",
  description: "Video player with a progress bar that goes through chapters and changing active chapter titles.",
  schema: [
    { key: "videoTitle", label: "Video title", type: "text", group: "Content" },
    { key: "channel", label: "Channel name", type: "text", group: "Content" },
    {
      key: "chapters",
      label: "List of chapters",
      type: "list",
      group: "Content",
      minItems: 2,
      maxItems: 6,
      itemLabelKey: "title",
      itemFields: [
        { key: "time", label: "Start time (m:ss)", type: "text", placeholder: "0:00" },
        { key: "title", label: "Chapter title", type: "text" },
      ],
      defaultItem: { time: "0:00", title: "Intro" },
    },
    { key: "videoDuration", label: "Video duration (sec)", type: "number", group: "Content", min: 10, max: 7200, step: 1 },
    { key: "photo", label: "Photo video", type: "image", group: "Content" },
    { key: "showChannel", label: "Show the channel & title overlay", type: "boolean", group: "Style" },
    { key: "showTimecodes", label: "Show chapter time markers", type: "boolean", group: "Style" },
  ],
  defaults: {
    style: "light",
    accent: "#FF0000",
    videoTitle: "How to make smooth transitions in motion graphics",
    channel: "Motion Studio",
    chapters: [
      { time: "0:00", title: "Intro" },
      { time: "0:45", title: "Prepare assets" },
      { time: "1:40", title: "Set timings" },
      { time: "2:35", title: "Final touches" },
    ],
    videoDuration: 210,
    photo: "",
    showChannel: true,
    showTimecodes: true,
    duration: 8,
    enter: "fade",
    enterDur: 0.5,
    exit: "fade",
    exitDur: 0.4,
    delay: 0.1,
    spring: "lembut",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 1.55, { panel: false, maxW: 0.94, maxH: 0.92, radius: 36 });
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const ts = timeScale(avail, 5.6);
    const at = (sec: number) => sec * ts;
    const videoTitle = str(c.params, "videoTitle", "");
    const channel = str(c.params, "channel", "Motion Studio");
    const showChannel = bool(c.params, "showChannel", true);
    const showTimecodes = bool(c.params, "showTimecodes", true);
    const totalRaw = num(c.params, "videoDuration", 210);
    const total = Math.max(10, totalRaw);
    const chapters = readChapters(c.params)
      .map((ch) => ({ title: ch.title, start: clamp(parseTimeCode(ch.time), 0, total - 1) }))
      .sort((a, b) => a.start - b.start)
      .slice(0, 8);
    const p = clamp01(t / Math.max(0.3, avail));
    const curTime = p * total;

    // Video frame.
    clipCard(sc, 36);
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, 36);
    ctx.clip();
    const kb = 1.03 + 0.07 * ease("ease-out", p);
    drawRefPhoto(ctx, photoAt(sc, 0), 0, 0, W, H, { zoomBoost: kb });

    // Scrims.
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, H * 0.34, [
      [0, "rgba(5,7,12,0.8)"],
      [0.6, "rgba(5,7,12,0.28)"],
      [1, "rgba(5,7,12,0)"],
    ]);
    ctx.fillRect(0, 0, W, H * 0.34);
    ctx.fillStyle = linearGradient(ctx, 0, H * 0.5, 0, H, [
      [0, "rgba(5,7,12,0)"],
      [0.55, "rgba(5,7,12,0.62)"],
      [1, "rgba(5,7,12,0.94)"],
    ]);
    ctx.fillRect(0, H * 0.5, W, H * 0.5);

    // Top overlay: channel + video title.
    if (showChannel) {
      brandBadge(sc, "youtube", 76, 70, 24);
      drawText(ctx, channel, 112, 63, { size: 24 * S, weight: 650, color: "#ffffff", baseline: "middle", maxWidth: 420 });
      drawText(ctx, videoTitle, 112, 96, { size: 21 * S, weight: 500, color: "rgba(255,255,255,0.72)", baseline: "middle", maxWidth: W - 240 });
    }
    const chapterIdx = Math.max(0, chapters.reduce((acc, ch, i) => (ch.start <= curTime ? i : acc), 0));
    const countLabel = `Bab ${chapterIdx + 1}/${Math.max(1, chapters.length)}`;
    fillRR(ctx, W - 190, 48, 144, 44, 22, "rgba(0,0,0,0.5)");
    drawText(ctx, countLabel, W - 118, 71, { size: 21 * S, weight: 600, color: "#ffffff", align: "center", baseline: "middle", maxWidth: 124 });

    // Centre play indicator that fades as playback starts.
    const playFade = 1 - clamp01(p / 0.16);
    if (playFade > 0.01) {
      const pp = pop(sc, at(0.08), 0.85, spring);
      const sc2 = 0.7 + 0.3 * Math.min(1.06, pp);
      ctx.save();
      ctx.globalAlpha = playFade * clamp01(pp * 2);
      ctx.translate(W / 2, H * 0.42);
      ctx.scale(sc2, sc2);
      fillCircle(ctx, 0, 0, 62, "rgba(0,0,0,0.5)");
      strokeRR(ctx, -62, -62, 124, 124, 62, "rgba(255,255,255,0.32)", 2.5);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-18, -28);
      ctx.lineTo(32, 0);
      ctx.lineTo(-18, 28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Active chapter title.
    const current = chapters[chapterIdx];
    const nextStart = chapterIdx + 1 < chapters.length ? chapters[chapterIdx + 1].start : total;
    const chSpan = Math.max(0.5, nextStart - (current?.start ?? 0));
    const chLocal = clamp01((curTime - (current?.start ?? 0)) / chSpan);
    const titleScale = 1 + 0.035 * Math.sin(Math.min(1, chLocal * 5) * Math.PI);
    const titleY = H - 176;
    ctx.save();
    ctx.translate(56, titleY);
    ctx.scale(titleScale, titleScale);
    fillCircle(ctx, 9, 0, 9, accent);
    drawText(ctx, current ? current.title : "Video", 34, 1, {
      size: 42 * S,
      weight: 700,
      color: "#ffffff",
      baseline: "middle",
      maxWidth: W - 360,
      tracking: -0.6 * S,
    });
    ctx.restore();
    drawText(ctx, `${formatTimeCode(curTime)} / ${formatTimeCode(total)}`, W - 56, titleY + 2, {
      size: 25 * S,
      weight: 600,
      color: "rgba(255,255,255,0.82)",
      align: "right",
      baseline: "middle",
      maxWidth: 260,
    });

    // Progress bar with chapter ticks.
    const barX = 56;
    const barW = W - 112;
    const barY = H - 96;
    const barH = 12;
    fillRR(ctx, barX, barY, barW, barH, barH / 2, "rgba(255,255,255,0.28)");
    // buffered hint
    const buffered = Math.min(1, p + 0.12);
    fillRR(ctx, barX, barY, Math.max(barH, barW * buffered), barH, barH / 2, "rgba(255,255,255,0.18)");
    // played
    const playedW = Math.max(barH, barW * p);
    const grad = linearGradient(ctx, barX, 0, barX + barW, 0, [
      [0, accent],
      [1, accent],
    ]);
    fillRR(ctx, barX, barY, playedW, barH, barH / 2, grad);
    // chapter tick marks
    for (let i = 1; i < chapters.length; i++) {
      const x = barX + (chapters[i].start / total) * barW;
      fillRR(ctx, x - 2, barY - 5, 4, barH + 10, 2, "rgba(0,0,0,0.45)");
      fillRR(ctx, x - 1.2, barY - 4, 2.4, barH + 8, 1.2, "rgba(255,255,255,0.85)");
    }
    // knob
    const kx = barX + barW * p;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    fillCircle(ctx, kx, barY + barH / 2, barH + 4, "#ffffff");
    ctx.restore();
    fillCircle(ctx, kx, barY + barH / 2, barH - 1, accent);

    // Chapter time markers under the bar (first, middle, last only if space).
    if (showTimecodes) {
      const labels = chapters.length <= 4 ? chapters : [chapters[0], current, chapters[chapters.length - 1]];
      for (let i = 0; i < labels.length; i++) {
        const ch = labels[i];
        if (!ch) continue;
        const x = clamp(barX + (ch.start / total) * barW, barX, barX + barW - 50);
        const active = ch.start === current?.start;
        drawText(ctx, formatTimeCode(ch.start), x, barY + barH + 24, {
          size: 18 * S,
          weight: active ? 700 : 500,
          color: active ? "#ffffff" : "rgba(255,255,255,0.6)",
          baseline: "middle",
          maxWidth: 90,
          alpha: clamp01((t - at(0.3)) / 0.5),
        });
      }
    }
    strokeRR(ctx, 1, 1, W - 2, H - 2, 35, "rgba(255,255,255,0.14)", 2);
    ctx.restore();
    ctx.restore();
    closeScene(sc);
  },
});
