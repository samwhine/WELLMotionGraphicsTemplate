import { clamp01 } from "../../../engine/easing";
import { drawPhotoCover, drawText, fillRR, withAlpha } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, simpleDuration, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import type { TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";
import { duoState, splitDuoGeometry, wrapIndex, type DuoPhase, type Point } from "../../_shared/collage-motion";

function polygonPath(ctx: CanvasRenderingContext2D, pts: Point[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

export const collageSplitDuo: TemplateDef = defineTemplate({
  id: "split-duo",
  omitFields: ["color"],
  name: "Split duos",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "Two left-right panels alternately change photos with adjustable tilt borders. Set hold, change speed, and label. 2–10 photos.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["radius", "photoStagger"]),
    { key: "title", label: "Title (optional)", type: "text", group: "Content", placeholder: "Two sides of the story" },
    { key: "slant", label: "Limiter slope (°)", type: "slider", group: "Style", min: -24, max: 24, step: 1 },
    { key: "hold", label: "Hold per change (sec)", type: "slider", group: "Motion", min: 0.4, max: 3, step: 0.05 },
    { key: "transDur", label: "Switching speed (sec)", type: "slider", group: "Motion", min: 0.2, max: 1, step: 0.05 },
    { key: "showBadges", label: "Photo number label", type: "boolean", group: "Style" },
    { key: "showDivider", label: "Accent divider", type: "boolean", group: "Style" },
    { key: "border", label: "White photo frame", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    photoTransition: "zoom",
    radius: 20,
    gap: 18,
    slant: 10,
    hold: 1.05,
    transDur: 0.5,
    title: "Two sides of the story",
    showBadges: true,
    showDivider: true,
    border: false,
    kenBurns: true,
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
    const hold = Math.max(0.05, num(params, "hold", 1.05));
    const trans = Math.max(0.05, num(params, "transDur", 0.5));
    const slant = num(params, "slant", 10);
    const title = str(params, "title", "").trim();
    const showBadges = bool(params, "showBadges", true);
    const showDivider = bool(params, "showDivider", true);
    const showBorder = bool(params, "border", false);
    const gap = Math.max(0, num(params, "gap", 18)) * u;
    const fs = num(params, "fontSize", 100) / 100;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;
    const kbZoom = 1 + 0.05 * kb;

    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const titleSize = Math.min(64 * u * fs, area.h * 0.1, area.w * 0.085);
    const titleBand = title ? titleSize * 1.45 : 0;
    const stage = { x: area.x, y: area.y + titleBand, w: area.w, h: area.h - titleBand };

    const geo = splitDuoGeometry(stage.x, stage.y, stage.w, stage.h, slant, gap);
    const state = duoState(local, hold, trans, 4, 4);
    // Left pane cycles 0.. and right pane starts half-way around the photo list.
    const rightOffset = Math.floor(n / 2);
    const leftPhoto = (idx: number) => photos[wrapIndex(idx, n)];
    const rightPhoto = (idx: number) => photos[wrapIndex(idx + rightOffset, n)];
    const leftActive = state.left.p >= 0.5 ? state.left.to : state.left.from;
    const rightActive = state.right.p >= 0.5 ? state.right.to : state.right.from;

    const drawPane = (pts: Point[], phase: DuoPhase, pick: (i: number) => (typeof photos)[number]) => {
      ctx.save();
      polygonPath(ctx, pts);
      ctx.clip();
      if (phase.from === phase.to || phase.p >= 0.999) {
        const photo = pick(phase.to);
        if (photo) {
          drawPhotoCover(ctx, assets.getImage(photo.src), stage.x, stage.y, stage.w, stage.h, {
            zoom: (photo.zoom ?? 1) * kbZoom,
            panX: photo.panX,
            panY: photo.panY,
          });
        }
      } else {
        const oldPhoto = pick(phase.from);
        const newPhoto = pick(phase.to);
        const p = clamp01(phase.p);
        if (oldPhoto) {
          drawPhotoCover(ctx, assets.getImage(oldPhoto.src), stage.x, stage.y - p * stage.h, stage.w, stage.h, {
            zoom: oldPhoto.zoom ?? 1,
            panX: oldPhoto.panX,
            panY: oldPhoto.panY,
          });
        }
        if (newPhoto) {
          drawPhotoCover(ctx, assets.getImage(newPhoto.src), stage.x, stage.y + (1 - p) * stage.h, stage.w, stage.h, {
            zoom: (newPhoto.zoom ?? 1) * kbZoom,
            panX: newPhoto.panX,
            panY: newPhoto.panY,
          });
        }
        // Soft shade along the moving seam.
        const seam = Math.sin(p * Math.PI);
        ctx.fillStyle = `rgba(0,0,0,${0.3 * seam})`;
        ctx.fillRect(stage.x, stage.y + (1 - p) * stage.h - 6 * u, stage.w, 12 * u);
      }
      ctx.restore();
      polygonPath(ctx, pts);
      ctx.strokeStyle = withAlpha("#ffffff", 0.3);
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.stroke();
      if (showBorder) {
        const inset = Math.max(4 * u, Math.min(stage.w, stage.h) * 0.022);
        const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
        const kx = Math.max(0.6, 1 - (inset * 2) / Math.max(1, stage.w * 0.45));
        const ky = Math.max(0.6, 1 - (inset * 2) / Math.max(1, stage.h));
        const frame = pts.map((p) => ({ x: mx + (p.x - mx) * kx, y: my + (p.y - my) * ky }));
        polygonPath(ctx, frame);
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(2, 4.5 * u);
        ctx.lineJoin = "round";
        ctx.stroke();
      }
    };

    drawPane(geo.left, state.left, leftPhoto);
    drawPane(geo.right, state.right, rightPhoto);

    // Accent divider riding the gap between both panes.
    if (showDivider) {
      ctx.save();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = Math.max(2, 4 * u);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(geo.line.x1, geo.line.y1 + 10 * u);
      ctx.lineTo(geo.line.x2, geo.line.y2 - 10 * u);
      ctx.stroke();
      ctx.restore();
    }

    if (showBadges) {
      const pillH = Math.max(24 * u, 36 * u * fs);
      const pillW = pillH * 2.1;
      const pad = Math.min(26 * u, stage.w * 0.03);
      const py = stage.y + stage.h - pad - pillH;
      const drawBadge = (x: number, label: string, alignRight: boolean) => {
        ctx.save();
        ctx.globalAlpha *= 0.86;
        fillRR(ctx, x, py, pillW, pillH, pillH / 2, "rgba(8,10,16,0.5)");
        drawText(ctx, label, x + pillW / 2, py + pillH / 2 + 0.5 * u, {
          size: pillH * 0.48,
          weight: 650,
          color: "#ffffff",
          align: "center",
          baseline: "middle",
          maxWidth: pillW - 14 * u,
        });
        ctx.restore();
        void alignRight;
      };
      drawBadge(stage.x + pad, `${String(leftActive + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`, false);
      drawBadge(stage.x + stage.w - pad - pillW, `${String(((rightActive + rightOffset) % n) + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`, true);
    }

    if (title) {
      const midY = area.y + titleSize * 0.56;
      fillRR(ctx, area.x, midY - titleSize * 0.36, Math.max(4 * u, titleSize * 0.08), titleSize * 0.72, 3 * u, theme.accent);
      drawText(ctx, title, area.x + 20 * u + titleSize * 0.08, midY, {
        size: titleSize,
        weight: 750,
        color: theme.text,
        baseline: "middle",
        maxWidth: Math.max(40, area.w - 170 * u),
      });
      const stepLabel = `${String(state.step + 1).padStart(2, "0")}`;
      drawText(ctx, stepLabel, area.x + area.w, midY + 1 * u, {
        size: Math.min(24 * u * fs, titleSize * 0.46),
        weight: 600,
        color: withAlpha(theme.text, 0.5),
        align: "right",
        baseline: "middle",
      });
    }
  },
});
