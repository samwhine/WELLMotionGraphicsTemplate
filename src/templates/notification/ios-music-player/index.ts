import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { clipCard, closeScene, openScene, timeScale } from "../../_shared/social-kit";

function clockText(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const iosMusicPlayer: TemplateDef = defineTemplate({
  id: "ios-music-player",
  omitFields: ["color"],
  name: "Now Playing iOS",
  category: "notification",
  categoryLabel: "Notification",
  description: "iPhone-style Now Playing screen: rounded album art, song titles, a running progress bar, and play controls with glass buttons.",
  schema: [
    { key: "track", label: "Song title", type: "text", group: "Content" },
    { key: "artist", label: "Artist", type: "text", group: "Content" },
    { key: "album", label: "Albums", type: "text", group: "Content" },
    { key: "totalSeconds", label: "Song duration (seconds)", type: "slider", group: "Content", min: 30, max: 600, step: 1 },
    { key: "screen", label: "Phone screen", type: "select", group: "Style", options: [{ value: "full", label: "Full screen (blurred cover)" }, { value: "bare", label: "Player only (no phone)" }] },
    { key: "artRadius", label: "Album art corner radius", type: "slider", group: "Style", min: 16, max: 80, step: 1 },
    { key: "showVolume", label: "Volume slider", type: "boolean", group: "Content" },
  ],
  defaults: {
    style: "light",
    accent: "#ff9500",
    track: "Golden Hour",
    artist: "Sinta Prameswari",
    screen: "full",
    album: "Dusk",
    totalSeconds: 204,
    duration: 4.8,
    enter: "fade",
    enterDur: 0.35,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "lembut",
    artRadius: 46,
    showVolume: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const bare = str(c.params, "screen", "full") === "bare";
    const sc = openScene(c, 0.4615, bare ? { panel: false } : {});
    const { ctx, W, H, fs: S, t, avail, spring, theme } = sc;
    const pal = iosPalette(theme);
    const ts = timeScale(avail, 4.2);
    const at = (sec: number) => sec * ts;
    const track = str(c.params, "track", "Golden Hour");
    const artist = str(c.params, "artist", "Sinta Prameswari");
    const album = str(c.params, "album", "Senja");
    const total = Math.max(30, Math.min(600, Number(c.params.totalSeconds) || 204));
    const artRadius = Math.max(12, Math.min(80, num(c.params, "artRadius", 46)));
    const showVolume = bool(c.params, "showVolume", true);

    if (!bare) {
      clipCard(sc, 44);
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();

      // Blurred album backdrop.
      const bg = linearGradient(ctx, 0, 0, W, H, [
        [0, "#2a1c3c"],
        [0.45, "#5a2a53"],
        [1, "#1a1424"],
      ]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
      const glow = ctx.createRadialGradient(500, 600, 0, 500, 600, 700);
      glow.addColorStop(0, "rgba(255,149,10,0.35)");
      glow.addColorStop(1, "rgba(255,149,10,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

    }

    const inP = clamp01(springProgress(t, at(0.04), spring, 0.6));

    // Grabber + header.
    fillRR(ctx, W / 2 - 64, 46, 128, 14, 7, "rgba(255,255,255,0.42)");
    drawText(ctx, album.toUpperCase(), W / 2, 122, {
      size: 24 * S,
      weight: 600,
      color: "rgba(235,235,245,0.62)",
      align: "center",
      baseline: "middle",
      maxWidth: 620,
      tracking: 1.6,
      alpha: inP,
    });

    // Album art.
    const artSize = 720;
    const ax = (W - artSize) / 2;
    const ay = 190;
    ctx.save();
    ctx.globalAlpha *= inP;
    ctx.translate(W / 2, ay + artSize / 2);
    const s = 0.9 + 0.1 * Math.min(1.03, springProgress(t, at(0.04), spring, 0.6));
    ctx.scale(s, s);
    ctx.translate(-W / 2, -(ay + artSize / 2));
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 70;
    ctx.shadowOffsetY = 30;
    const cover = linearGradient(ctx, ax, ay, ax + artSize, ay + artSize, [
      [0, pal.orange],
      [0.45, pal.pink],
      [1, pal.purple],
    ]);
    fillRR(ctx, ax, ay, artSize, artSize, artRadius, cover);
    ctx.restore();

    // Disc motif on the cover.
    ctx.save();
    ctx.globalAlpha *= inP;
    roundRectPath(ctx, ax, ay, artSize, artSize, artRadius);
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(ax + artSize / 2, ay + artSize / 2, artSize * 0.17 * i, 0, Math.PI * 2);
      ctx.stroke();
    }
    fillCircle(ctx, ax + artSize / 2, ay + artSize / 2, artSize * 0.1, "rgba(255,255,255,0.9)");
    fillCircle(ctx, ax + artSize / 2, ay + artSize / 2, artSize * 0.035, "rgba(0,0,0,0.5)");
    ctx.restore();

    // Title + artist.
    drawText(ctx, track, W / 2, ay + artSize + 88, {
      size: 46 * S,
      weight: 700,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: 860,
      alpha: inP,
    });
    drawText(ctx, artist, W / 2, ay + artSize + 142, {
      size: 31 * S,
      weight: 500,
      color: "rgba(235,235,245,0.64)",
      align: "center",
      baseline: "middle",
      maxWidth: 860,
      alpha: inP,
    });

    // Progress bar.
    const barW = 840;
    const barX = (W - barW) / 2;
    const barY = ay + artSize + 218;
    const frac = 0.22 + 0.16 * ease("linear", clamp01(t / Math.max(0.5, avail)));
    fillRR(ctx, barX, barY, barW, 14, 7, "rgba(255,255,255,0.24)");
    fillRR(ctx, barX, barY, Math.max(14, barW * frac), 14, 7, "rgba(255,255,255,0.86)");
    drawText(ctx, clockText(total * frac), barX, barY + 46, {
      size: 24 * S,
      weight: 500,
      color: "rgba(235,235,245,0.62)",
      baseline: "middle",
      maxWidth: 160,
    });
    drawText(ctx, `-${clockText(total * (1 - frac))}`, barX + barW, barY + 46, {
      size: 24 * S,
      weight: 500,
      color: "rgba(235,235,245,0.62)",
      align: "right",
      baseline: "middle",
      maxWidth: 160,
    });

    // Transport controls.
    const cy = barY + 170;
    const press = clamp01((t - at(1.3)) / 0.3);
    drawGlyph(ctx, "prev", W / 2 - 200, cy, 84, "#ffffff", 4);
    drawGlyph(ctx, "next", W / 2 + 200, cy, 84, "#ffffff", 4);
    const pr = 84;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    fillCircle(ctx, W / 2, cy, pr, "rgba(255,255,255,0.92)");
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2, cy);
    const ps = 1 - 0.06 * Math.sin(Math.PI * press);
    ctx.scale(ps, ps);
    drawGlyph(ctx, "pause", 0, 0, 74, "#1c1c1e", 0);
    ctx.restore();

    // Volume slider.
    if (showVolume) {
      const vy = cy + 130;
      drawGlyph(ctx, "volume", W / 2 - 400, vy, 34, "rgba(235,235,245,0.7)", 4);
      fillRR(ctx, W / 2 - 330, vy - 7, 660, 14, 7, "rgba(255,255,255,0.22)");
      fillRR(ctx, W / 2 - 330, vy - 7, 660 * 0.56, 14, 7, "rgba(255,255,255,0.82)");
    }

    if (!bare) fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.78)");
    closeScene(sc);
  },
});
