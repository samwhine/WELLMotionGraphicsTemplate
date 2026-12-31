import { clamp01, ease } from "../../../engine/easing";
import { roundRectPath, strokeRR } from "../../../engine/draw";
import { bool, defineTemplate, num, photosOf, str } from "../../../engine/schema";
import { contentTiming } from "../../../engine/timing";
import { drawPhotoInSlot } from "../../../engine/transitions";
import type { Params, TemplateDef } from "../../../engine/types";
import { photoBaseDefaults, photoFields } from "../../_shared/collage-layout";

type Move = "left" | "right" | "up" | "down" | "zoom" | "fade";
const MOVES: Move[] = ["left", "right", "up", "down", "zoom", "fade"];

function parseMoves(raw: string): Move[] {
  const list = raw
    .split(/[;,\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((s) => (MOVES.includes(s as Move) ? (s as Move) : "left"));
  return list.length ? list : ["left"];
}

function parseHolds(raw: string, n: number): number[] {
  const vals = raw
    .split(/[;\s]+/)
    .map((s) => Number(s.trim().replace(",", ".")))
    .filter((v) => Number.isFinite(v) && v > 0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(vals[i] ?? vals[vals.length - 1] ?? 1.2);
  return out;
}

/** Resolves the per-slide hold list and total length (holds in seconds, or equal split of `duration` when empty). */
function carouselSchedule(params: Params): { n: number; holds: number[]; td: number; total: number } {
  const n = Math.min(10, photosOf(params).length);
  const td = Math.max(0.05, Math.min(1.5, Number(params.transDur) || 0.55));
  const raw = str(params, "holds", "").trim();
  if (raw) {
    const holds = parseHolds(raw, n);
    return { n, holds, td, total: holds.reduce((a, b) => a + b, 0) + td * Math.max(0, n - 1) };
  }
  const dur = Math.max(0.5, Number(params.duration) || 5);
  const per = Math.max(0.2, (dur - td * Math.max(0, n - 1)) / Math.max(1, n));
  return { n, holds: Array.from({ length: n }, () => per), td, total: dur };
}

export const collagePhotoCarousel: TemplateDef = defineTemplate({
  id: "photo-carousel",
  name: "Carousel custom",
  category: "collage",
  categoryLabel: "Photo collage",
  description:
    "Custom photo carousel: write the move for each slide (left, right, up, down, zoom, fade) and how many seconds each photo is held. Empty holds splits the duration evenly.",
  minPhotos: 2,
  maxPhotos: 10,
  schema: [
    ...photoFields(10, 2, false, ["photoStagger", "gap"]),
    { key: "moves", label: "Move per transition (comma)", type: "text", group: "Motion", placeholder: "left, left, zoom, fade", help: "Choose from: left, right, up, down, zoom, fade." },
    { key: "holds", label: "Hold per photo in seconds (comma)", type: "text", group: "Motion", placeholder: "1.5, 1.5, 2.0", help: "Leave empty to split Duration evenly across photos." },
    { key: "transDur", label: "Transition speed (s)", type: "slider", group: "Motion", min: 0.15, max: 1.5, step: 0.05 },
    { key: "border", label: "Thin white border", type: "boolean", group: "Style" },
  ],
  defaults: photoBaseDefaults(4, {
    duration: 6,
    enter: "fade",
    exit: "fade",
    radius: 30,
    gap: 16,
    kenBurns: true,
    moves: "left, left, zoom, fade",
    holds: "1.5, 1.5, 1.5, 2",
    transDur: 0.55,
    border: false,
  }),
  getDuration(params) {
    const s = carouselSchedule(params);
    return Math.max(0.5, s.total);
  },
  render(c) {
    const { ctx, safe, params, assets, u } = c;
    const photos = photosOf(params).slice(0, 10);
    const n = photos.length;
    if (n === 0) return;
    const timing = contentTiming(c);
    const local = Math.max(0, timing.local);
    const { holds, td } = carouselSchedule(params);
    const moves = parseMoves(str(params, "moves", "left"));
    const radius = Math.max(0, num(params, "radius", 30)) * u;
    const kb = bool(params, "kenBurns", false) ? clamp01(local / Math.max(0.2, timing.avail)) : 0;
    const margin = Math.min(safe.w, safe.h) * 0.045;
    const area = { x: safe.x + margin, y: safe.y + margin, w: safe.w - margin * 2, h: safe.h - margin * 2 };
    const cx = area.x + area.w / 2;
    const cy = area.y + area.h / 2;

    ctx.save();
    roundRectPath(ctx, area.x, area.y, area.w, area.h, radius);
    ctx.clip();

    const drawSlide = (idx: number, dx: number, dy: number, scale: number, alpha: number): void => {
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(cx + dx, cy + dy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
      const photo = photos[idx];
      drawPhotoInSlot(ctx, assets, { ...photo, zoom: (photo.zoom ?? 1) * (1 + 0.06 * kb) }, area.x, area.y, area.w, area.h, 1, "zoom", radius);
      if (bool(params, "border", false)) strokeRR(ctx, area.x, area.y, area.w, area.h, radius, "rgba(255,255,255,0.4)", Math.max(1.5, 2 * u));
      ctx.restore();
    };

    let cursor = 0;
    let drawn = false;
    for (let i = 0; i < n && !drawn; i++) {
      if (local < cursor + holds[i] || i === n - 1) {
        drawSlide(i, 0, 0, 1, 1);
        drawn = true;
        break;
      }
      cursor += holds[i];
      if (local < cursor + td) {
        const p = ease("ease-in-out", clamp01((local - cursor) / td));
        const move = moves[i % moves.length];
        let outDx = 0, outDy = 0, outScale = 1, outA = 1;
        let inDx = 0, inDy = 0, inScale = 1, inA = 1;
        switch (move) {
          case "right":
            outDx = area.w * p;
            inDx = -area.w * (1 - p);
            break;
          case "up":
            outDy = -area.h * p;
            inDy = area.h * (1 - p);
            break;
          case "down":
            outDy = area.h * p;
            inDy = -area.h * (1 - p);
            break;
          case "zoom":
            outScale = 1 + 0.3 * p;
            outA = 1 - p;
            inScale = 0.82 + 0.18 * p;
            inA = p;
            break;
          case "fade":
            outA = 1 - p;
            inA = p;
            break;
          default:
            outDx = -area.w * p;
            inDx = area.w * (1 - p);
        }
        drawSlide(i, outDx, outDy, outScale, outA);
        drawSlide(i + 1, inDx, inDy, inScale, inA);
        drawn = true;
      } else {
        cursor += td;
      }
    }
    if (!drawn) drawSlide(n - 1, 0, 0, 1, 1);
    ctx.restore();
  },
});
