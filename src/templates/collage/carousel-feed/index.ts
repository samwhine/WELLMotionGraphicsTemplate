import { drawParagraph, drawPhotoCover, drawText, fillRR, measureWidth, strokeRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import type { RenderContext, TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

function lines(p: RenderContext, key: string): string[] {
  return str(p.params, key, "").split("\n").map((s) => s.trim());
}

/** One static feed slide: full-bleed photo, or a rounded photo card with caption. */
function drawSlide(c: RenderContext): void {
  const { ctx, safe, params, assets, u, theme } = c;
  const photos = photosOf(params).slice(0, 10);
  const n = photos.length;
  const index = Math.max(0, Math.min(n - 1, Math.round(num(params, "activeSlide", 0))));
  const photo = photos[index];
  const captions = lines(c, "captions");
  const titles = lines(c, "titles");
  const caption = captions[index] ?? "";
  const title = str(params, "title", "") || titles[index] || "";
  const fs = num(params, "fontSize", 100) / 100;
  const bleed = bool(params, "bleed", true);
  const radius = num(params, "radius", 36) * u;
  const showCounter = bool(params, "showCounter", true);
  const handle = str(params, "handle", "").trim();
  const border = bool(params, "border", false);

  if (!photo) return;

  if (bleed) {
    // Photo fills the canvas, neighbouring slides line up into one continuous photo.
    drawPhotoCover(ctx, assets.getImage(photo.src), 0, 0, c.width, c.height, {
      zoom: photo.zoom,
      panX: photo.panX,
      panY: photo.panY,
      radius: 0,
    });
    // Bottom scrim for legibility
    const scrim = ctx.createLinearGradient(0, c.height * 0.5, 0, c.height);
    scrim.addColorStop(0, "rgba(0,0,0,0)");
    scrim.addColorStop(0.6, "rgba(0,0,0,0.42)");
    scrim.addColorStop(1, "rgba(0,0,0,0.78)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, c.height * 0.45, c.width, c.height * 0.55);

    // Top fade + small label
    const top = ctx.createLinearGradient(0, 0, 0, c.height * 0.2);
    top.addColorStop(0, "rgba(0,0,0,0.4)");
    top.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, c.width, c.height * 0.2);

    const pad = Math.min(safe.w, safe.h) * 0.07;
    const left = safe.x + pad;
    const maxW = safe.w - pad * 2;
    const counterText = `${index + 1} / ${n}`;
    if (showCounter) {
      const pillW = 128 * u;
      const pillH = 52 * u;
      fillRR(ctx, safe.x + safe.w - pad - pillW, safe.y + pad, pillW, pillH, pillH / 2, "rgba(255,255,255,0.2)");
      strokeRR(ctx, safe.x + safe.w - pad - pillW, safe.y + pad, pillW, pillH, pillH / 2, "rgba(255,255,255,0.35)", Math.max(1, 1.5 * u));
      drawText(ctx, counterText, safe.x + safe.w - pad - pillW / 2, safe.y + pad + pillH / 2 + 1, {
        size: 24 * u * fs,
        weight: 600,
        color: "#ffffff",
        align: "center",
        baseline: "middle",
      });
    }

    if (handle) {
      const hSize = 24 * u * fs;
      const hh = 48 * u;
      const hw = Math.min(maxW * 0.6, measureWidth(ctx, handle, hSize, 700) + 44 * u);
      fillRR(ctx, left, safe.y + pad, hw, hh, hh / 2, "rgba(0,0,0,0.42)");
      strokeRR(ctx, left, safe.y + pad, hw, hh, hh / 2, "rgba(255,255,255,0.28)", Math.max(1, 1.4 * u));
      drawText(ctx, handle, left + 22 * u, safe.y + pad + hh / 2 + 1, {
        size: hSize,
        weight: 700,
        color: "#ffffff",
        baseline: "middle",
        maxWidth: hw - 44 * u,
      });
    }

    if (border) {
      const inset = 10 * u;
      strokeRR(ctx, safe.x + inset, safe.y + inset, safe.w - inset * 2, safe.h - inset * 2, Math.max(0, 22 * u), "rgba(255,255,255,0.88)", Math.max(2, 4 * u));
    }

    const titleSize = 76 * u * fs;
    const capSize = 36 * u * fs;
    const capLines = caption ? caption.split("\n").length : 0;
    const capH = Math.min(capLines, 3) * capSize * 1.3;
    const titleH = title ? titleSize * 1.15 : 0;
    const baseY = safe.y + safe.h - pad;
    const capY = baseY - capH;
    const titleY = capY - titleH - (title && caption ? 18 * u : 0);

    if (title) {
      drawParagraph(ctx, title, left, titleY, {
        size: titleSize,
        weight: 700,
        color: "#ffffff",
        maxWidth: maxW,
        lineHeight: titleSize * 1.12,
        maxLines: 2,
        shadow: { color: "rgba(0,0,0,0.45)", blur: 18 * u, y: 4 * u },
      });
    }
    if (caption) {
      drawParagraph(ctx, caption, left, capY, {
        size: capSize,
        weight: 500,
        color: "rgba(255,255,255,0.92)",
        maxWidth: maxW,
        lineHeight: capSize * 1.3,
        maxLines: 3,
        shadow: { color: "rgba(0,0,0,0.35)", blur: 12 * u, y: 3 * u },
      });
    }
    return;
  }

  // Card mode: themed background + rounded photo card, caption below.
  const pad = Math.min(safe.w, safe.h) * 0.055;
  const inner = { x: safe.x + pad, y: safe.y + pad, w: safe.w - pad * 2, h: safe.h - pad * 2 };
  const captionSize = 34 * u * fs;
  const titleSize = 54 * u * fs;
  const footerLines = (title ? 1 : 0) + (caption ? Math.min(caption.split("\n").length, 2) : 0);
  const footerH = footerLines > 0 ? footerLines * captionSize * 1.35 + (title ? titleSize * 1.2 + 8 * u : 0) + 40 * u : 0;
  const photoH = Math.max(inner.h * 0.3, inner.h - footerH);

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.32)";
  ctx.shadowBlur = 42 * u;
  ctx.shadowOffsetY = 18 * u;
  drawPhotoCover(ctx, assets.getImage(photo.src), inner.x, inner.y, inner.w, photoH, {
    zoom: (photo.zoom ?? 1) * 1.02,
    panX: photo.panX,
    panY: photo.panY,
    radius,
  });
  ctx.restore();
  drawPhotoCover(ctx, assets.getImage(photo.src), inner.x, inner.y, inner.w, photoH, {
    zoom: (photo.zoom ?? 1) * 1.02,
    panX: photo.panX,
    panY: photo.panY,
    radius,
  });

  // Subtle sheen along the top edge
  const sheen = ctx.createLinearGradient(inner.x, inner.y, inner.x, inner.y + photoH * 0.3);
  sheen.addColorStop(0, "rgba(255,255,255,0.18)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.save();
  ctx.beginPath();
  ctx.rect(inner.x, inner.y, inner.w, photoH * 0.3);
  ctx.clip();
  drawPhotoCover(ctx, assets.getImage(photo.src), inner.x, inner.y, inner.w, photoH, { radius });
  ctx.fillStyle = sheen;
  ctx.fillRect(inner.x, inner.y, inner.w, photoH * 0.3);
  ctx.restore();

  // Account chip over the photo corner
  if (handle) {
    const hSize = 22 * u * fs;
    const hh = 44 * u;
    const hw = Math.min(inner.w * 0.55, measureWidth(ctx, handle, hSize, 700) + 40 * u);
    fillRR(ctx, inner.x + 24 * u, inner.y + 24 * u, hw, hh, hh / 2, "rgba(0,0,0,0.42)");
    drawText(ctx, handle, inner.x + 24 * u + 20 * u, inner.y + 24 * u + hh / 2 + 1, {
      size: hSize,
      weight: 700,
      color: "#ffffff",
      baseline: "middle",
      maxWidth: hw - 40 * u,
    });
  }

  // Optional crisp white gallery frame around the photo card
  if (border) {
    const inset = Math.max(3 * u, Math.min(inner.w, photoH) * 0.025);
    strokeRR(
      ctx,
      inner.x + inset,
      inner.y + inset,
      inner.w - inset * 2,
      photoH - inset * 2,
      Math.max(0, radius - inset * 0.6),
      "rgba(255,255,255,0.92)",
      Math.max(2, 4.5 * u),
    );
  }

  // Counter pill over the photo corner
  if (showCounter) {
    const label = `${index + 1}/${n}`;
    const pillW = 96 * u;
    const pillH = 44 * u;
    fillRR(ctx, inner.x + inner.w - pillW - 24 * u, inner.y + 24 * u, pillW, pillH, pillH / 2, "rgba(0,0,0,0.42)");
    drawText(ctx, label, inner.x + inner.w - pillW / 2 - 24 * u, inner.y + 24 * u + pillH / 2 + 1, {
      size: 22 * u * fs,
      weight: 600,
      color: "#ffffff",
      align: "center",
      baseline: "middle",
    });
  }

  let ty = inner.y + photoH + 30 * u;
  if (title) {
    drawText(ctx, title, inner.x + 8 * u, ty, {
      size: titleSize,
      weight: 700,
      color: theme.text,
      baseline: "top",
      maxWidth: inner.w - 16 * u,
    });
    ty += titleSize * 1.2 + 8 * u;
  }
  if (caption) {
    drawParagraph(ctx, caption, inner.x + 8 * u, ty, {
      size: captionSize,
      weight: 500,
      color: theme.muted,
      maxWidth: inner.w - 16 * u,
      lineHeight: captionSize * 1.35,
      maxLines: 2,
    });
  }
  // Thin dot accent bottom-right
  const dotY = inner.y + inner.h - 14 * u;
  for (let i = 0; i < n; i++) {
    const x = inner.x + inner.w - 8 * u - (n - 1 - i) * 20 * u;
    if (i === index) fillRR(ctx, x - 12 * u, dotY - 4 * u, 24 * u, 8 * u, 4 * u, theme.accent);
    else {
      ctx.fillStyle = withAlpha(theme.text, 0.28);
      ctx.beginPath();
      ctx.arc(x, dotY, 4 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export const collageCarouselFeed: TemplateDef = defineTemplate({
  id: "carousel-feed",
  omitFields: ["color"],
  fieldOverrides: {
    radius: { visibleWhen: { key: "bleed", in: ["false"] } },
  },
  name: "Carousel feeds",
  category: "collage",
  categoryLabel: "Photo collage",
  description: "Static multi-slide for feed (4:5 or 1:1). Export as ZIP PNG/JPG; Photos can be fully connected between slides.",
  exportKind: "feed",
  ratios: ["4:5", "1:1"],
  minPhotos: 1,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 1, false, ["kenBurns", "gap", "photoStagger"]),
    { key: "title", label: "Main title (optional)", type: "text", group: "Content", placeholder: "" },
    { key: "titles", label: "Titles per slide (one per line, optional)", type: "textarea", group: "Content", placeholder: "Slide 1\\nSlide 2" },
    { key: "captions", label: "Captions per slide (one per line)", type: "textarea", group: "Content", placeholder: "Swipe to see all →" },
    { key: "activeSlide", label: "Preview slides", type: "slider", group: "Content", min: 0, max: 9, step: 1 },
    { key: "bleed", label: "Full photo (spliced between slides)", type: "boolean", group: "Style" },
    { key: "showCounter", label: "Slide counter", type: "boolean", group: "Style" },
    { key: "handle", label: "Account name (optional)", type: "text", group: "Content", placeholder: "@studio.motion" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 4,
    enter: "none",
    exit: "none",
    enterDur: 0.3,
    exitDur: 0.3,
    ratio: "4:5",
    radius: 36,
    gap: 16,
    bleed: true,
    activeSlide: 0,
    showCounter: true,
    handle: "",
    border: false,
    title: "",
    titles: "",
    captions: "Slide to see all →\nOne afternoon, many stories\nA sky that makes you feel at home\nSee you on the next slide",
    kenBurns: false,
    photoTransition: "zoom",
  }),
  getDuration: simpleDuration,
  render(c) {
    drawSlide(c);
  },
});
