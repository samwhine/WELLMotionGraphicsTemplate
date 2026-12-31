import { clamp, clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoReflection } from "../../../engine/transitions";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

function wrapIndex(i: number, n: number): number {
  return ((i % n) + n) % n;
}

function signedOffset(i: number, pos: number, n: number): number {
  let d = i - pos;
  const half = n / 2;
  while (d > half) d -= n;
  while (d < -half) d += n;
  return d;
}

export const collageCarousel3d: TemplateDef = defineTemplate({
  id: "carousel-3d",
  omitFields: ["color"],
  name: "3D Carousel",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Coverflow 3D rotates with depth, floor reflection and crop per photo. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["kenBurns", "gap", "photoStagger"]),
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Memories" },
    { key: "subtitle", label: "Subtitle (optional)", type: "text", group: "Content", placeholder: "Summer 2026" },
    { key: "speed", label: "Rotary speed", type: "slider", group: "Motion", min: 0.3, max: 2.5, step: 0.05 },
    { key: "showReflection", label: "Floor reflection", type: "boolean", group: "Style" },
    { key: "showDots", label: "Point indicator", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(5, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    radius: 30,
    gap: 16,
    speed: 1,
    title: "Memories",
    subtitle: "",
    showReflection: true,
    showDots: true,
    border: false,
    kenBurns: false,
    photoTransition: "zoom",
    spring: "lembut",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 10);
    const n = photos.length;
    if (n === 0) return;
    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const speed = num(params, "speed", 1);
    const title = str(params, "title", "");
    const subtitle = str(params, "subtitle", "").trim();
    const showReflection = bool(params, "showReflection", true);
    const showDots = bool(params, "showDots", true);
    const showBorder = bool(params, "border", false);
    const fs = num(params, "fontSize", 100) / 100;
    const radius = num(params, "radius", 30) * u;
    const titleSize = Math.min(64 * u * fs, safe.h * 0.075);
    const titleH = title || subtitle
      ? subtitle
        ? Math.min(safe.h * 0.22, titleSize * 2.1)
        : Math.min(safe.h * 0.16, 150 * u * fs)
      : 0;

    // Continuous rotation with a tiny hold at each full revolution would break the loop, so keep it smooth.
    const cycles = Math.max(1, (timing.avail / 5.5) * speed);
    const pos = n > 1 ? (local / timing.avail) * cycles * n + 0.0001 : 0;
    const enter = clamp01(local / Math.max(0.3, Math.min(0.8, timing.avail * 0.3)));
    const enterEase = 1 - Math.pow(1 - enter, 3);

    const stageW = safe.w * 0.9;
    const stageH = safe.h * 0.62 - titleH;
    const cardW = Math.min(stageW * (n <= 3 ? 0.52 : 0.42), stageH * 1.25 * (n <= 2 ? 1.02 : 0.94));
    const cardH = cardW * 0.72;
    const cx = safe.x + safe.w / 2;
    const cy = safe.y + titleH + stageH * 0.48;

    // Soft stage glow behind cards.
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, stageW * 0.55);
    glow.addColorStop(0, withAlpha(theme.accent, theme.mode === "light" ? 0.14 : 0.22));
    glow.addColorStop(1, withAlpha(theme.accent, 0));
    ctx.save();
    ctx.fillStyle = glow;
    ctx.fillRect(safe.x, safe.y, safe.w, safe.h);
    ctx.restore();

    if (title) {
      drawText(ctx, title, cx, safe.y + titleH * (subtitle ? 0.34 : 0.42), {
        size: titleSize,
        weight: 700,
        color: theme.text,
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.8,
        alpha: enterEase,
      });
    }
    if (subtitle) {
      drawText(ctx, subtitle, cx, safe.y + titleH * (title ? 0.74 : 0.5), {
        size: titleSize * 0.4,
        weight: 550,
        color: withAlpha(theme.text, 0.62),
        align: "center",
        baseline: "middle",
        maxWidth: safe.w * 0.78,
        alpha: enterEase,
      });
    }

    // Sort far-to-near so the center card is drawn last.
    const order = Array.from({ length: n }, (_, i) => i)
      .map((i) => ({ i, d: signedOffset(i, pos, n) }))
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d));

    for (const { i, d } of order) {
      const ad = Math.abs(d);
      if (ad > 2.9) continue;
      const photo = photos[i];
      const ang = clamp(d * 0.62, -1.15, 1.15);
      const cos = Math.cos(ang);
      const depth = clamp(1 - ad * 0.16, 0.5, 1);
      const scale = depth * (0.86 + 0.14 * enterEase);
      const x = cx + d * cardW * 0.56;
      const y = cy + ad * cardH * 0.035;
      const alpha = clamp01(1 - Math.max(0, ad - 1.6) * 0.75) * clamp01((1 + enterEase) * 1.2 - ad * 0.15);
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.rotate(Math.sin(ang) * 0.035);
      ctx.scale(Math.max(0.08, Math.abs(cos)) * scale, scale);

      // Card shadow
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = (34 - ad * 8) * u;
      ctx.shadowOffsetY = 18 * u;
      ctx.fillStyle = "#101218";
      ctx.beginPath();
      const rw = cardW;
      const rh = cardH;
      const rr = Math.min(radius, rw / 2, rh / 2);
      ctx.moveTo(-rw / 2 + rr, -rh / 2);
      ctx.arcTo(rw / 2, -rh / 2, rw / 2, rh / 2, rr);
      ctx.arcTo(rw / 2, rh / 2, -rw / 2, rh / 2, rr);
      ctx.arcTo(-rw / 2, rh / 2, -rw / 2, -rh / 2, rr);
      ctx.arcTo(-rw / 2, -rh / 2, rw / 2, -rh / 2, rr);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawPhotoCover(ctx, assets.getImage(photo.src), -cardW / 2, -cardH / 2, cardW, cardH, {
        zoom: photo.zoom,
        panX: photo.panX,
        panY: photo.panY,
        radius,
      });
      // Glass edge highlight
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = Math.max(1.2, 2 * u);
      ctx.beginPath();
      const rr2 = Math.min(radius, cardW / 2, cardH / 2);
      ctx.moveTo(-cardW / 2 + rr2, -cardH / 2);
      ctx.arcTo(cardW / 2, -cardH / 2, cardW / 2, cardH / 2, rr2);
      ctx.arcTo(cardW / 2, cardH / 2, -cardW / 2, cardH / 2, rr2);
      ctx.arcTo(-cardW / 2, cardH / 2, -cardW / 2, -cardH / 2, rr2);
      ctx.arcTo(-cardW / 2, -cardH / 2, cardW / 2, -cardH / 2, rr2);
      ctx.closePath();
      ctx.stroke();
      // Optional crisp white gallery frame.
      if (showBorder) {
        const inset = Math.max(3 * u, Math.min(cardW, cardH) * 0.035);
        strokeRR(
          ctx,
          -cardW / 2 + inset,
          -cardH / 2 + inset,
          cardW - inset * 2,
          cardH - inset * 2,
          Math.max(0, radius - inset * 0.6),
          "rgba(255,255,255,0.92)",
          Math.max(2, 5 * u),
        );
      }
      // Depth shade on side cards
      if (ad > 0.05) {
        const shade = ctx.createLinearGradient(-cardW / 2, 0, cardW / 2, 0);
        shade.addColorStop(0, `rgba(0,0,0,${clamp01(ad * 0.22)})`);
        shade.addColorStop(1, `rgba(0,0,0,${clamp01(ad * 0.32)})`);
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(-cardW / 2 + rr2, -cardH / 2);
        ctx.arcTo(cardW / 2, -cardH / 2, cardW / 2, cardH / 2, rr2);
        ctx.arcTo(cardW / 2, cardH / 2, -cardW / 2, cardH / 2, rr2);
        ctx.arcTo(-cardW / 2, cardH / 2, -cardW / 2, -cardH / 2, rr2);
        ctx.arcTo(-cardW / 2, -cardH / 2, cardW / 2, -cardH / 2, rr2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Reflection in screen space for the front cards only.
      if (showReflection && ad < 1.2) {
        const refl = ctx.createLinearGradient(0, y + cardH * 0.5 * scale + 14 * u, 0, y + cardH * 1.1 * scale + 16 * u);
        refl.addColorStop(0, `rgba(0,0,0,${0.28 * alpha})`);
        refl.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.translate(x, y + cardH * 0.5 * scale + 14 * u);
        ctx.scale(Math.max(0.08, Math.abs(cos)) * scale, -scale * 0.5);
        drawPhotoReflection(ctx, assets.getImage(photo.src), -cardW / 2, 0, cardW, cardH, radius, 0.3);
        ctx.restore();
        ctx.save();
        ctx.fillStyle = refl;
        ctx.fillRect(x - cardW * 0.5 * scale, y + cardH * 0.5 * scale + 14 * u, cardW * scale, cardH * 0.55 * scale);
        ctx.restore();
      }
    }

    // Dots
    if (showDots && n > 1) {
      const active = wrapIndex(Math.round(pos), n);
      const dotY = safe.y + safe.h - 34 * u;
      const gap = 22 * u;
      const totalW = (n - 1) * gap;
      for (let i = 0; i < n; i++) {
        const x = cx - totalW / 2 + i * gap;
        const isActive = i === active;
        ctx.save();
        ctx.globalAlpha *= enterEase;
        if (isActive) {
          fillRR(ctx, x - 13 * u, dotY - 4 * u, 26 * u, 8 * u, 4 * u, theme.accent);
        } else {
          ctx.fillStyle = withAlpha(theme.text, 0.3);
          ctx.beginPath();
          ctx.arc(x, dotY, 4 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  },
});
