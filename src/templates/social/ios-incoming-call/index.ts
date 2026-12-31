import { clamp01, ease } from "../../../engine/easing";
import { drawGlyph, drawParagraph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, withAlpha } from "../../../engine/draw";
import { defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import type { TemplateDef } from "../../../engine/types";
import {
  avatarImg,
  clipCard,
  closeScene,
  drawClickCursor,
  mixHex,
  openScene,
  socialAvatar,
  timeScale,
  formatTimeCode,
} from "../../_shared/social-kit";
import { drawPulseRing } from "../../_shared/design-kit";

export const iosIncomingCall: TemplateDef = defineTemplate({
  id: "ios-incoming-call",
  omitFields: ["color"],
  name: "Panggilan masuk iOS",
  category: "social",
  categoryLabel: "Sosmed",
  description: "Layar panggilan masuk dengan avatar berdenyut, tombol tolak dan terima, lalu kursor menjawab panggilan.",
  schema: [
    { key: "avatar", label: "Foto pemanggil", type: "image", group: "Konten" },
    { key: "caller", label: "Nama pemanggil", type: "text", group: "Konten" },
    { key: "subtitle", label: "Keterangan", type: "text", group: "Konten" },
    { key: "declineLabel", label: "Label tolak", type: "text", group: "Konten" },
    { key: "acceptLabel", label: "Label terima", type: "text", group: "Konten" },
    { key: "autoAnswer", label: "Kursor menjawab panggilan", type: "boolean", group: "Gerak" },
    { key: "pulse", label: "Kekuatan denyut", type: "slider", group: "Gerak", min: 0.4, max: 1.6, step: 0.05 },
  ],
  defaults: {
    style: "light",
    accent: "#30d158",
    avatar: "",
    caller: "Raka Mahendra",
    subtitle: "Panggilan video",
    declineLabel: "Tolak",
    acceptLabel: "Terima",
    autoAnswer: true,
    pulse: 1,
    duration: 5.5,
    enter: "fade",
    enterDur: 0.4,
    exit: "fade",
    exitDur: 0.4,
    delay: 0.1,
    spring: "memantul",
  },
  getDuration: simpleDuration,
  render(c) {
    const sc = openScene(c, 0.62);
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const ts = timeScale(avail, 4.0);
    const at = (sec: number) => sec * ts;
    const caller = str(c.params, "caller", "Raka Mahendra");
    const subtitle = str(c.params, "subtitle", "Panggilan video");
    const declineLabel = str(c.params, "declineLabel", "Tolak");
    const acceptLabel = str(c.params, "acceptLabel", "Terima");
    const autoAnswer = c.params.autoAnswer !== false;
    const pulse = Math.max(0.2, num(c.params, "pulse", 1));

    clipCard(sc, 44);
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, 44);
    ctx.clip();
    const g = linearGradient(ctx, 0, 0, W, H, [
      [0, "#070b18"],
      [0.45, mixHex(accent, "#0a1626", 0.68)],
      [1, "#04060d"],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const blob = ctx.createRadialGradient(500, 500, 0, 500, 500, 620);
    blob.addColorStop(0, withAlpha(accent, 0.3 * pulse));
    blob.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = blob;
    ctx.fillRect(0, 0, W, H);
    // fine grain-like dots (deterministic grid)
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 70; i++) {
      const x = ((i * 137) % 1000) + 12;
      const y = ((i * 211) % 1612) + 12;
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    // Top label.
    const labelIn = ease("expo-out", clamp01((t - at(0.04)) / 0.42));
    drawText(ctx, "Panggilan masuk", W / 2, 144, {
      size: 27 * S,
      weight: 600,
      color: "rgba(255,255,255,0.78)",
      align: "center",
      baseline: "middle",
      maxWidth: 560,
      alpha: labelIn,
      tracking: 1.2 * S,
    });

    // Avatar and pulse rings.
    const cx = 500;
    const cy = 520;
    const R = 138;
    const startIn = clamp01((t - at(0.02)) / 0.35);
    for (let k = 0; k < 3; k++) {
      const ph = (((t * 0.62 + k / 3) % 1) + 1) % 1;
      ctx.save();
      ctx.globalAlpha *= (1 - ph) * 0.55 * startIn * Math.min(1.3, pulse);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 12 + ph * 150 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha *= clamp01(startIn * 2);
    ctx.translate(cx, cy);
    const s = 0.8 + 0.2 * ease("expo-out", startIn) + Math.sin(t * 2.4) * 0.012;
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);
    ctx.save();
    ctx.shadowColor = withAlpha(accent, 0.5);
    ctx.shadowBlur = 60;
    fillCircle(ctx, cx, cy, R + 6, "#101728");
    ctx.restore();
    socialAvatar(ctx, cx, cy, R, {
      img: avatarImg(sc),
      name: caller,
      accent,
      ring: "rgba(255,255,255,0.85)",
      ringWidth: 7,
    });
    ctx.restore();

    // Caller name.
    const nameIn = ease("expo-out", clamp01((t - at(0.2)) / 0.45));
    drawText(ctx, caller, cx, 752 + (1 - nameIn) * 18, {
      size: 60 * S,
      weight: 700,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: W - 140,
      alpha: nameIn,
      tracking: -1.2 * S,
    });

    // Answer state.
    const answerAt = at(1.65);
    const answered = autoAnswer && t >= answerAt;
    const statusY = 832;
    if (answered) {
      const elapsed = Math.max(0, t - answerAt);
      drawText(ctx, `Terhubung · ${formatTimeCode(Math.floor(elapsed))}`, cx, statusY, {
        size: 30 * S,
        weight: 550,
        color: "#8ef0ad",
        align: "center",
        baseline: "middle",
        maxWidth: W - 160,
      });
      // tiny waveform bars under status
      for (let i = 0; i < 9; i++) {
        const hgt = 8 + 26 * Math.abs(Math.sin(t * 5.2 + i * 0.9)) * (i % 2 === 0 ? 1 : 0.6);
        fillRR(ctx, cx - 110 + i * 26, statusY + 48 - hgt / 2, 12, hgt, 6, withAlpha("#8ef0ad", 0.75));
      }
    } else {
      drawText(ctx, `${subtitle}…`, cx, statusY, {
        size: 30 * S,
        weight: 500,
        color: "rgba(255,255,255,0.74)",
        align: "center",
        baseline: "middle",
        maxWidth: W - 160,
        alpha: nameIn,
      });
    }

    // Bottom buttons.
    const btnY = H - 300;
    const ringY = btnY;
    const decX = 292;
    const accX = 708;
    const br = 88;
    const answeredPop = answered ? 1 + 0.06 * Math.max(0, 1 - Math.abs(t - answerAt - 0.1) / 0.22) : 1;

    // Decline.
    ctx.save();
    ctx.globalAlpha *= 0.92;
    drawPulseRing(ctx, decX, btnY, br + 16, t + 0.6, "#ff453a", 3, 1.7);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    fillCircle(ctx, decX, btnY, br, "#ff453a");
    ctx.restore();
    drawGlyph(ctx, "phone-down", decX, btnY, 72, "#ffffff", 5);
    drawText(ctx, declineLabel, decX, btnY + br + 44, { size: 27 * S, weight: 550, color: "rgba(255,255,255,0.86)", align: "center", baseline: "middle", maxWidth: 220 });
    ctx.restore();

    // Accept.
    ctx.save();
    drawPulseRing(ctx, accX, btnY, br + 16, t, "#30d158", 3, 1.7);
    ctx.translate(accX, btnY);
    ctx.scale(answeredPop, answeredPop);
    ctx.save();
    ctx.shadowColor = withAlpha("#30d158", 0.6);
    ctx.shadowBlur = 38;
    ctx.shadowOffsetY = 10;
    fillCircle(ctx, 0, 0, br, "#30d158");
    ctx.restore();
    drawGlyph(ctx, "phone", 0, 0, 70, "#ffffff", 5);
    ctx.restore();
    drawText(ctx, answered ? "Tersambung" : acceptLabel, accX, btnY + br + 44, { size: 27 * S, weight: 550, color: "rgba(255,255,255,0.9)", align: "center", baseline: "middle", maxWidth: 220 });
    fillRR(ctx, W / 2 - 150, H - 48, 300, 10, 5, "rgba(255,255,255,0.78)");

    if (autoAnswer) drawClickCursor(sc, accX, btnY + 6, answerAt, { from: [930, H - 150], size: 62, tint: "#30d158" });
    void drawParagraph;
    void spring;
    void ringY;
    ctx.restore();
    closeScene(sc);
  },
});
