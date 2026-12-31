import { clamp01 } from "../../../engine/easing";
import { drawParagraph, drawPhotoCover, drawText, fillRR, fontString, roundRectPath, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { springProgress } from "../../../engine/spring";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields, polaroidFan } from "../../_shared/collage-layout";

export const collagePolaroid: TemplateDef = defineTemplate({
  id: "polaroid",
  omitFields: ["color", "fontSize"],
  name: "Tumpukan Polaroid",
  category: "collage",
  categoryLabel: "Foto: kolase",
  description: "Tumpukan kartu polaroid 2–8 foto dengan caption per foto, jatuh dengan spring, dan opsi Ken Burns.",
  minPhotos: 2,
  maxPhotos: 8,
  schema: [
    ...photoFields(8, 2, false, ["gap", "radius", "photoStagger"]),
    {
      key: "captions",
      label: "Caption per foto (satu per baris)",
      type: "textarea",
      group: "Konten",
      placeholder: "Pagi di pantai\nKopi favorit",
      help: "Baris ke-1 untuk foto ke-1, dan seterusnya.",
    },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 5,
    enter: "fade",
    photoTransition: "zoom",
    radius: 10,
    gap: 14,
    captions: "Pagi yang tenang\nKopi favorit\nSore cerah\nMalam minggu",
    kenBurns: true,
    spring: "memantul",
  }),
  getDuration: simpleDuration,
  render(c) {
    const { ctx, safe, params, assets, u, theme } = c;
    const photos = photosOf(params).slice(0, 8);
    if (photos.length === 0) return;
    const n = photos.length;
    const timing = contentTiming(c);
    const stagger = Math.max(0.08, num(params, "photoStagger", 0.12)) * 1.15;
    const spring = str(params, "spring", "memantul");
    const kb = bool(params, "kenBurns", false) ? clamp01(timing.local / Math.max(0.2, timing.avail)) : 0;
    const captions = str(params, "captions", "")
      .split("\n")
      .map((s) => s.trim());

    // Card size: landscape-ish polaroid (photo window 1:1, caption strip below).
    const areaW = safe.w * 0.86;
    const areaH = safe.h * 0.62;
    let cardH = Math.min(areaH, (areaW / Math.max(1.6, 0.55 + n * 0.14)) * 1.05);
    if (n <= 2) cardH = Math.min(areaH, areaW * 0.56);
    cardH = Math.max(cardH, safe.h * 0.34);
    let cardW = cardH * 0.8;
    const maxW = areaW * (n <= 2 ? 0.52 : 0.46);
    if (cardW > maxW) {
      cardW = maxW;
      cardH = cardW / 0.8;
    }
    const pad = cardW * 0.07;
    const capH = cardH * 0.2;
    const photoH = cardH - pad * 2 - capH;
    const cx = safe.x + safe.w / 2;
    const baseY = safe.y + safe.h * 0.47 + cardH * 0.52;
    const fan = polaroidFan(n, cx, baseY, cardW);
    const paper = theme.mode === "light" ? "#ffffff" : "#f7f5f1";
    const ink = "#2a2a2e";

    for (const pl of fan) {
      const i = pl.index;
      const delay = 0.12 + i * stagger;
      const p = springProgress(timing.local, delay, spring, 1.05);
      if (p <= 0.001) continue;
      const alpha = clamp01(p * 2.2);
      const drop = (1 - p) * safe.h * 0.42;
      const rot = pl.angle + (1 - clamp01(p)) * -0.22;
      const z = i;

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(pl.bcx, pl.bcy + drop);
      ctx.rotate(rot);

      // Soft layered shadow under the paper card.
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.34)";
      ctx.shadowBlur = 34 * u + z * 2 * u;
      ctx.shadowOffsetY = 14 * u;
      fillRR(ctx, -cardW / 2, -cardH, cardW, cardH, 10 * u, paper);
      ctx.restore();
      fillRR(ctx, -cardW / 2, -cardH, cardW, cardH, 10 * u, paper);
      // Subtle paper edge
      ctx.strokeStyle = withAlpha("#000000", 0.08);
      ctx.lineWidth = Math.max(1, 1.2 * u);
      roundRectPath(ctx, -cardW / 2 + 0.5, -cardH + 0.5, cardW - 1, cardH - 1, 10 * u);
      ctx.stroke();

      // Photo window
      const photo = photos[i];
      const scaleKb = 1 + 0.07 * kb;
      ctx.save();
      roundRectPath(ctx, -cardW / 2 + pad, -cardH + pad, cardW - pad * 2, photoH, 4 * u);
      ctx.clip();
      drawPhotoCover(ctx, assets.getImage(photo.src), -cardW / 2 + pad, -cardH + pad, cardW - pad * 2, photoH, {
        zoom: (photo.zoom ?? 1) * scaleKb,
        panX: photo.panX,
        panY: photo.panY,
        radius: 0,
      });
      // Thin inner border on the photo like a print.
      ctx.strokeStyle = "rgba(0,0,0,0.08)";
      ctx.lineWidth = Math.max(1, 1.5 * u);
      ctx.strokeRect(-cardW / 2 + pad, -cardH + pad, cardW - pad * 2, photoH);
      ctx.restore();

      // Caption
      const cap = captions[i] || (i === 0 ? "Momen kita" : `Foto ${i + 1}`);
      const capSize = Math.max(14 * u, cardW * 0.075);
      ctx.font = fontString(capSize, 600);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.save();
      ctx.beginPath();
      ctx.rect(-cardW / 2 + pad, -capH + 2 * u, cardW - pad * 2, capH - 6 * u);
      ctx.clip();
      drawParagraph(ctx, cap, 0, -capH * 0.62, {
        size: capSize,
        weight: 600,
        color: ink,
        maxWidth: cardW - pad * 2.4,
        align: "center",
        maxLines: 2,
        lineHeight: capSize * 1.18,
      });
      ctx.restore();
      ctx.restore();
    }
    void drawText;
  },
});
