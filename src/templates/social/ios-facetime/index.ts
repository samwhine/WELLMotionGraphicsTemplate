import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, withAlpha } from "../../../engine/draw";
import { defineTemplate, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { drawIphoneChrome, iosPalette } from "../../_shared/ios-kit";
import { avatarImg, clipCard, closeScene, openScene, socialAvatar, timeScale } from "../../_shared/social-kit";

export const iosFaceTime: TemplateDef = defineTemplate({
  id: "ios-facetime",
  name: "FaceTime incoming call",
  category: "social",
  categoryLabel: "Social",
  description: "FaceTime incoming call screen: dark green gradient, pulsing avatar, caller name, and the decline / accept buttons.",
  schema: [
    { key: "avatar", label: "Caller photo", type: "image", group: "Content" },
    { key: "caller", label: "Caller name", type: "text", group: "Content" },
    { key: "subtitle", label: "Subtitle", type: "text", group: "Content" },
    { key: "showWordmark", label: "Show FaceTime wordmark", type: "boolean", group: "Style" },
    { key: "pulseRings", label: "Show pulse rings", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#30d158",
    avatar: "",
    caller: "Sinta Prameswari",
    subtitle: "FaceTime video…",
    showWordmark: true,
    pulseRings: true,
    duration: 5,
    enter: "fade",
    exit: "fade",
    enterDur: 0.35,
    exitDur: 0.35,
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
    const caller = str(c.params, "caller", "Sinta Prameswari").trim() || "Sinta Prameswari";
    const subtitle = str(c.params, "subtitle", "FaceTime video…");
    const showWordmark = c.params.showWordmark !== false;
    const pulseRings = c.params.pulseRings !== false;

    clipCard(sc, 44);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 44);
    ctx.clip();

    // Dark green call background.
    const g = linearGradient(ctx, 0, 0, W, H, [
      [0, "#123a2a"],
      [0.45, "#0c3a2c"],
      [1, "#04140f"],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawIphoneChrome(ctx, W, { color: "#ffffff" });
    const glow = ctx.createRadialGradient(W / 2, 560, 0, W / 2, 560, 620);
    glow.addColorStop(0, withAlpha(accent, 0.24));
    glow.addColorStop(1, withAlpha(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // FaceTime wordmark.
    if (showWordmark) {
      drawGlyph(ctx, "video", W / 2 - 78, 206, 40, "#ffffff", 4);
      drawText(ctx, "FaceTime", W / 2 + 12, 206, {
        size: 40 * S,
        weight: 700,
        color: "#ffffff",
        align: "center",
        baseline: "middle",
        maxWidth: 420,
      });
    }

    // Avatar + pulse rings.
    const cx = W / 2;
    const cy = 520;
    const R = 132;
    const inP = clamp01((t - at(0.04)) / 0.4);
    for (let k = 0; k < (pulseRings ? 3 : 0); k++) {
      const ph = (((t * 0.55 + k / 3) % 1) + 1) % 1;
      ctx.save();
      ctx.globalAlpha *= (1 - ph) * 0.45 * inP;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 10 + ph * 130, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    socialAvatar(ctx, cx, cy, R, { img: avatarImg(sc), name: caller, accent, ring: "rgba(255,255,255,0.22)", ringWidth: 6 });

    drawText(ctx, caller, cx, cy + R + 96, {
      size: 56 * S,
      weight: 700,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
      maxWidth: W - 140,
      alpha: inP,
    });
    drawText(ctx, subtitle, cx, cy + R + 168, {
      size: 32 * S,
      weight: 500,
      color: "rgba(235,235,245,0.7)",
      align: "center",
      baseline: "middle",
      maxWidth: W - 140,
      alpha: inP,
    });

    // Decline / accept buttons.
    const btnY = H - 330;
    const off = 190;
    const decP = clamp01(springProgress(t, at(0.22), spring, 0.5));
    const accP = clamp01(springProgress(t, at(0.3), spring, 0.5));
    if (decP > 0.002) {
      const r = 70 * decP;
      fillCircle(ctx, cx - off, btnY, r, "#ff453a");
      drawGlyph(ctx, "phone-down", cx - off, btnY, 58 * decP, "#ffffff", 5);
      drawText(ctx, "Decline", cx - off, btnY + 116, { size: 27 * S, weight: 500, color: "rgba(235,235,245,0.82)", align: "center", baseline: "middle", maxWidth: 220 });
    }
    if (accP > 0.002) {
      const r = 70 * accP;
      fillCircle(ctx, cx + off, btnY, r, accent);
      drawGlyph(ctx, "video", cx + off, btnY, 58 * accP, "#ffffff", 4);
      drawText(ctx, "Accept", cx + off, btnY + 116, { size: 27 * S, weight: 500, color: "rgba(235,235,245,0.82)", align: "center", baseline: "middle", maxWidth: 220 });
    }

    // Bottom actions.
    const actIn = clamp01((t - at(0.5)) / 0.4);
    drawText(ctx, "Remind Me", 150, H - 120, { size: 26 * S, weight: 500, color: withAlpha("#ffffff", 0.8 * actIn), align: "center", baseline: "middle", maxWidth: 220 });
    drawText(ctx, "Message", W - 150, H - 120, { size: 26 * S, weight: 500, color: withAlpha("#ffffff", 0.8 * actIn), align: "center", baseline: "middle", maxWidth: 220 });
    fillRR(ctx, W / 2 - 140, H - 44, 280, 10, 5, "rgba(255,255,255,0.7)");

    ctx.restore();
    closeScene(sc);
    void pal;
  },
});
