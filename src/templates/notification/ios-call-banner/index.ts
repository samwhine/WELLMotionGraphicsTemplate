import { clamp01 } from "../../../engine/easing";
import { drawGlyph, drawText, fillCircle, fillRR, linearGradient, roundRectPath, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import type { TemplateDef } from "../../../engine/types";
import { iosPalette } from "../../_shared/ios-kit";
import { avatarImg, clipCard, closeScene, openScene, socialAvatar, timeScale } from "../../_shared/social-kit";

function statusIcons(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  // Signal bars.
  for (let i = 0; i < 4; i++) fillRR(ctx, x + i * 11, y - 6 - i * 5, 7, 12 + i * 5, 2, color);
  // Wi-Fi arcs.
  const wx = x + 78;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const r of [10, 19, 28]) {
    ctx.beginPath();
    ctx.arc(wx, y + 22, r, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.restore();
  fillCircle(ctx, wx, y + 20, 4.5, color);
  // Battery.
  const bx = x + 132;
  ctx.save();
  ctx.strokeStyle = withAlpha(color, 0.5);
  ctx.lineWidth = 3;
  roundRectPath(ctx, bx, y - 12, 46, 24, 8);
  ctx.stroke();
  ctx.restore();
  fillRR(ctx, bx + 4, y - 8, 32, 16, 4, color);
  fillRR(ctx, bx + 49, y - 4, 4, 8, 2, withAlpha(color, 0.5));
}

export const iosCallBanner: TemplateDef = defineTemplate({
  id: "ios-call-banner",
  omitFields: ["color"],
  name: "iOS call banner",
  category: "notification",
  categoryLabel: "Notification",
  description: "iPhone-style incoming call banner: descends from Dynamic Island with avatar, caller name, and pulsating reject and accept buttons.",
  schema: [
    { key: "avatar", label: "Caller photo", type: "image", group: "Content" },
    { key: "caller", label: "Caller name", type: "text", group: "Content" },
    { key: "subtitle", label: "Description", type: "text", group: "Content", placeholder: "Mobile incoming call" },
    { key: "clock", label: "Clock status bar", type: "text", group: "Content", placeholder: "9:41" },
    {
      key: "screen",
      label: "Phone screen",
      type: "select",
      group: "Style",
      options: [
        { value: "full", label: "Full screen (wallpaper)" },
        { value: "bare", label: "Banner only (no phone)" },
      ],
    },
    { key: "radius", label: "Banner corner radius", type: "slider", group: "Style", min: 24, max: 50, step: 1 },
    { key: "showRings", label: "Accept pulse rings", type: "boolean", group: "Motion" },
  ],
  defaults: {
    style: "light",
    accent: "#34c759",
    screen: "full",
    avatar: "",
    caller: "Sinta Prameswari",
    subtitle: "Mobile incoming call",
    clock: "9:41",
    duration: 4.4,
    enter: "fade",
    enterDur: 0.35,
    exit: "fade",
    exitDur: 0.35,
    delay: 0.1,
    spring: "memantul",
    radius: 50,
    showRings: true,
  },
  getDuration: simpleDuration,
  render(c) {
    const bare = str(c.params, "screen", "full") === "bare";
    const sc = openScene(c, bare ? c.width / c.height : 0.5625, bare ? { panel: false } : {});
    const { ctx, W, H, fs: S, t, avail, accent, spring } = sc;
    const pal = iosPalette(sc.theme);
    const ts = timeScale(avail, 3.8);
    const at = (sec: number) => sec * ts;
    const caller = str(c.params, "caller", "Sinta Prameswari").trim() || "Sinta Prameswari";
    const subtitle = str(c.params, "subtitle", "Mobile incoming call");
    const clock = str(c.params, "clock", "9:41").trim() || "9:41";
    const radius = Math.max(16, Math.min(50, num(c.params, "radius", 50)));
    const showRings = bool(c.params, "showRings", true);

    if (!bare) {
      clipCard(sc, 44);
      ctx.save();
      roundRectPath(ctx, 0, 0, W, H, 44);
      ctx.clip();

      // iOS wallpaper gradient with soft colour blobs.
      const g = linearGradient(ctx, 0, 0, W * 0.8, H, [
        [0, "#0b1c45"],
        [0.4, "#2c2a78"],
        [0.72, "#7b2e73"],
        [1, "#c4523f"],
      ]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const blob1 = ctx.createRadialGradient(790, 280, 0, 790, 280, 420);
      blob1.addColorStop(0, "rgba(255,159,10,0.42)");
      blob1.addColorStop(1, "rgba(255,159,10,0)");
      ctx.fillStyle = blob1;
      ctx.fillRect(0, 0, W, H);
      const blob2 = ctx.createRadialGradient(180, 1500, 0, 180, 1500, 620);
      blob2.addColorStop(0, "rgba(10,132,255,0.4)");
      blob2.addColorStop(1, "rgba(10,132,255,0)");
      ctx.fillStyle = blob2;
      ctx.fillRect(0, 0, W, H);

      // Status bar.
      drawText(ctx, clock, 56, 78, { size: 36 * S, weight: 600, color: "#ffffff", baseline: "middle", maxWidth: 200 });
      statusIcons(ctx, 690, 80, "#ffffff");

      // Dynamic Island.
      const islandW = 284;
      const islandH = 78;
      fillRR(ctx, W / 2 - islandW / 2, 40, islandW, islandH, islandH / 2, "#000000");
    }

    // Banner.
    const bw = 920;
    const bh = 200;
    const bx = (W - bw) / 2;
    const restY = bare ? (H - bh) / 2 : 164;
    const sp = springProgress(t, at(0.1), spring, 0.66);
    const slide = clamp01(sp);
    const by = restY - (1 - slide) * (bh + 140);
    const alpha = clamp01(sp * 2.6);
    if (alpha > 0.002) {
      ctx.save();
      ctx.globalAlpha *= alpha;
      fillRR(ctx, bx, by, bw, bh, radius, "rgba(30,30,34,0.86)");
      strokeRR(ctx, bx + 1, by + 1, bw - 2, bh - 2, Math.max(1, radius - 1), "rgba(255,255,255,0.16)", 2.5);
      // avatar
      socialAvatar(ctx, bx + 86, by + bh / 2, 58, { img: avatarImg(sc), name: caller, accent: pal.green, ring: "rgba(255,255,255,0.2)", ringWidth: 4 });
      drawText(ctx, caller, bx + 174, by + 76, { size: 38 * S, weight: 700, color: "#ffffff", baseline: "middle", maxWidth: 470 });
      drawText(ctx, subtitle, bx + 174, by + 126, { size: 26 * S, weight: 500, color: "rgba(235,235,245,0.62)", baseline: "middle", maxWidth: 470 });

      // Accept button with pulsing rings.
      const ax = bx + bw - 78;
      const ay = by + bh / 2;
      const ap = clamp01(springProgress(t, at(0.24), spring, 0.55));
      if (ap > 0.002) {
        const rr = 46 * ap;
        if (showRings) {
          for (let k = 0; k < 2; k++) {
            const ph = (((t * 0.7 + k / 2) % 1) + 1) % 1;
            ctx.save();
            ctx.globalAlpha *= (1 - ph) * 0.5 * ap;
            ctx.strokeStyle = accent;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(ax, ay, rr + 8 + ph * 46, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        fillCircle(ctx, ax, ay, rr, accent);
        drawGlyph(ctx, "phone", ax, ay, 42 * ap, "#ffffff", 5);
      }

      // Decline button.
      const dp = clamp01(springProgress(t, at(0.32), spring, 0.55));
      if (dp > 0.002) {
        const dx = bx + bw - 184;
        fillCircle(ctx, dx, ay, 46 * dp, "#ff3b30");
        drawGlyph(ctx, "phone-down", dx, ay, 40 * dp, "#ffffff", 5);
      }
      ctx.restore();
    }
    closeScene(sc);
  },
});
